<template>
  <div class="flex min-h-screen flex-col items-center justify-center bg-pink-50 p-4">
    <div class="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 text-center">
      <h1 class="text-3xl font-bold text-gray-800 mb-2">Connect</h1>
      <p class="text-gray-500 mb-8">Share your code or enter your partner's code to pair up.</p>
      
      <!-- Your Code -->
      <div class="mb-8 p-6 bg-pink-50 rounded-xl border border-pink-100">
        <p class="text-sm font-medium text-pink-800 mb-2 uppercase tracking-wide">Your Partner Code</p>
        <p class="text-4xl font-mono font-bold tracking-widest text-pink-600">{{ userStore.user?.partnerCode }}</p>
        <p class="text-xs text-pink-600 mt-2">Give this to your partner</p>
      </div>

      <div class="relative flex items-center py-5">
        <div class="flex-grow border-t border-gray-200"></div>
        <span class="flex-shrink-0 mx-4 text-gray-400 text-sm">OR</span>
        <div class="flex-grow border-t border-gray-200"></div>
      </div>

      <!-- Enter Partner Code -->
      <form @submit.prevent="proposePairing" class="space-y-4">
        <div>
          <label for="partnerCode" class="block text-sm font-medium text-gray-700 text-left">Enter partner's code</label>
          <input 
            type="text" 
            id="partnerCode" 
            v-model="partnerCodeInput" 
            required
            class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-3 text-center text-xl font-mono uppercase tracking-widest shadow-sm focus:border-pink-500 focus:outline-none focus:ring-1 focus:ring-pink-500"
            placeholder="XXXXXX"
          />
        </div>

        <button 
          type="submit" 
          :disabled="isLoading || !partnerCodeInput"
          class="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-bold text-white bg-pink-600 hover:bg-pink-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-pink-500 disabled:opacity-50"
        >
          <span v-if="isLoading">Connecting...</span>
          <span v-else>Connect</span>
        </button>
      </form>
      
      <p v-if="error" class="mt-4 text-center text-sm text-red-600">{{ error }}</p>
      <p v-if="message" class="mt-4 text-center text-sm text-green-600">{{ message }}</p>

      <!-- Incoming Request Modal -->
      <div v-if="incomingRequest" class="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
        <div class="bg-white rounded-2xl p-6 w-full max-w-sm text-center shadow-2xl">
          <div class="mb-4 text-pink-500">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </div>
          <h3 class="text-xl font-bold text-gray-900 mb-2">Pairing Request</h3>
          <p class="text-gray-600 mb-6">
            <span class="font-semibold">{{ incomingRequest.email }}</span> wants to connect with you!
          </p>
          <div class="flex space-x-3">
            <button @click="rejectRequest" class="flex-1 py-2 px-4 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 font-medium">Decline</button>
            <button @click="acceptRequest" class="flex-1 py-2 px-4 bg-pink-600 text-white rounded-md hover:bg-pink-700 font-medium shadow-sm">Accept</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useUserStore } from '~/stores/user';
import { useRuntimeConfig } from '#app';
import { useStorage } from '@vueuse/core';

const router = useRouter();
const userStore = useUserStore();
const config = useRuntimeConfig();

const partnerCodeInput = ref('');
const isLoading = ref(false);
const error = ref('');
const message = ref('');
const incomingRequest = ref<{ requesterId: string, email: string } | null>(null);

onMounted(() => {
  if (!userStore.user) {
    router.replace('/auth');
    return;
  }
  
  if (!userStore.socket) {
    userStore.initSocket(config.public.backendUrl);
  }

  const socket = userStore.socket;
  
  if (socket) {
    socket.on('pairing:request', (data) => {
      incomingRequest.value = data;
    });

    socket.on('pairing:sent', (data) => {
      message.value = data.message;
      isLoading.value = false;
    });

    socket.on('pairing:error', (data) => {
      error.value = data.message;
      isLoading.value = false;
    });

    socket.on('pairing:success', () => {
      // Mark user as paired in local storage
      if (userStore.user) {
        userStore.user.partnerId = 'paired'; // Just a flag so the app knows we are paired
        
        const localUserStr = localStorage.getItem('feel-me-user');
        if (localUserStr) {
          const localUser = JSON.parse(localUserStr);
          localUser.partnerId = 'paired';
          localStorage.setItem('feel-me-user', JSON.stringify(localUser));
        }
      }
      router.replace('/heart');
    });
  }
});

onUnmounted(() => {
  const socket = userStore.socket;
  if (socket) {
    socket.off('pairing:request');
    socket.off('pairing:sent');
    socket.off('pairing:error');
    socket.off('pairing:success');
  }
});

const proposePairing = () => {
  if (!partnerCodeInput.value || !userStore.socket) return;
  isLoading.value = true;
  error.value = '';
  message.value = '';
  userStore.socket.emit('pairing:propose', { partnerCode: partnerCodeInput.value.toUpperCase() });
};

const acceptRequest = () => {
  if (!incomingRequest.value || !userStore.socket) return;
  userStore.socket.emit('pairing:confirm', { requesterId: incomingRequest.value.requesterId });
  incomingRequest.value = null;
};

const rejectRequest = () => {
  incomingRequest.value = null;
};
</script>