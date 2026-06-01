import torch
import torch.nn as nn
import torch.nn.functional as F
import pandas as pd
import numpy as np
import os

class SimpleGraphSAGELayer(nn.Module):
    def __init__(self, in_feats, out_feats):
        super(SimpleGraphSAGELayer, self).__init__()
        self.linear_self = nn.Linear(in_feats, out_feats)
        self.linear_neigh = nn.Linear(in_feats, out_feats)
        
    def forward(self, x, edge_index):
        # x: [num_nodes, in_feats]
        # edge_index: [2, num_edges]
        num_nodes = x.size(0)
        
        # If no edges, aggregate neighbor features as zeros
        if edge_index is None or edge_index.numel() == 0:
            agg_neigh = torch.zeros_like(x)
        else:
            src_idx = edge_index[0]
            dst_idx = edge_index[1]
            
            neigh_feats = x[src_idx] # [num_edges, in_feats]
            
            agg_neigh = torch.zeros(num_nodes, x.size(1), device=x.device, dtype=x.dtype)
            deg = torch.zeros(num_nodes, 1, device=x.device, dtype=x.dtype)
            
            agg_neigh.index_add_(0, dst_idx, neigh_feats)
            deg.index_add_(0, dst_idx, torch.ones(dst_idx.size(0), 1, device=x.device, dtype=x.dtype))
            
            deg = torch.clamp(deg, min=1.0)
            agg_neigh = agg_neigh / deg
            
        out = self.linear_self(x) + self.linear_neigh(agg_neigh)
        return out

class ProductGNN(nn.Module):
    def __init__(self, num_products, embedding_dim=32):
        super(ProductGNN, self).__init__()
        self.embedding = nn.Embedding(num_products, embedding_dim)
        self.conv1 = SimpleGraphSAGELayer(embedding_dim, 64)
        self.conv2 = SimpleGraphSAGELayer(64, 64)
        self.fc = nn.Linear(64, embedding_dim)

    def forward(self, x, edge_index):
        h = self.embedding(x)
        h = self.conv1(h, edge_index)
        h = F.relu(h)
        h = self.conv2(h, edge_index)
        h = F.relu(h)
        h = self.fc(h)
        return h

class GNNManager:
    def __init__(self, model_path="models/gnn_model.pt"):
        self.model_path = model_path
        self.model = None
        self.id_map = {} # product_id to graph_index
        self.inv_map = {}
        self.embeddings = None

    def build_graph(self, sales_df):
        """
        Builds a graph where nodes are products and edges represent co-purchases.
        """
        # 1. Map product IDs to indices
        unique_pids = sales_df['product_id'].unique()
        self.id_map = {pid: i for i, pid in enumerate(unique_pids)}
        self.inv_map = {i: pid for pid, i in self.id_map.items()}
        
        # 2. Build edges from order_id groups
        edges = []
        for _, group in sales_df.groupby('order_id'):
            pids = group['product_id'].tolist()
            if len(pids) < 2: continue
            
            # Create all pairs within the order
            for i in range(len(pids)):
                for j in range(i + 1, len(pids)):
                    u, v = self.id_map[pids[i]], self.id_map[pids[j]]
                    edges.append([u, v])
                    edges.append([v, u]) # Undirected
        
        if edges:
            edge_index = torch.tensor(edges, dtype=torch.long).t().contiguous()
        else:
            edge_index = torch.empty((2, 0), dtype=torch.long)
            
        x = torch.arange(len(unique_pids), dtype=torch.long)
        
        return {"x": x, "edge_index": edge_index}, len(unique_pids)

    def train(self, sales_df, epochs=20):
        print(f"GNNManager: Building co-purchase graph from {len(sales_df)} sales...")
        data, num_nodes = self.build_graph(sales_df)
        self.model = ProductGNN(num_nodes)
        
        optimizer = torch.optim.Adam(self.model.parameters(), lr=0.01)
        
        self.model.train()
        for epoch in range(epochs):
            optimizer.zero_grad()
            embeddings = self.model(data['x'], data['edge_index'])
            
            # Unsupervised loss with negative sampling
            pos_edges = data['edge_index']
            if pos_edges.numel() > 0:
                out_u = embeddings[pos_edges[0]]
                out_v = embeddings[pos_edges[1]]
                pos_loss = -F.logsigmoid(torch.sum(out_u * out_v, dim=-1)).mean()
                
                # Negative sampling
                num_neg = pos_edges.size(1)
                neg_u = torch.randint(0, num_nodes, (num_neg,), device=pos_edges.device)
                neg_v = torch.randint(0, num_nodes, (num_neg,), device=pos_edges.device)
                out_neg_u = embeddings[neg_u]
                out_neg_v = embeddings[neg_v]
                neg_loss = -F.logsigmoid(-torch.sum(out_neg_u * out_neg_v, dim=-1)).mean()
                
                loss = pos_loss + neg_loss
            else:
                loss = torch.tensor(0.0, requires_grad=True)
            
            loss.backward()
            optimizer.step()
            if epoch % 5 == 0:
                print(f"GNN Epoch {epoch}, Loss: {loss.item():.4f}")
        
        # Pre-compute and cache embeddings at end of training
        self.model.eval()
        with torch.no_grad():
            self.embeddings = self.model(data['x'], data['edge_index']).cpu().numpy()
            
        os.makedirs(os.path.dirname(self.model_path), exist_ok=True)
        torch.save({
            'model_state_dict': self.model.state_dict(),
            'id_map': self.id_map,
            'num_nodes': num_nodes,
            'embeddings': self.embeddings
        }, self.model_path)
        
        print(f"GNNManager: Trained and saved GNN model to {self.model_path}")
        return self.model

    def get_recommendations(self, product_id, top_n=5):
        if self.model is None:
            if not os.path.exists(self.model_path):
                print(f"GNNManager: Model file not found at {self.model_path}")
                return []
            try:
                checkpoint = torch.load(self.model_path, map_location='cpu', weights_only=False)
                self.id_map = checkpoint['id_map']
                self.model = ProductGNN(checkpoint['num_nodes'])
                self.model.load_state_dict(checkpoint['model_state_dict'])
                self.embeddings = checkpoint.get('embeddings', None)
                self.inv_map = {idx: pid for pid, idx in self.id_map.items()}
            except Exception as e:
                print(f"GNNManager: Failed to load checkpoint: {e}")
                return []
        
        # Check product mapped index
        pid_key = None
        for key in [product_id, str(product_id), int(product_id) if isinstance(product_id, str) and product_id.isdigit() else None]:
            if key in self.id_map:
                pid_key = key
                break
                
        if pid_key is None:
            print(f"GNNManager: Product {product_id} not found in graph.")
            return []
            
        target_idx = self.id_map[pid_key]
        
        self.model.eval()
        with torch.no_grad():
            if self.embeddings is None:
                x = torch.arange(len(self.id_map), dtype=torch.long)
                empty_edge = torch.empty((2, 0), dtype=torch.long)
                embeddings = self.model(x, empty_edge)
            else:
                embeddings = torch.tensor(self.embeddings)
                
            target_emb = embeddings[target_idx].unsqueeze(0)
            
            norm_target = target_emb / torch.clamp(target_emb.norm(dim=-1, keepdim=True), min=1e-8)
            norm_all = embeddings / torch.clamp(embeddings.norm(dim=-1, keepdim=True), min=1e-8)
            
            similarities = torch.mm(norm_target, norm_all.t()).squeeze(0)
            similarities[target_idx] = -1e9
            
            k = min(top_n, len(similarities))
            if k <= 0: return []
            
            top_indices = torch.topk(similarities, k=k).indices.tolist()
            
            recommended_pids = []
            for idx in top_indices:
                recommended_pids.append(self.inv_map[idx])
            return recommended_pids
