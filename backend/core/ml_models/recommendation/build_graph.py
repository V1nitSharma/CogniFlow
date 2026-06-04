import torch
import pandas as pd
from sqlalchemy.orm import Session
from backend.data_layer.database.models import Sales

def build_product_graph(db: Session, limit=50000):
    """
    Fetches sales data and builds an edge list for products bought in the same order.
    """
    print("Fetching data for graph construction...")
    from sqlalchemy import text
    df = pd.read_sql(
        text(f"SELECT product_id, order_id FROM sales LIMIT {limit}"),
        db.get_bind()
    )
    
    if df.empty:
        return None, None
        
    unique_pids = df['product_id'].unique()
    id_map = {pid: i for i, pid in enumerate(unique_pids)}
    
    edges = []
    print(f"Building edges from {len(df['order_id'].unique())} orders...")
    
    # Group by order_id to find co-purchased products
    for _, group in df.groupby('order_id'):
        pids = group['product_id'].tolist()
        if len(pids) < 2:
            continue
            
        # Create edges between all pairs in the order
        for i in range(len(pids)):
            for j in range(i + 1, len(pids)):
                u, v = id_map[pids[i]], id_map[pids[j]]
                edges.append([u, v])
                edges.append([v, u])
                
    if not edges:
        return None, None
        
    edge_index = torch.tensor(edges, dtype=torch.long).t().contiguous()
    x = torch.arange(len(unique_pids), dtype=torch.long)
    
    return x, edge_index, id_map
