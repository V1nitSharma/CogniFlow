import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8001/api';
const API_KEY = process.env.REACT_APP_API_KEY || 'cogniflow_dev_secret_key';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'X-API-Key': API_KEY
  }
});

const fetchProducts = async () => {
  const { data } = await api.get('/products/');
  return data.products || [];
};

const fetchPipeline = async ({ productId, granularity }) => {
  if (!productId) return null;
  const { data } = await api.get(`/pipeline/${productId}/?granularity=${granularity}`);
  return data;
};

export const useProducts = () => {
  return useQuery({
    queryKey: ['products'],
    queryFn: fetchProducts,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const usePipeline = (productId, granularity = 'daily') => {
  return useQuery({
    queryKey: ['pipeline', productId, granularity],
    queryFn: () => fetchPipeline({ productId, granularity }),
    enabled: !!productId,
    staleTime: 60 * 1000, // 1 minute
  });
};

export const useTriggerPipeline = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (productId) => {
      const { data } = await api.post('/pipeline/run/', { product_id: productId });
      return data;
    },
    onSuccess: (_, productId) => {
      queryClient.invalidateQueries({ queryKey: ['pipeline', productId] });
    },
  });
};

export const useUploadCSV = () => {
  return useMutation({
    mutationFn: async (file) => {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post('/ingest/upload-csv/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return data;
    }
  });
};

export const useConfirmMapping = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ file, mapping }) => {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('mapping', JSON.stringify(mapping));
      const { data } = await api.post('/ingest/confirm-mapping/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    }
  });
};

export const useAnalyzeCSV = () => {
  return useMutation({
    mutationFn: async (file) => {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post('/analyze-csv', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return data;
    }
  });
};

export const useAccuracyReport = () => {
  return useQuery({
    queryKey: ['accuracyReport'],
    queryFn: async () => {
      const { data } = await api.get('/accuracy-report');
      return data;
    },
    staleTime: 30 * 1000,
  });
};

export const useStockoutRadar = () => {
  return useQuery({
    queryKey: ['stockoutRadar'],
    queryFn: async () => {
      const { data } = await api.get('/inventory/stockout-radar');
      return data;
    },
    staleTime: 30 * 1000,
  });
};
