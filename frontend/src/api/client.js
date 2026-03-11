import axios from 'axios';

const API_BASE = 'http://localhost:8000/api';

const api = axios.create({
    baseURL: API_BASE,
    timeout: 300000, // 5 min for long inference
    headers: { 'Content-Type': 'application/json' },
});

// Models
export const getOllamaStatus = () => api.get('/models/status');
export const getAvailableModels = () => api.get('/models/available');
export const getStoredModels = () => api.get('/models');

// Prompts
export const runPrompt = (data) => api.post('/run_prompt', data);
export const getPrompts = (params) => api.get('/prompts', { params });

// Benchmark
export const runBenchmark = (data) => api.post('/run_benchmark', data);

// Results
export const getResults = (params) => api.get('/results', { params });
export const getLeaderboard = () => api.get('/results/leaderboard');
export const compareModels = (models) => api.get('/results/compare', { params: { models } });
export const getDashboardStats = () => api.get('/results/stats');

// Datasets
export const createDataset = (data) => api.post('/datasets', data);
export const getDatasets = () => api.get('/datasets');
export const getDataset = (id) => api.get(`/datasets/${id}`);
export const addDatasetItems = (id, data) => api.post(`/datasets/${id}/items`, data);
export const deleteDataset = (id) => api.delete(`/datasets/${id}`);
export const importDataset = (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/datasets/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    });
};

export default api;
