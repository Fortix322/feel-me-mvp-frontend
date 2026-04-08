<template>
  <div class="flex min-h-screen flex-col items-center justify-center bg-pink-50 p-4">
    <div class="w-full max-w-md bg-white rounded-2xl shadow-xl p-8">
      <div class="text-center mb-8">
        <h1 class="text-3xl font-bold text-gray-800">Welcome to Feel-Me</h1>
        <p class="text-gray-500 mt-2">Enter your email to connect with your partner</p>
      </div>
      
      <form @submit.prevent="handleRegister" class="space-y-6">
        <div>
          <label for="email" class="block text-sm font-medium text-gray-700">Email address</label>
          <input 
            type="email" 
            id="email" 
            v-model="email" 
            required
            class="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-pink-500 focus:outline-none focus:ring-1 focus:ring-pink-500"
            placeholder="you@example.com"
          />
        </div>

        <button 
          type="submit" 
          :disabled="isLoading"
          class="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-pink-600 hover:bg-pink-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-pink-500 disabled:opacity-50"
        >
          <span v-if="isLoading">Loading...</span>
          <span v-else>Continue</span>
        </button>
      </form>
      
      <p v-if="error" class="mt-4 text-center text-sm text-red-600">{{ error }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useUserStore } from '~/stores/user';
import { useStorage } from '@vueuse/core';
import { useRuntimeConfig } from '#app';

const email = ref('');
const isLoading = ref(false);
const error = ref('');
const router = useRouter();
const userStore = useUserStore();
const config = useRuntimeConfig();

const handleRegister = async () => {
  try {
    isLoading.value = true;
    error.value = '';
    
    const response = await fetch(`${config.public.backendUrl}/user/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.value }),
    });

    if (!response.ok) {
      throw new Error('Failed to register');
    }

    const userData = await response.json();
    
    // Save to pinia & local storage
    userStore.setUser(userData);
    localStorage.setItem('feel-me-user', JSON.stringify(userData));

    // Proceed to onboarding (permissions)
    router.push('/onboarding');
  } catch (e: any) {
    error.value = e.message || 'Something went wrong';
  } finally {
    isLoading.value = false;
  }
};
</script>