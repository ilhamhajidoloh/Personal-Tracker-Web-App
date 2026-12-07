<template>
  <div class="tg" :style="{ '--days': days.length, '--hh': `${hourHeight}px` }">
    <div class="tg-head">
      <span class="tg-gutter" aria-hidden="true"></span>
      <div
        v-for="day in days"
        :key="day.value"
        class="tg-dayhead"
        :class="{ today: day.value === todayWeekday }"
      >
        <b>{{ day.label }}</b>
        <small v-if="day.value === todayWeekday">วันนี้</small>
        <i v-else-if="(itemsByDay[day.value] || []).length">{{ (itemsByDay[day.value] || []).length }}</i>
      </div>
    </div>

    <div class="tg-body" :style="{ height: `${totalHours * hourHeight}px` }">
      <div class="tg-gutter" aria-hidden="true">
        <span
          v-for="hour in hours"
          :key="hour"
          class="tg-hour"
          :style="{ top: `${(hour - startHour) * hourHeight}px` }"
        >
          {{ String(hour).padStart(2, '0') }}:00
        </span>
      </div>

      <div
        v-for="day in days"
        :key="day.value"
        class="tg-col"
        :class="{ today: day.value === todayWeekday }"
      >
        <button
          v-for="item in itemsByDay[day.value] || []"
          :key="item.id"
          type="button"
          class="tg-ev"
          :class="[
            day.value === todayWeekday ? statusOf(item) : '',
            { focus: focusId === item.id && day.value === todayWeekday },
          ]"
          :style="{
            '--c': colorOf(item.course_name),
            top: `calc(${item.top}% + 1px)`,
            height: `calc(${item.height}% - 2px)`,
            left: `calc(${item.left}% + 2px)`,
            width: `calc(${item.width}% - 4px)`,
          }"
          :title="`${item.course_name} ${item.start_time.slice(0, 5)}–${item.end_time.slice(0, 5)}`"
          @click="emit('select', item)"
        >
          <time>{{ item.start_time.slice(0, 5) }}–{{ item.end_time.slice(0, 5) }}</time>
          <strong>{{ item.course_name }}</strong>
          <small v-if="item.location && blockPx(item) >= 64">{{ item.location }}</small>
        </button>

        <i
          v-if="day.value === todayWeekday && nowPercent !== null"
          class="tg-now"
          :style="{ top: `${nowPercent}%` }"
          aria-hidden="true"
        ></i>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
export type GridItem = {
  id: string
  course_name: string
  start_time: string
  end_time: string
  location: string | null
  top: number
  height: number
  left: number
  width: number
}
</script>

<script setup lang="ts" generic="T extends GridItem">

const props = defineProps<{
  days: { value: number; label: string }[]
  itemsByDay: Record<number, T[]>
  hours: number[]
  startHour: number
  totalHours: number
  hourHeight: number
  todayWeekday: number
  nowPercent: number | null
  colorOf: (name: string) => string
  statusOf: (item: T) => string
  focusId?: string
}>()

const emit = defineEmits<{ (e: 'select', item: T): void }>()

// Rendered height of a block in px, to decide how much detail fits.
const blockPx = (item: T) => (item.height / 100) * props.totalHours * props.hourHeight
</script>

<style scoped>
.tg {
  --gutter: 48px;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
}
.tg-head,
.tg-body {
  display: grid;
  grid-template-columns: var(--gutter) repeat(var(--days), minmax(0, 1fr));
}
.tg-head { border-bottom: 1px solid var(--border-default); }
.tg-dayhead {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 6px;
  padding: 8px 4px;
  font-size: 13px;
  color: var(--text-secondary);
}
.tg-dayhead b { font-weight: 800; }
.tg-dayhead small { font-size: 10px; font-weight: 800; color: var(--brand-ink); }
.tg-dayhead i { font-style: normal; font-size: 10px; font-weight: 700; color: var(--text-muted); }
.tg-dayhead.today { color: var(--brand-ink); box-shadow: inset 0 -2px 0 var(--brand); }

.tg-body { position: relative; }
.tg-gutter { position: relative; }
.tg-hour {
  position: absolute;
  right: 8px;
  transform: translateY(-50%);
  font-size: 10px;
  font-weight: 600;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
.tg-body .tg-gutter .tg-hour:first-child { transform: translateY(2px); }

.tg-col {
  position: relative;
  height: 100%;
  border-left: 1px solid var(--border-subtle);
  background-image: linear-gradient(var(--border-subtle) 1px, transparent 1px);
  background-size: 100% var(--hh);
  min-width: 0;
}
.tg-col.today { background-color: color-mix(in srgb, var(--brand) 5%, transparent); }

.tg-ev {
  --c: var(--brand);
  position: absolute;
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 5px 8px;
  overflow: hidden;
  text-align: left;
  border: 0;
  border-left: 3px solid var(--c);
  border-radius: 8px;
  background: color-mix(in srgb, var(--c) 16%, var(--bg-card));
  color: var(--text-primary);
  cursor: pointer;
  box-sizing: border-box;
  transition: filter 0.15s, box-shadow 0.15s;
}
.tg-ev:hover { filter: brightness(0.97); box-shadow: 0 2px 8px -2px color-mix(in srgb, var(--c) 45%, transparent); z-index: 2; }
.tg-ev time { font-size: 10px; font-weight: 800; color: color-mix(in srgb, var(--c) 70%, var(--text-primary)); font-variant-numeric: tabular-nums; }
.tg-ev strong { font-size: 12px; line-height: 1.3; overflow-wrap: anywhere; }
.tg-ev small { font-size: 10px; color: var(--text-muted); line-height: 1.3; }
.tg-ev.finished { opacity: 0.5; }
.tg-ev.active { box-shadow: 0 0 0 2px var(--c); background: color-mix(in srgb, var(--c) 24%, var(--bg-card)); }
.tg-ev.focus:not(.active) { animation: tg-pulse 1.4s ease-in-out infinite; }
@keyframes tg-pulse { 50% { box-shadow: 0 0 0 3px color-mix(in srgb, var(--c) 35%, transparent); } }
@media (prefers-reduced-motion: reduce) { .tg-ev.focus:not(.active) { animation: none; } }

/* the "now" line */
.tg-now {
  position: absolute;
  left: 0;
  right: 0;
  height: 0;
  border-top: 2px solid var(--ink-rose);
  z-index: 3;
  pointer-events: none;
}
.tg-now::before {
  content: '';
  position: absolute;
  left: -4px;
  top: -5px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--ink-rose);
}
</style>
