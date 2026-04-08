<template>
  <div class="flex min-h-screen flex-col items-center justify-center bg-pink-50 p-4">
    <div class="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 text-center">
      <h1 class="text-3xl font-bold text-gray-800 mb-6">Almost There!</h1>
      <p class="text-gray-600 mb-8">
        To feel your partner's touch and hear their voice, we need a few permissions.
      </p>

      <div class="space-y-4 mb-8">
        <div class="p-4 border rounded-lg flex flex-col items-start" :class="notificationsGranted ? 'border-green-300 bg-green-50' : 'border-gray-200 bg-gray-50'">
          <h3 class="font-semibold text-gray-800 flex items-center">
            <span v-if="notificationsGranted" class="mr-2 text-green-600">✓</span>
            Push Notifications
          </h3>
          <p class="text-sm text-gray-500 mt-1 text-left">To know when your partner is pressing the heart.</p>
          <button 
            v-if="!notificationsGranted" 
            @click="requestNotifications" 
            class="mt-3 text-sm bg-pink-100 text-pink-700 px-3 py-1.5 rounded-md hover:bg-pink-200 font-medium"
          >
            Allow Notifications
          </button>
        </div>

        <div class="p-4 border rounded-lg flex flex-col items-start" :class="micGranted ? 'border-green-300 bg-green-50' : 'border-gray-200 bg-gray-50'">
          <h3 class="font-semibold text-gray-800 flex items-center">
            <span v-if="micGranted" class="mr-2 text-green-600">✓</span>
            Microphone Access
          </h3>
          <p class="text-sm text-gray-500 mt-1 text-left">To whisper sweet nothings when you both hold the heart.</p>
          <button 
            v-if="!micGranted" 
            @click="requestMicrophone" 
            class="mt-3 text-sm bg-pink-100 text-pink-700 px-3 py-1.5 rounded-md hover:bg-pink-200 font-medium"
          >
            Allow Microphone
          </button>
        </div>
      </div>

      <button 
        @click="finishOnboarding"
        :disabled="!notificationsGranted || !micGranted"
        class="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-bold text-white bg-pink-600 hover:bg-pink-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-pink-500 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Continue to App
      </button>
      
      <p v-if="error" class="mt-4 text-center text-sm text-red-600">{{ error }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useUserStore } from '~/stores/user';
import { useStorage } from '@vueuse/core';
import { useRuntimeConfig } from '#app';
import { usePush } from '~/composables/usePush';

const notificationsGranted = ref(false);
const micGranted = ref(false);
const error = ref('');
const router = useRouter();
const userStore = useUserStore();
const config = useRuntimeConfig();
const { subscribeToPush } = usePush();

const requestNotifications = async () => {
  try {
    if (!('Notification' in window)) {
      throw new Error('Notifications are not supported in this browser. (If on iOS, you must Add to Home Screen first)');
    }
    const permission = await window.Notification.requestPermission();
    if (permission === 'granted') {
      notificationsGranted.value = true;
      
      // Use the global composable to handle subscription and backend sync
      if (userStore.user?.id) {
        await subscribeToPush(userStore.user.id);
      }
    } else {
      error.value = "Notification permission denied.";
    }
  } catch (e: any) {
    error.value = e.message;
  }
};

const requestMicrophone = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    micGranted.value = true;
    // Immediately stop the tracks to release the microphone
    stream.getTracks().forEach(track => track.stop());
  } catch (e: any) {
    error.value = "Microphone access denied.";
  }
};

const finishOnboarding = () => {
  localStorage.setItem('feel-me-permissions', 'true');
  
  if (userStore.user?.partnerId) {
    router.replace('/heart');
  } else {
    router.replace('/pair');
  }
};

onMounted(() => {
  if (import.meta.client && 'Notification' in window && window.Notification.permission === 'granted') {
    notificationsGranted.value = true;
  }
  // No easy synchronous way to check mic permission without prompting in all browsers, 
  // but navigator.permissions API works in some:
  if (import.meta.client && navigator.permissions && navigator.permissions.query) {
    navigator.permissions.query({ name: 'microphone' as PermissionName }).then(res => {
      if (res.state === 'granted') micGranted.value = true;
    }).catch(e => console.log(e));
  }
});
</script>