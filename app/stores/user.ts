import { defineStore } from 'pinia';
import { ref } from 'vue';
import { io, Socket } from 'socket.io-client';

export interface User {
  id: string;
  email: string;
  partnerCode: string;
  partnerId: string | null;
}

export const useUserStore = defineStore('user', () => {
  const user = ref<User | null>(null);
  const socket = ref<Socket | null>(null);
  const isConnected = ref(false);

  // Setup WS Connection
  const initSocket = (backendUrl: string) => {
    if (!user.value) return;

    if (socket.value) {
      socket.value.disconnect();
    }

    const newSocket = io(backendUrl, {
      query: { userId: user.value.id },
      transports: ['websocket'],
    });

    newSocket.on('connect', () => {
      isConnected.value = true;
      console.log('Socket connected');
    });

    newSocket.on('disconnect', () => {
      isConnected.value = false;
      console.log('Socket disconnected');
    });

    socket.value = newSocket;
  };

  const setUser = (newUser: User) => {
    user.value = newUser;
    // Persist to local storage manually or via plugin, we can just use @vueuse/core useStorage
  };

  const logout = () => {
    if (socket.value) {
      socket.value.disconnect();
    }
    user.value = null;
    socket.value = null;
    isConnected.value = false;
  };

  return {
    user,
    socket,
    isConnected,
    initSocket,
    setUser,
    logout,
  };
}, {
  // Can use persist if pinia-plugin-persistedstate is installed, but for simplicity we'll handle localStorage in components or setup
});
