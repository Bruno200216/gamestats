/**
 * API base URL. En producción definir VITE_API_URL al hacer el build.
 * En desarrollo usa localhost:8080 si no está definida.
 */
export const API = import.meta.env.VITE_API_URL || 'http://localhost:8080'
