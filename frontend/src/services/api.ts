import axios from "axios"

declare module "axios" {
    interface AxiosRequestConfig {
        preserveDataOnError?: boolean;
    }
}

export const api = axios.create({
    baseURL:import.meta.env.VITE_API_BASE_URL,
    withCredentials:true
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const customError = error.response?.data ? { 
            ...error.response.data.error, 
            message: error.response.data.message,
            ...(error.config?.preserveDataOnError ? { data: error.response.data?.data ?? null } : {})
        } : error.message || "An unexpected error occurred";
        return Promise.reject(customError);
    }
)