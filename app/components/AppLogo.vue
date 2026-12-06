<template>
  <span
    class="app-logo"
    :style="{ width: px, height: px }"
    role="img"
    aria-label="MyLife"
  >
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <!-- M drawn as a zig-zag trend line; the amber dot is the "today / done" marker -->
      <path
        d="M14 46V20L32 38L50 20V40"
        fill="none"
        stroke="#fff"
        stroke-width="7.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <circle cx="50" cy="45.6" r="5" fill="#FFB703" />
    </svg>
  </span>
</template>

<script setup lang="ts">
/**
 * MyLife mark. Source of truth for the artwork is public/logo.svg (same shapes);
 * the tile gradient is CSS here so it never depends on SVG <defs> ids, which
 * break when an instance is rendered inside a hidden container.
 */
const props = withDefaults(defineProps<{ size?: number | string }>(), { size: 40 })

const px = computed(() => (typeof props.size === 'number' ? `${props.size}px` : props.size))
</script>

<style scoped>
.app-logo {
  display: inline-flex;
  flex-shrink: 0;
  border-radius: 23.5%; /* 15 / 64, matches public/logo.svg */
  background: linear-gradient(135deg, #3c7bbc 0%, #1d4f88 100%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22);
  overflow: hidden;
}
.app-logo svg {
  width: 100%;
  height: 100%;
  display: block;
}
</style>
