<script setup lang="ts">
import { onMounted } from 'vue'

useHead({
  title: 'MyLife',
  titleTemplate: (titleChunk) => titleChunk ? `${titleChunk} | MyLife` : 'MyLife · เรียน เงิน งาน ในที่เดียว',
  link: [
    { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
    { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico', sizes: '16x16 32x32 48x48' },
    { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
  ],
  meta: [
    { name: 'theme-color', content: '#2563a8' },
  ],
})

const route = useRoute()
const { initializeTheme } = useAppTheme()

onMounted(() => {
  initializeTheme()
})
</script>

<template>
  <div>
    <NuxtPwaManifest />
    <NuxtPage v-slot="{ Component }">
      <Transition name="page" mode="out-in">
        <component :is="Component" :key="route.fullPath" />
      </Transition>
    </NuxtPage>
    <InstallPrompt />
  </div>
</template>
