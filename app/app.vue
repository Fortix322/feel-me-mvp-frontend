<template>
  <div class="min-h-screen bg-gray-50 flex flex-col font-sans">
    <VitePwaManifest />
    <NuxtPage />
  </div>
</template>

<style>
body {
  margin: 0;
  overscroll-behavior: none; /* Prevent pull-to-refresh on mobile */
  user-select: none; /* Prevent text selection */
  -webkit-touch-callout: none;
}
</style>