import axios from 'axios';

// Instancia de Axios configurada para la API RESTful de FastAPI
export const apiClient = axios.create({
  baseURL: 'http://127.0.0.1:8000',
  headers: {
    'Content-Type': 'application/json',
  },
});

// TODO: En el futuro aquí se configurarán los Interceptors para AWS Cognito.

export default apiClient;
