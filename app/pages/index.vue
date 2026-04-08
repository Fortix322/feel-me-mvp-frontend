<template>
  <div class="flex h-screen w-full items-center justify-center bg-pink-50">
    <div class="text-center">
      <div class="animate-pulse mb-4 text-pink-500">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-16 w-16 mx-auto" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
        </svg>
      </div>
      <h1 class="text-2xl font-bold text-gray-800">Feel-Me</h1>
      <p class="text-gray-500 mt-2">Connecting hearts...</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useUserStore } from '~/stores/user';
import { useStorage } from '@vueuse/core';

const router = useRouter();
const userStore = useUserStore();

onMounted(() => {
  const localUserStr = localStorage.getItem('feel-me-user');
  const localUser = localUserStr ? JSON.parse(localUserStr) : null;
  const permissionsGranted = localStorage.getItem('feel-me-permissions') === 'true';
  
  setTimeout(() => {
    if (!localUser) {
      router.replace('/auth');
    } else {
      userStore.setUser(localUser);
      if (!permissionsGranted) {
        router.replace('/onboarding');
      } else if (!localUser.partnerId) {
        router.replace('/pair');
      } else {
        router.replace('/heart');
      }
    }
  }, 1000); // Small delay to show splash
});
</script>

<style scoped></style>