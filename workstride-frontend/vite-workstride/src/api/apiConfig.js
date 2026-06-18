// API Configuration
export const API_CONFIG = {
    // Base URLs
    BASE_URL: "http://localhost:5000/api",
    SOCKET_URL: "http://localhost:5000",

    // Request timeouts (in milliseconds)
    TIMEOUT: 10000,
    RETRY_TIMEOUT: 2000,

    // Pagination defaults
    DEFAULT_PAGE_SIZE: 10,
    MAX_PAGE_SIZE: 100,

    // File upload limits
    MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
    ALLOWED_FILE_TYPES: [
        'image/jpeg',
        'image/png',
        'image/gif',
        'application/pdf',
        'text/csv',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ],

    // Cache settings
    CACHE_DURATION: 5 * 60 * 1000, // 5 minutes

    // Rate limiting
    MAX_RETRIES: 3,
    RETRY_DELAY: 1000,

    // Environment
    IS_PRODUCTION: import.meta.env.MODE === 'production',
    IS_DEVELOPMENT: import.meta.env.MODE === 'development',

    // Feature flags
    FEATURES: {
        REAL_TIME_NOTIFICATIONS: true,
        FILE_UPLOAD: true,
        BULK_OPERATIONS: true,
        EXPORT_DATA: true,
        ADVANCED_SEARCH: true
    }
};

// HTTP Status Codes
export const HTTP_STATUS = {
    OK: 200,
    CREATED: 201,
    NO_CONTENT: 204,
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    UNPROCESSABLE_ENTITY: 422,
    TOO_MANY_REQUESTS: 429,
    INTERNAL_SERVER_ERROR: 500,
    BAD_GATEWAY: 502,
    SERVICE_UNAVAILABLE: 503
};

// API Response Status
export const API_STATUS = {
    SUCCESS: 'success',
    ERROR: 'error',
    LOADING: 'loading',
    IDLE: 'idle'
};

// Common API headers
export const COMMON_HEADERS = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'X-Requested-With': 'XMLHttpRequest'
};