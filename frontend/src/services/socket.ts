import { io, Socket } from "socket.io-client";
import { store } from "../store";
import { addNotification } from "../features/notify/notifySlice";
import { pushBrowserNotification } from "./notification";

class SocketService {
    private socket: Socket | null = null;
    private reconnectAttempts = 0;
    private maxReconnectAttempts = 5;

    connect() {
        if(this.socket?.connected) return;

        // If socket exists and is in connecting state, don't start a new connection
        if(this.socket && !this.socket.connected) {
            console.log("Socket connection already in progress...");
            return;
        }

        const socketUrl = import.meta.env.VITE_API_BASE_URL?.replace('/api/v1', '')?.replace('http://', 'ws://') || "http://localhost:5000";

        const socket = io(socketUrl, {
            withCredentials: true,
            transports: ["websocket", "polling"],
            reconnection: true,
            reconnectionAttempts: this.maxReconnectAttempts,
            reconnectionDelay: 1000,
            reconnectionDelayMax: 5000,
            autoConnect: true,
            timeout: 20000
        });

        this.socket = socket;

        socket.on("connect", () => {
            console.log("Socket connected:", socket.id);
            this.reconnectAttempts = 0;
        });

        socket.on("notification:new", async (data: any) => {
            console.log("New notification received:", data);

            store.dispatch(addNotification(data));

            // Show browser notification if permitted
            if(Notification.permission === 'granted') {
              pushBrowserNotification(data);
            }
            else if(Notification.permission !== 'denied') {
                // If the user denied the request, we can still ask for permission again, in the next run
                await Notification.requestPermission().then(permission => {
                    if(permission === 'granted') {
                        pushBrowserNotification(data);
                    }
                });
            }
        });


        this.socket.on("disconnect", () => {
            console.log("Socket disconnected");
            // this.reconnectAttempts()

            this.reconnect();
        });

        this.socket.on("error", (err) => {
            console.error("Socket error:", err);
        });
    }

    disconnect() {
        if(this.socket) {
            console.log("Disconnecting socket...");
            this.socket.disconnect();
            this.socket = null;
            this.reconnectAttempts = 0;
        }
    }

    emit(event: string, data: any) {
        if(this.socket) {
            this.socket.emit(event, data);
        }
    }

    ping() {
        this.emit("ping", {});
    }

    private reconnect() {
        if(this.reconnectAttempts < this.maxReconnectAttempts) {
            console.log(`Attempting to reconnect... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
            this.reconnectAttempts++;
            
            setTimeout(() => {
                this.socket?.connect();
            }, 2000);
        }
    }


}

export const socketService = new SocketService();
