import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';

// Create axios instance
const api: AxiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // Handle 401 errors (token expired)
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (refreshToken) {
          const response = await axios.post(`${api.defaults.baseURL}/api/auth/refresh`, {
            refreshToken
          });

          const { accessToken, refreshToken: newRefreshToken } = response.data.data;
          
          localStorage.setItem('accessToken', accessToken);
          localStorage.setItem('refreshToken', newRefreshToken);

          // Retry original request with new token
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        // Refresh failed, redirect to login
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
      window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// API methods
export const apiClient = {
  // GET request
  get: <T = any>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> => {
    return api.get(url, config);
  },

  // POST request
  post: <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> => {
    return api.post(url, data, config);
  },

  // PUT request
  put: <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> => {
    return api.put(url, data, config);
  },

  // PATCH request
  patch: <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> => {
    return api.patch(url, data, config);
  },

  // DELETE request
  delete: <T = any>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> => {
    return api.delete(url, config);
  },

  // Upload file
  upload: <T = any>(url: string, formData: FormData, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> => {
    return api.post(url, formData, {
      ...config,
      headers: {
        ...config?.headers,
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  // Download file
  download: (url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<Blob>> => {
    return api.get(url, {
      ...config,
      responseType: 'blob',
    });
  },
};

// Auth API
export const authAPI = {
  login: (email: string, password: string) => {
    return apiClient.post('/api/auth/login', { email, password });
  },

  register: (userData: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
    institutionId?: string;
    role?: string;
  }) => {
    return apiClient.post('/api/auth/register', userData);
  },

  logout: () => {
    return apiClient.post('/api/auth/logout');
  },

  refreshToken: (refreshToken: string) => {
    return apiClient.post('/api/auth/refresh', { refreshToken });
  },

  forgotPassword: (email: string) => {
    return apiClient.post('/api/auth/forgot-password', { email });
  },

  resetPassword: (token: string, password: string) => {
    return apiClient.post('/api/auth/reset-password', { token, password });
  },

  getCurrentUser: () => {
    return apiClient.get('/api/auth/me');
  },

  updateProfile: (userData: {
    firstName?: string;
    lastName?: string;
    phone?: string;
  }) => {
    return apiClient.put('/api/auth/me', userData);
  },

  changePassword: (currentPassword: string, newPassword: string) => {
    return apiClient.put('/api/auth/change-password', { currentPassword, newPassword });
  },
};

// Chat API
export const chatAPI = {
  sendMessage: (messageData: {
    content: string;
    type: string;
    language: string;
    sessionId?: string;
    institutionId?: string;
  }) => {
    return apiClient.post('/api/chat/message', messageData);
  },

  getChatHistory: (sessionId: string, limit?: number, offset?: number) => {
    return apiClient.get(`/api/chat/history/${sessionId}`, {
      params: { limit, offset }
    });
  },

  getActiveSessions: (params?: {
    institutionId?: string;
    status?: string;
    limit?: number;
    offset?: number;
  }) => {
    return apiClient.get('/api/chat/sessions', { params });
  },

  closeSession: (sessionId: string) => {
    return apiClient.post(`/api/chat/sessions/${sessionId}/close`);
  },

  escalateSession: (sessionId: string, reason?: string, staffId?: string) => {
    return apiClient.post(`/api/chat/sessions/${sessionId}/escalate`, { reason, staffId });
  },

  getSessionDetails: (sessionId: string) => {
    return apiClient.get(`/api/chat/sessions/${sessionId}`);
  },

  getAnalytics: (params?: {
    institutionId?: string;
    startDate?: string;
    endDate?: string;
    groupBy?: string;
  }) => {
    return apiClient.get('/api/chat/analytics', { params });
  },

  searchMessages: (params: {
    query: string;
    institutionId?: string;
    sessionId?: string;
    limit?: number;
    offset?: number;
  }) => {
    return apiClient.get('/api/chat/search', { params });
  },
};

// Institution API
export const institutionAPI = {
  getInstitutions: (params?: {
    limit?: number;
    offset?: number;
    search?: string;
  }) => {
    return apiClient.get('/api/institutions', { params });
  },

  getInstitutionById: (id: string) => {
    return apiClient.get(`/api/institutions/${id}`);
  },

  getInstitutionByDomain: (domain: string) => {
    return apiClient.get(`/api/institutions/domain/${domain}`);
  },

  createInstitution: (institutionData: {
    name: string;
    domain: string;
    email: string;
    phone?: string;
    address?: string;
    website?: string;
    description?: string;
  }) => {
    return apiClient.post('/api/institutions', institutionData);
  },

  updateInstitution: (id: string, institutionData: any) => {
    return apiClient.put(`/api/institutions/${id}`, institutionData);
  },

  deleteInstitution: (id: string) => {
    return apiClient.delete(`/api/institutions/${id}`);
  },

  getInstitutionStaff: (id: string, params?: {
    limit?: number;
    offset?: number;
  }) => {
    return apiClient.get(`/api/institutions/${id}/staff`, { params });
  },

  getInstitutionAnalytics: (id: string, params?: {
    startDate?: string;
    endDate?: string;
    groupBy?: string;
  }) => {
    return apiClient.get(`/api/institutions/${id}/analytics`, { params });
  },

  getEmbedCode: (id: string) => {
    return apiClient.get(`/api/institutions/${id}/embed-code`);
  },
};

// AI API
export const aiAPI = {
  processRequest: (requestData: {
    content: string;
    type: string;
    language: string;
    institutionId?: string;
  }) => {
    return apiClient.post('/api/ai/process', requestData);
  },

  translateText: (text: string, sourceLanguage: string, targetLanguage: string) => {
    return apiClient.post('/api/ai/translate', {
      text,
      sourceLanguage,
      targetLanguage
    });
  },

  detectLanguage: (text: string) => {
    return apiClient.post('/api/ai/detect-language', { text });
  },

  textToSpeech: (text: string, language: string, voice?: string, speed?: number) => {
    return apiClient.post('/api/ai/text-to-speech', {
      text,
      language,
      voice,
      speed
    });
  },

  speechToText: (audioData: string, language: string, format?: string) => {
    return apiClient.post('/api/ai/speech-to-text', {
      audioData,
      language,
      format
    });
  },

  getSupportedLanguages: () => {
    return apiClient.get('/api/ai/languages');
  },

  getSupportedVoices: (language?: string) => {
    return apiClient.get('/api/ai/voices', {
      params: { language }
    });
  },

  getStatus: () => {
    return apiClient.get('/api/ai/status');
  },
};

// Upload API
export const uploadAPI = {
  uploadDocument: (formData: FormData) => {
    return apiClient.upload('/api/upload/document', formData);
  },

  uploadMultipleDocuments: (formData: FormData) => {
    return apiClient.upload('/api/upload/documents', formData);
  },

  uploadAudio: (formData: FormData) => {
    return apiClient.upload('/api/upload/audio', formData);
  },

  uploadImage: (formData: FormData) => {
    return apiClient.upload('/api/upload/image', formData);
  },

  getUploadStatus: (id: string) => {
    return apiClient.get(`/api/upload/status/${id}`);
  },

  deleteUpload: (id: string) => {
    return apiClient.delete(`/api/upload/${id}`);
  },

  getUploadHistory: (params?: {
    limit?: number;
    offset?: number;
    institutionId?: string;
  }) => {
    return apiClient.get('/api/upload/history', { params });
  },

  processDocument: (id: string) => {
    return apiClient.post(`/api/upload/process/${id}`);
  },

  getFileInfo: (id: string) => {
    return apiClient.get(`/api/upload/info/${id}`);
  },

  downloadFile: (id: string) => {
    return apiClient.download(`/api/upload/download/${id}`);
  },
};

// Admin API
export const adminAPI = {
  getDashboard: () => {
    return apiClient.get('/api/admin/dashboard');
  },

  getUsers: (params?: {
    limit?: number;
    offset?: number;
    search?: string;
    role?: string;
    institutionId?: string;
  }) => {
    return apiClient.get('/api/admin/users', { params });
  },

  getUserById: (id: string) => {
    return apiClient.get(`/api/admin/users/${id}`);
  },

  updateUser: (id: string, userData: any) => {
    return apiClient.put(`/api/admin/users/${id}`, userData);
  },

  deleteUser: (id: string) => {
    return apiClient.delete(`/api/admin/users/${id}`);
  },

  getStaff: (params?: {
    limit?: number;
    offset?: number;
    search?: string;
    role?: string;
    institutionId?: string;
  }) => {
    return apiClient.get('/api/admin/staff', { params });
  },

  createStaff: (staffData: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
    role: string;
    institutionId: string;
  }) => {
    return apiClient.post('/api/admin/staff', staffData);
  },

  updateStaff: (id: string, staffData: any) => {
    return apiClient.put(`/api/admin/staff/${id}`, staffData);
  },

  deleteStaff: (id: string) => {
    return apiClient.delete(`/api/admin/staff/${id}`);
  },

  getDocuments: (params?: {
    limit?: number;
    offset?: number;
    search?: string;
    institutionId?: string;
    status?: string;
  }) => {
    return apiClient.get('/api/admin/documents', { params });
  },

  deleteDocument: (id: string) => {
    return apiClient.delete(`/api/admin/documents/${id}`);
  },

  getFAQs: (params?: {
    limit?: number;
    offset?: number;
    search?: string;
    institutionId?: string;
    category?: string;
    language?: string;
  }) => {
    return apiClient.get('/api/admin/faqs', { params });
  },

  createFAQ: (faqData: {
    question: string;
    answer: string;
    category?: string;
    language: string;
    priority?: number;
    institutionId: string;
  }) => {
    return apiClient.post('/api/admin/faqs', faqData);
  },

  updateFAQ: (id: string, faqData: any) => {
    return apiClient.put(`/api/admin/faqs/${id}`, faqData);
  },

  deleteFAQ: (id: string) => {
    return apiClient.delete(`/api/admin/faqs/${id}`);
  },

  getAnalytics: (params?: {
    startDate?: string;
    endDate?: string;
    institutionId?: string;
    groupBy?: string;
  }) => {
    return apiClient.get('/api/admin/analytics', { params });
  },

  getSystemSettings: () => {
    return apiClient.get('/api/admin/settings');
  },

  updateSystemSettings: (settings: any) => {
    return apiClient.put('/api/admin/settings', { settings });
  },
};

export default api;