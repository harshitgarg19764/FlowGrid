import apiClient from '../../services/api';

const readSession = ({ data }) => {
  const session = data.data ?? data;
  return { ...session, accessToken: session.accessToken ?? session.token };
};

/**
 * Authentication Service
 * Handles user registration, login, logout, and session management
 */

export const authService = {
  /**
   * Register a new user
   */
  register: async ({ firstName, lastName, name, ...credentials }) => {
    const response = await apiClient.post('/auth/register', {
      ...credentials,
      name: name ?? [firstName, lastName].filter(Boolean).join(' '),
    });
    return readSession(response);
  },

  /**
   * Login user
   */
  login: async (credentials) => {
    const response = await apiClient.post('/auth/login', credentials);
    return readSession(response);
  },

  /**
   * Logout user
   */
  logout: async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch (error) {
      // Even if API call fails, clear local data
      console.error('Logout API error:', error);
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');
    }
  },

  /**
   * Get current user info
   */
  getCurrentUser: async () => {
    const response = await apiClient.get('/auth/me');
    return response.data.data ?? response.data;
  },

  /**
   * Request password reset
   */
  requestPasswordReset: async (email) => {
    const response = await apiClient.post('/auth/forgot-password', { email });
    return response.data;
  },

  /**
   * Reset password with token
   */
  resetPassword: async (token, newPassword) => {
    const response = await apiClient.post('/auth/reset-password', {
      token,
      newPassword,
    });
    return response.data;
  },
};

export default authService;
