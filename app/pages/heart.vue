<template>
  <div class="flex h-screen w-full flex-col items-center justify-center bg-pink-50 overflow-hidden relative select-none">
    
    <!-- Audio element for incoming WebRTC stream -->
    <audio ref="remoteAudio" autoplay class="hidden"></audio>

    <div class="text-center absolute top-16 left-0 right-0 px-4">
      <p class="text-gray-500 text-sm font-medium tracking-widest uppercase mb-2">
        <span v-if="isCalling" class="text-green-500 animate-pulse">Live Audio Connected</span>
        <span v-else-if="partnerHolding" class="text-pink-500">Partner is feeling you</span>
        <span v-else>Press and hold to connect</span>
      </p>
    </div>

    <!-- The Split Heart Container -->
    <div class="relative w-64 h-64 filter drop-shadow-[0_0_20px_rgba(236,72,153,0.3)]">
      
      <svg viewBox="0 0 24 24" class="w-full h-full overflow-visible">
        <!-- Left Half (User) -->
        <path 
          d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09V21.35z"
          fill="currentColor"
          class="cursor-pointer touch-none"
          :class="isHolding ? 'text-pink-500' : 'text-pink-200 hover:text-pink-300'"
          style="transition: all 0.15s ease-out; transform-origin: 12px 12px;"
          :style="isHolding ? 'transform: scale(1.05) translateX(-0.5px);' : 'transform: scale(1);'"
          @mousedown="startPulse"
          @mouseup="stopPulse"
          @mouseleave="stopPulse"
          @touchstart.prevent="startPulse"
          @touchend.prevent="stopPulse"
          @touchcancel.prevent="stopPulse"
        />

        <!-- Right Half (Partner) -->
        <path 
          d="M12 21.35V5.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
          fill="currentColor"
          class="pointer-events-none"
          :class="partnerHolding ? 'text-pink-500' : 'text-pink-200'"
          style="transition: all 0.15s ease-out; transform-origin: 12px 12px;"
          :style="partnerHolding ? 'transform: scale(1.05) translateX(0.5px);' : 'transform: scale(1);'"
        />
      </svg>
      
      <!-- Glow effect when both hold -->
      <div v-if="isCalling" class="absolute inset-0 rounded-full border-4 border-pink-500 animate-ping opacity-30 pointer-events-none" style="width: 120%; height: 120%; left: -10%; top: -10%;"></div>
    </div>

    <!-- Status indicator -->
    <div class="absolute bottom-16 flex space-x-4">
      <div class="h-4 w-4 rounded-full shadow-md" :class="isHolding ? 'bg-pink-500 shadow-pink-500/50' : 'bg-pink-200'"></div>
      <div class="h-4 w-4 rounded-full shadow-md" :class="partnerHolding ? 'bg-pink-500 shadow-pink-500/50' : 'bg-pink-200'"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useUserStore } from '~/stores/user';
import { useRuntimeConfig } from '#app';
import { usePush } from '~/composables/usePush';

const userStore = useUserStore();
const config = useRuntimeConfig();
const router = useRouter();
const { subscribeToPush } = usePush();

const isHolding = ref(false);
const partnerHolding = ref(false);
const isCalling = ref(false);
const pulseInterval = ref<NodeJS.Timeout | null>(null);

const remoteAudio = ref<HTMLAudioElement | null>(null);
let peerConnection: RTCPeerConnection | null = null;
let localStream: MediaStream | null = null;

const configuration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
};

onMounted(() => {
  // Ensure user is loaded from storage if page was refreshed
  if (!userStore.user) {
    const localUserStr = localStorage.getItem('feel-me-user');
    if (localUserStr) {
      userStore.setUser(JSON.parse(localUserStr));
    } else {
      router.replace('/');
      return;
    }
  }

  if (!userStore.socket) {
    userStore.initSocket(config.public.backendUrl);
  }

  // Subscribe to push notifications if permitted
  if (import.meta.client && 'Notification' in window && Notification.permission === 'granted' && userStore.user?.id) {
    subscribeToPush(userStore.user.id);
  }

  const socket = userStore.socket;

  if (socket) {
    socket.on('partner:pulse', (data: { isHolding: boolean }) => {
      partnerHolding.value = data.isHolding;
    });

    socket.on('partner:release', () => {
      partnerHolding.value = false;
      stopWebRTC();
    });

    socket.on('webrtc:initiate', async (data: { isCaller: boolean }) => {
      await startWebRTC(data.isCaller);
    });

    socket.on('webrtc:signal', async (data: any) => {
      if (!peerConnection) return;
      try {
        if (data.description) {
          await peerConnection.setRemoteDescription(new RTCSessionDescription(data.description));
          if (data.description.type === 'offer') {
            const answer = await peerConnection.createAnswer();
            await peerConnection.setLocalDescription(answer);
            socket.emit('webrtc:signal', { description: peerConnection.localDescription });
          }
        } else if (data.candidate) {
          await peerConnection.addIceCandidate(new RTCIceCandidate(data.candidate));
        }
      } catch (e) {
        console.error('WebRTC Error:', e);
      }
    });
  }
});

onUnmounted(() => {
  stopPulse();
  stopWebRTC();
  const socket = userStore.socket;
  if (socket) {
    socket.off('partner:pulse');
    socket.off('partner:release');
    socket.off('webrtc:initiate');
    socket.off('webrtc:signal');
  }
});

const startPulse = () => {
  if (isHolding.value) return;
  isHolding.value = true;
  
  if (userStore.socket) {
    userStore.socket.emit('button:pulse');
    pulseInterval.value = setInterval(() => {
      userStore.socket?.emit('button:pulse');
    }, 300);
  }
};

const stopPulse = () => {
  if (!isHolding.value) return;
  isHolding.value = false;
  
  if (pulseInterval.value) {
    clearInterval(pulseInterval.value);
    pulseInterval.value = null;
  }
  
  if (userStore.socket) {
    userStore.socket.emit('button:release');
  }

  stopWebRTC();
};

const startWebRTC = async (isCaller: boolean) => {
  if (isCalling.value) return;

  try {
    localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    peerConnection = new RTCPeerConnection(configuration);

    localStream.getTracks().forEach(track => {
      peerConnection!.addTrack(track, localStream!);
    });

    peerConnection.onicecandidate = (event) => {
      if (event.candidate && userStore.socket) {
        userStore.socket.emit('webrtc:signal', { candidate: event.candidate });
      }
    };

    peerConnection.ontrack = (event) => {
      if (remoteAudio.value && remoteAudio.value.srcObject !== event.streams[0]) {
        remoteAudio.value.srcObject = event.streams[0];
      }
    };

    if (isCaller) {
      const offer = await peerConnection.createOffer();
      await peerConnection.setLocalDescription(offer);
      userStore.socket?.emit('webrtc:signal', { description: peerConnection.localDescription });
    }

    isCalling.value = true;
  } catch (e) {
    console.error('Failed to start WebRTC', e);
  }
};

const stopWebRTC = () => {
  if (peerConnection) {
    peerConnection.close();
    peerConnection = null;
  }
  if (localStream) {
    localStream.getTracks().forEach(track => track.stop());
    localStream = null;
  }
  if (remoteAudio.value) {
    remoteAudio.value.srcObject = null;
  }
  isCalling.value = false;
};
</script>