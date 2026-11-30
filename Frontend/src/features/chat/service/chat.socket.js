import { io } from "socket.io-client";


export const initializeSocketConnection = () => {
    const socketUrl = import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL || (
        import.meta.env.PROD ? window.location.origin : "http://localhost:3000"
    )
    const socket = io(socketUrl, {
        withCredentials: true,
    })

    socket.on("connect", () => {
        console.log("Connected to Socket.IO server")
    })

}