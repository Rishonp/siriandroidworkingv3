// config.js
const isDevelopment = __DEV__;

const config = {
  // Base URLs for different environments
  BASE_URL: isDevelopment 
    ? 'http://192.168.0.113:8000'  // Local development
    : 'http://192.168.0.113:8000',  // Production API
  
  // API endpoints
  ENDPOINTS: {
    ADD_TASK: '/AddTask/',
    GET_TASKS: '/tasks',
    UPDATE_TASK: '/tasks',
    DELETE_TASK: '/tasks'
  },
  
  // Request timeout
  REQUEST_TIMEOUT: 50000, // 50 seconds

  // Retry configuration
  MAX_RETRIES: 3,
  RETRY_DELAY: 1000, // 1 second
};

export default config;