// apiService.js
import axios from 'axios';
import config from './ios/config';

// Create axios instance with base configuration
const apiClient = axios.create({
  baseURL: config.BASE_URL,
  timeout: config.REQUEST_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Request interceptor for logging
apiClient.interceptors.request.use(
  (request) => {
    console.log('🚀 API Request:', {
      method: request.method?.toUpperCase(),
      url: request.url,
      baseURL: request.baseURL,
      data: request.data
    });
    return request;
  },
  (error) => {
    console.error('❌ Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for logging and error handling
apiClient.interceptors.response.use(
  (response) => {
    console.log('✅ API Response:', {
      status: response.status,
      url: response.config.url,
      data: response.data
    });
    return response;
  },
  (error) => {
    console.error('❌ API Error:', {
      status: error.response?.status,
      message: error.message,
      url: error.config?.url,
      data: error.response?.data
    });
    return Promise.reject(error);
  }
);

// API service functions
export const apiService = {
  // Add task to FastAPI
  addTask: async (description, dueDate = null) => {
    try {
    

      const payload = {
        params:{
        userid: 'kshitijpandey',
        tasktext : description.trim(),
        addtocal:0,
        priority:0,
        startdatetime: new Date().toISOString(),
        enddatetime: dueDate ? dueDate.toISOString() : new Date(Date.now() + 24 * 60 * 60 * 1000),
        donestatus: 0,
        donestatus_datetime: new Date().toISOString(),
        remarks: 'hehe haha',
        addedby_userid: 'kshitijpandey',
        addedby_datetime: new Date().toISOString(),
        uniqueidentifyer: 'kshitijpandey001',
        taskack: 0,
        taskack_datetime: new Date().toISOString(),
        }
      };





      console.log('📝 Adding task to API:', payload);

      const response = await apiClient.post(config.ENDPOINTS.ADD_TASK, payload);
      
      console.log('✅ Task added successfully:', response.data);
      return {
        success: true,
        data: response.data,
        message: 'Task added successfully'
      };
    } catch (error) {
      console.error('💥 Error adding task to API:', error);
      
      // Handle different error types
      if (error.code === 'ECONNABORTED') {
        return {
          success: false,
          error: 'Request timeout - please check your internet connection',
          data: null
        };
      }
      
      if (error.response) {
        // Server responded with error status
        return {
          success: false,
          error: error.response.data?.message || `Server error: ${error.response.status}`,
          data: null
        };
      }
      
      if (error.request) {
        // Network error
        return {
          success: false,
          error: 'Network error - please check your internet connection',
          data: null
        };
      }
      
      return {
        success: false,
        error: error.message || 'Unknown error occurred',
        data: null
      };
    }
  },

  // Get all tasks (optional)
  getTasks: async () => {
    try {
      const response = await apiClient.get(config.ENDPOINTS.GET_TASKS);
      return {
        success: true,
        data: response.data,
        message: 'Tasks retrieved successfully'
      };
    } catch (error) {
      console.error('💥 Error getting tasks:', error);
      return {
        success: false,
        error: error.message || 'Failed to get tasks',
        data: null
      };
    }
  },

  // Update task (optional)
  updateTask: async (taskId, updates) => {
    try {
      const response = await apiClient.put(`${config.ENDPOINTS.UPDATE_TASK}/${taskId}`, updates);
      return {
        success: true,
        data: response.data,
        message: 'Task updated successfully'
      };
    } catch (error) {
      console.error('💥 Error updating task:', error);
      return {
        success: false,
        error: error.message || 'Failed to update task',
        data: null
      };
    }
  },

  // Delete task (optional)
  deleteTask: async (taskId) => {
    try {
      const response = await apiClient.delete(`${config.ENDPOINTS.DELETE_TASK}/${taskId}`);
      return {
        success: true,
        data: response.data,
        message: 'Task deleted successfully'
      };
    } catch (error) {
      console.error('💥 Error deleting task:', error);
      return {
        success: false,
        error: error.message || 'Failed to delete task',
        data: null
      };
    }
  },

  // Test API connection
  testConnection: async () => {
    try {
      const response = await apiClient.get('/health');
      return {
        success: true,
        message: 'API connection successful',
        data: response.data
      };
    } catch (error) {
      return {
        success: false,
        error: 'API connection failed',
        data: null
      };
    }
  }
};

export default apiService;