import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000',
  timeout: 10000,
});

// Example: fetch product catalog
export const fetchProducts = async () => {
  const response = await api.get('/api/catalog');
  return response.data;
};

// Example: add to cart
export const addToCart = async (productId: string, quantity: number = 1) => {
  const response = await api.post('/api/cart', { productId, quantity });
  return response.data;
};

export default api;
