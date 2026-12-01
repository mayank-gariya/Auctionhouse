import { io } from "socket.io-client";

export const createSocket = () =>
  io(import.meta.env.VITE_SOCKET_URL || undefined, {
    autoConnect: false,
    auth: (send) => send({ token: localStorage.getItem("accessToken") }),
  });