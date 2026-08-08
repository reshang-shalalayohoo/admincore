import api from './api';

export interface LoginPayload {
  username: string;
  password: string;
}

export interface LoginResponse {
  user: Record<string, unknown>;
  token: string;
}

export interface RegisterPayload {
  [key: string]: unknown;
}

export const authService = {
  async login(payload: LoginPayload): Promise<LoginResponse> {
    const { data } = await api.post<LoginResponse>('/login', payload);
    // Store the token
    if (typeof window !== 'undefined' && data.token) {
      localStorage.setItem('auth_token', data.token);
    }
    return data;
  },

  async register(formData: FormData) {
    const { data } = await api.post('/register', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  async getUser() {
    const { data } = await api.get('/user');
    return data;
  },

  async logout() {
    await api.post('/logout');
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
    }
  },
};
