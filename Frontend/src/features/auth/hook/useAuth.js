import { useDispatch } from "react-redux";
import { useCallback } from "react";
import { register, login, getMe, resendVerification } from "../service/auth.api";
import { setUser, setLoading, setError } from "../auth.slice";


export function useAuth() {


    const dispatch = useDispatch()

    const handleRegister = useCallback(async ({ email, username, password }) => {
        try {
            dispatch(setLoading(true))
            dispatch(setError(null))
            const data = await register({ email, username, password })
            return data
        } catch (error) {
            dispatch(setError(error.response?.data?.message || "Registration failed"))
            return null
        } finally {
            dispatch(setLoading(false))
        }
    }, [dispatch])

    const handleLogin = useCallback(async ({ email, password }) => {
        try {
            dispatch(setLoading(true))
            dispatch(setError(null))
            const data = await login({ email, password })
            dispatch(setUser(data.user))
            return true
        } catch (err) {
            dispatch(setError(err.response?.data?.message || "Login failed"))
            return false
        } finally {
            dispatch(setLoading(false))
        }
    }, [dispatch])

    const handleResendVerification = useCallback(async ({ email }) => {
        try {
            dispatch(setLoading(true))
            dispatch(setError(null))
            return await resendVerification({ email })
        } catch (error) {
            dispatch(setError(error.response?.data?.message || "Could not resend verification email"))
            return null
        } finally {
            dispatch(setLoading(false))
        }
    }, [dispatch])

    const handleGetMe = useCallback(async () => {
        try {
            dispatch(setLoading(true))
            const data = await getMe()
            dispatch(setUser(data.user))
            dispatch(setError(null))
        } catch (err) {
            if (err.response?.status === 401) {
                dispatch(setUser(null))
                dispatch(setError(null))
            } else {
                dispatch(setError(err.response?.data?.message || "Failed to fetch user data"))
            }
        } finally {
            dispatch(setLoading(false))
        }
    }, [dispatch])

    return {
        handleRegister,
        handleLogin,
        handleResendVerification,
        handleGetMe,
    }

}