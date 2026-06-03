import { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || `http://${window.location.hostname}:8000/api`;

export const useProducts = (volatileOnly = false) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProducts = async () => {
    try {
      const url = volatileOnly ? `${API_BASE_URL}/products/?volatile_only=true` : `${API_BASE_URL}/products/`;
      const response = await axios.get(url);
      setProducts(response.data.products || []);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  return { products, loading, error, refetch: fetchProducts };
};

export const usePipeline = (productId, granularity = 'daily') => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const runPipeline = async (id, gran) => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`${API_BASE_URL}/pipeline/${id}?granularity=${gran}`);
      setData(response.data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (productId) {
      runPipeline(productId, granularity);
    }
  }, [productId, granularity]);

  return { data, loading, error, refetch: () => runPipeline(productId, granularity) };
};

export const useGlobalReport = () => {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/analyst/report`);
      setReport(response.data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, []);

  return { report, loading, error, refetch: fetchReport };
};

export const useComboBundles = () => {
  const [bundles, setBundles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchBundles = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/analyst/bundles`);
      setBundles(response.data.bundles || []);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBundles();
  }, []);

  return { bundles, loading, error, refetch: fetchBundles };
};
