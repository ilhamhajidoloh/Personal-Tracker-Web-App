<template>
  <article class="row" :class="{ completing, done }">
    <span class="cbar" :style="{ background: color }"></span>

    <button
      type="button"
      class="chk"
      :aria-label="done ? 'ทำต่อ' : 'ทำเสร็จแล้ว'"
      :aria-pressed="done || completing"
      @click="emit('toggle')"
    >
      <svg class="ck" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
    </button>

    <div class="mid">
      <h3 class="t">{{ title }}</h3>
      <div class="s">
        <span class="dot" :style="{ background: color }"></span>
        <span class="truncate">{{ subject }}</span>
        <span v-if="urgent" class="tag">ด่วน</span>
      </div>
    </div>

    <div class="when" :class="tone">
      <b class="num">{{ relative }}</b>
      <span v-if="secondary" class="num">{{ secondary }}</span>
    </div>

    <button
      type="button"
      class="more"
      data-task-more
      aria-label="เมนูงาน"
      @click.stop="emit('menu', $event)"
    >
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" />
      </svg>
    </button>
  </article>
</template>

<script setup lang="ts">
withDefaults(defineProps<{
  title: string
  subject: string
  color: string
  urgent?: boolean
  relative: string
  secondary?: string
  tone?: 'late' | 'soon' | 'plain' | 'muted'
  /** Just ticked off: plays the check/strike animation before the row leaves its group. */
  completing?: boolean
  /** Already completed (shown in the "เสร็จแล้ว" fold). */
  done?: boolean
}>(), {
  urgent: false,
  secondary: '',
  tone: 'plain',
  completing: false,
  done: false,
})

const emit = defineEmits<{
  (e: 'toggle'): void
  (e: 'menu', event: MouseEvent): void
}>()
</script>

<style scoped>
.row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 10px 13px 0;
  max-height: 140px;
  overflow: hidden;
  transition: background 0.2s, padding 0.38s cubic-bezier(0.4, 0, 0.2, 1);
}
.row + .row { border-top: 1px solid var(--border-subtle); }
.row:hover { background: var(--bg-elevated); }

.cbar {
  width: 4px;
  align-self: stretch;
  border-radius: 0 4px 4px 0;
  flex-shrink: 0;
  transition: background 0.3s;
}

/* check button: 24px visual, larger invisible tap area */
.chk {
  position: relative;
  width: 24px;
  height: 24px;
  margin-left: 2px;
  border-radius: 50%;
  border: 2px solid var(--border-strong);
  background: transparent;
  color: transparent;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  cursor: pointer;
  transition: background 0.2s, border-color 0.2s, transform 0.12s;
}
.chk::before { content: ''; position: absolute; inset: -10px; }
.chk:hover {
  border-color: var(--ink-emerald);
  background: color-mix(in srgb, var(--ink-emerald) 14%, transparent);
}
.chk:active { transform: scale(0.88); }
.chk:focus-visible { outline: 2px solid var(--brand); outline-offset: 3px; }

.ck {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 3;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 24;
  stroke-dashoffset: 24;
  transition: stroke-dashoffset 0.3s 0.08s;
}

.mid { flex: 1; min-width: 0; }
.t {
  width: fit-content;
  max-width: 100%;
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  line-height: 1.35;
  color: var(--text-primary);
  overflow-wrap: anywhere;
  /* the strike-through line is drawn in with background-size */
  background: linear-gradient(currentColor, currentColor) 0 58% / 0 1.5px no-repeat;
  transition: background-size 0.35s 0.12s, color 0.3s;
}
.s {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 2px;
  font-size: 12px;
  color: var(--text-muted);
  min-width: 0;
}
.dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
.tag {
  flex-shrink: 0;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.03em;
  padding: 2px 7px;
  border-radius: 6px;
  background: rgba(208, 39, 72, 0.12);
  color: var(--ink-rose);
}

.when { flex-shrink: 0; text-align: right; transition: opacity 0.3s; }
.when b { display: block; font-size: 15px; font-weight: 800; color: var(--text-primary); }
.when span { font-size: 11px; color: var(--text-muted); }
.when.late b { color: var(--ink-rose); }
.when.soon b { color: var(--ink-orange); }
.when.muted b { font-size: 13px; font-weight: 600; color: var(--text-muted); }

.more {
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--text-muted);
  display: grid;
  place-items: center;
  flex-shrink: 0;
  cursor: pointer;
  transition: background 0.15s, transform 0.12s;
}
.more svg { width: 18px; height: 18px; }
.more:hover { background: var(--bg-elevated-2); }
.more:active { transform: scale(0.9); }
.more:focus-visible { outline: 2px solid var(--brand); }

/* just completed (animation) and already completed (fold) share the "ticked" look */
.row.completing { background: color-mix(in srgb, var(--ink-emerald) 10%, var(--bg-card)); }
.row.completing .cbar { background: var(--ink-emerald) !important; }
.row.completing .when { opacity: 0.4; }
.row.completing .chk,
.row.done .chk {
  background: var(--ink-emerald);
  border-color: var(--ink-emerald);
  color: #fff;
}
.row.completing .chk { animation: tick-pop 0.4s; }
.row.completing .ck,
.row.done .ck { stroke-dashoffset: 0; }
.row.completing .t,
.row.done .t {
  color: var(--text-muted);
  font-weight: 500;
  background-size: 100% 1.5px;
}
.row.done .when { opacity: 0.55; }

@keyframes tick-pop {
  0% { transform: scale(1); }
  40% { transform: scale(1.28); }
  100% { transform: scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .row, .cbar, .chk, .ck, .t, .when, .more { transition-duration: 0.01ms !important; }
  .row.completing .chk { animation: none; }
}
</style>
