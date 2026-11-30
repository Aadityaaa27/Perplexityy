import axios from 'axios'


const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || (
        import.meta.env.PROD ? window.location.origin : "http://localhost:3000"
    ),
    withCredentials: true,
})

export async function register({ email, username, password }) {
    const response = await api.post("/api/auth/register", { email, username, password })
    return response.data
}

export async function login({ email, password }) {
    const response = await api.post("/api/auth/login", { email, password })
    return response.data
}

export async function resendVerification({ email }) {
    const response = await api.post("/api/auth/resend-verification", { email })
    return response.data
}

export async function getMe() {
    const response = await api.get("/api/auth/get-me")
    return response.data
}