<template>
  <AppTabsLayout>
    <main class="note-shell">
      <div v-if="errorMessage" class="note-alert" role="alert">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v4M12 16h.01" />
        </svg>
        <span>{{ errorMessage }}</span>
      </div>

      <div class="note-workspace">
        <!-- ===================== List pane ===================== -->
        <section class="note-list" aria-label="รายการ Note">
          <header class="note-list-head">
            <div class="note-list-titles">
              <h1>Note</h1>
              <p class="note-list-sub">
                <span>{{ pendingCount }} รอเตือน</span>
                <template v-if="nextUpcomingNote">
                  <span class="note-dot" aria-hidden="true" />
                  <span class="note-list-next">ถัดไป {{ itemTime(nextUpcomingNote) }} · {{ nextUpcomingText }}</span>
                </template>
              </p>
            </div>
            <button type="button" class="note-add" aria-label="เพิ่ม Note" title="เพิ่ม Note" @click="startNew">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
          </header>

          <div class="note-list-tools">
            <label class="note-search">
              <svg class="note-search-icon" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input v-model.trim="searchQuery" type="search" placeholder="ค้นหา…" aria-label="ค้นหา Note" />
            </label>
            <div class="note-filters" role="tablist" aria-label="ตัวกรอง Note">
              <button
                v-for="option in filterOptions"
                :key="option.value"
                type="button"
                role="tab"
                :aria-selected="selectedFilter === option.value"
                :class="{ active: selectedFilter === option.value }"
                @click="selectedFilter = option.value"
              >
                {{ option.label }}
                <em>{{ option.count }}</em>
              </button>
            </div>
          </div>

          <div class="note-list-scroll">
            <template v-if="isLoading">
              <div v-for="index in 6" :key="index" class="note-skeleton" />
            </template>

            <template v-else>
              <div v-if="selectedId === 'new'" class="note-item note-item--draft is-selected">
                <span class="note-item-title">โน้ตใหม่</span>
                <span class="note-item-snippet">พิมพ์หัวข้อเพื่อเริ่มบันทึก</span>
              </div>

              <button
                v-for="note in filteredNotes"
                :key="note.id"
                type="button"
                class="note-item"
                :class="[`tone-${noteTone(note)}`, { 'is-selected': selectedId === note.id }]"
                :aria-current="selectedId === note.id ? 'true' : undefined"
                @click="selectNote(note)"
              >
                <span class="note-item-title">{{ note.title }}</span>
                <span class="note-item-time">{{ itemTime(note) }}</span>
                <span class="note-item-snippet">{{ itemSnippet(note) }}</span>
              </button>

              <div v-if="!filteredNotes.length && selectedId !== 'new'" class="note-list-empty">
                <strong>{{ searchQuery ? 'ไม่พบ Note ที่ค้นหา' : 'ยังไม่มี Note ในหมวดนี้' }}</strong>
                <span>{{ searchQuery ? 'ลองเปลี่ยนคำค้นหาหรือตัวกรอง' : 'จดเรื่องสำคัญและตั้งเวลาเตือนได้เลย' }}</span>
                <button v-if="!searchQuery" type="button" class="note-empty-cta" @click="startNew">สร้าง Note แรก</button>
              </div>
            </template>
          </div>
        </section>

        <!-- ===================== Editor pane ===================== -->
        <section class="note-editor" :class="{ 'is-open': hasSelection }" aria-label="ตัวแก้ไข Note">
          <template v-if="hasSelection">
            <header class="ed-top">
              <button type="button" class="ed-icon ed-back" aria-label="กลับไปรายการ" @click="closeEditor">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </button>
              <span class="ed-status" :class="`is-${saveState}`" role="status" aria-live="polite">{{ saveStatusText }}</span>
              <button type="button" class="ed-icon ed-delete" :aria-label="editingId ? 'ลบ Note' : 'ทิ้งโน้ตนี้'" :title="editingId ? 'ลบ Note' : 'ทิ้งโน้ตนี้'" @click="deleteNote">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14" />
                </svg>
              </button>
            </header>

            <div class="ed-body">
              <input
                ref="titleInput"
                v-model="form.title"
                class="ed-title"
                type="text"
                maxlength="1000"
                placeholder="หัวข้อ"
                aria-label="หัวข้อ"
              />
              <textarea
                v-model="form.content"
                class="ed-content"
                maxlength="4000"
                placeholder="เขียนรายละเอียดเพิ่มเติมได้ที่นี่…"
                aria-label="ข้อความเพิ่มเติม"
              />
              <small class="ed-count">{{ form.content.length }}/4000</small>
            </div>

            <footer class="ed-reminder">
              <div class="ed-reminder-line" :class="formCountdownPreview ? `tone-${formCountdownPreview.tone}` : 'tone-plain'">
                <span class="ed-reminder-text">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                    <path d="M10 21h4" />
                  </svg>
                  <template v-if="form.reminderEnabled && formReminderLabel">
                    เตือน {{ formReminderLabel }} · ล่วงหน้า {{ reminderAdvanceLabel(form.reminderMinutes) }}
                  </template>
                  <template v-else>ยังไม่ตั้งเวลาเตือน</template>
                </span>
                <strong v-if="formCountdownPreview" class="ed-reminder-count">{{ formCountdownPreview.value }}</strong>
              </div>

              <div class="ed-chips">
                <button v-for="option in quickOptions" :key="option.key" type="button" @click="applyQuick(option.date)">{{ option.label }}</button>
                <button type="button" :class="{ active: showCustomTime }" @click="openCustomTime">เลือกเอง…</button>
                <button v-if="form.reminderEnabled" type="button" class="ed-chip-clear" @click="clearReminder">ลบการเตือน</button>
              </div>

              <div v-if="showCustomTime && form.reminderEnabled" class="ed-custom">
                <label>
                  <span>วันและเวลา</span>
                  <input v-model="form.remindAt" type="datetime-local" :min="minimumReminderTime" />
                </label>
                <label>
                  <span>แจ้งเตือนล่วงหน้า</span>
                  <select v-model.number="form.reminderMinutes">
                    <option v-for="option in reminderOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
                  </select>
                </label>
              </div>
            </footer>
          </template>

          <div v-else class="ed-placeholder">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <path d="M14 2v6h6M8 13h8M8 17h5" />
            </svg>
            <strong>เลือก Note จากรายการ</strong>
            <span>หรือสร้างโน้ตใหม่ แล้วระบบจะบันทึกให้อัตโนมัติ</span>
            <button type="button" class="note-empty-cta" @click="startNew">เพิ่ม Note</button>
          </div>
        </section>
      </div>
    </main>
  </AppTabsLayout>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'

type NoteRow = {
  id: string
  userId: string
  title: string
  content: string | null
  remindAt: string | null
  reminderMinutes: number
  reminderSentAt: string | null
  createdAt: string
  updatedAt: string
}

type NoteFilter = 'all' | 'upcoming' | 'plain' | 'sent'
type CountdownTone = 'normal' | 'soon' | 'imminent' | 'overdue' | 'sent'
type SaveState = 'idle' | 'pending' | 'saving' | 'saved' | 'error' | 'blocked'

definePageMeta({ middleware: 'auth' })
useHead({ title: 'Note & การแจ้งเตือน' })

const { apiFetch, userId } = useBackendApi()
const { toastSuccess, toastError, confirmDelete } = useAlert()

const notes = ref<NoteRow[]>([])
const isLoading = ref(true)
const errorMessage = ref('')
const searchQuery = ref('')
const selectedFilter = ref<NoteFilter>('all')
const nowMs = ref(Date.now())
const isMobile = ref(false)
const showCustomTime = ref(false)
const titleInput = ref<HTMLInputElement | null>(null)

// '' = nothing open, 'new' = unsaved draft, otherwise a note id
const selectedId = ref('')
const saveState = ref<SaveState>('idle')

let countdownTimer: ReturnType<typeof setInterval> | null = null
let mediaQuery: MediaQueryList | null = null

const form = reactive({
  title: '',
  content: '',
  reminderEnabled: false,
  remindAt: '',
  reminderMinutes: 15,
})

const reminderOptions = [
  { value: 5, label: '5 นาทีก่อน' },
  { value: 15, label: '15 นาทีก่อน' },
  { value: 30, label: '30 นาทีก่อน' },
  { value: 60, label: '1 ชั่วโมงก่อน' },
  { value: 120, label: '2 ชั่วโมงก่อน' },
  { value: 1440, label: '1 วันก่อน' },
]

const reminderAdvanceLabel = (minutes: number) =>
  reminderOptions.find(option => option.value === minutes)?.label || `${minutes} นาทีก่อน`

// Oracle TIMESTAMP does not retain DateTime.Kind, so API timestamps can arrive
// without a trailing timezone marker even though the backend stores UTC.
const parseApiDate = (value: string) => {
  const hasTimeZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value)
  return new Date(hasTimeZone ? value : `${value}Z`)
}

const toLocalInput = (value: Date | string) => {
  const date = value instanceof Date ? value : parseApiDate(value)
  if (Number.isNaN(date.getTime())) return ''
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 16)
}

const defaultReminderTime = () => {
  const date = new Date()
  date.setMinutes(date.getMinutes() + 30, 0, 0)
  return toLocalInput(date)
}

const pad2 = (value: number) => String(value).padStart(2, '0')

/* ------------------------------------------------------------------ */
/* Formatting & countdown                                              */
/* ------------------------------------------------------------------ */

const formatClock = (date: Date) => new Intl.DateTimeFormat('th-TH', {
  hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Bangkok',
}).format(date)

const formatDayShort = (date: Date, withWeekday = false) => new Intl.DateTimeFormat('th-TH', {
  ...(withWeekday ? { weekday: 'short' as const } : {}),
  day: 'numeric', month: 'short', timeZone: 'Asia/Bangkok',
}).format(date)

const dayDiff = (target: Date) => {
  const a = new Date(target)
  a.setHours(0, 0, 0, 0)
  const b = new Date(nowMs.value)
  b.setHours(0, 0, 0, 0)
  return Math.round((a.getTime() - b.getTime()) / 86_400_000)
}

const formatRemainingMs = (diffMs: number) => {
  const totalSeconds = Math.max(0, Math.floor(diffMs / 1000))
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  if (days > 0) return `${days} วัน ${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`
  if (hours > 0) return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`
  return `${pad2(minutes)}:${pad2(seconds)}`
}

const formatElapsedMs = (elapsedMs: number) => {
  const totalMinutes = Math.max(1, Math.floor(elapsedMs / 60000))
  if (totalMinutes < 60) return `${totalMinutes} นาที`
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours < 24) return minutes > 0 ? `${hours} ชม. ${minutes} น.` : `${hours} ชม.`
  const days = Math.floor(hours / 24)
  const remainHours = hours % 24
  return remainHours > 0 ? `${days} วัน ${remainHours} ชม.` : `${days} วัน`
}

const humanRemaining = (diffMs: number) => {
  const totalMinutes = Math.max(1, Math.floor(diffMs / 60000))
  if (totalMinutes < 60) return `อีก ${totalMinutes} นาที`
  const hours = Math.floor(totalMinutes / 60)
  if (hours < 24) return `อีก ${hours} ชม. ${totalMinutes % 60} น.`
  return `อีก ${Math.floor(hours / 24)} วัน`
}

const buildCountdown = (targetMs: number, isSent = false): { label: string, value: string, tone: CountdownTone } => {
  if (Number.isNaN(targetMs)) return { label: 'นับถอยหลัง', value: '-', tone: 'normal' }
  const diffMs = targetMs - nowMs.value
  if (diffMs > 0) {
    const tone: CountdownTone = diffMs <= 15 * 60 * 1000 ? 'imminent' : diffMs <= 60 * 60 * 1000 ? 'soon' : 'normal'
    return { label: isSent ? 'ถึงเวลาในอีก' : 'นับถอยหลัง', value: formatRemainingMs(diffMs), tone }
  }
  if (isSent) return { label: 'สถานะเวลา', value: 'ถึงเวลาแล้ว', tone: 'sent' }
  return { label: 'เลยเวลามาแล้ว', value: formatElapsedMs(Math.abs(diffMs)), tone: 'overdue' }
}

const getCountdownInfo = (note: NoteRow) => {
  if (!note.remindAt) return { label: 'นับถอยหลัง', value: '-', tone: 'normal' as CountdownTone }
  return buildCountdown(parseApiDate(note.remindAt).getTime(), Boolean(note.reminderSentAt))
}

const noteTone = (note: NoteRow) => (note.remindAt ? getCountdownInfo(note).tone : 'plain')

/* ------------------------------------------------------------------ */
/* List data                                                           */
/* ------------------------------------------------------------------ */

const minimumReminderTime = computed(() => toLocalInput(new Date(nowMs.value)))
const pendingCount = computed(() => notes.value.filter(note => note.remindAt && !note.reminderSentAt).length)
const plainCount = computed(() => notes.value.filter(note => !note.remindAt).length)
const sentCount = computed(() => notes.value.filter(note => Boolean(note.reminderSentAt)).length)

const filterOptions = computed<Array<{ label: string, value: NoteFilter, count: number }>>(() => [
  { label: 'ทั้งหมด', value: 'all', count: notes.value.length },
  { label: 'รอเตือน', value: 'upcoming', count: pendingCount.value },
  { label: 'ธรรมดา', value: 'plain', count: plainCount.value },
  { label: 'แจ้งแล้ว', value: 'sent', count: sentCount.value },
])

const timeOf = (value: string | null) => (value ? parseApiDate(value).getTime() : 0)

// Pending reminders first (soonest/overdue on top), then plain notes (newest edit first), then sent ones.
const noteRank = (note: NoteRow) => (!note.remindAt ? 1 : note.reminderSentAt ? 2 : 0)

const sortedNotes = computed(() => [...notes.value].sort((a, b) => {
  const rankA = noteRank(a)
  const rankB = noteRank(b)
  if (rankA !== rankB) return rankA - rankB
  if (rankA === 0) return timeOf(a.remindAt) - timeOf(b.remindAt)
  if (rankA === 2) return timeOf(b.remindAt) - timeOf(a.remindAt)
  return timeOf(b.updatedAt) - timeOf(a.updatedAt)
}))

const filteredNotes = computed(() => {
  const term = searchQuery.value.toLocaleLowerCase('th-TH')
  return sortedNotes.value.filter((note) => {
    const matchesSearch = !term
      || note.title.toLocaleLowerCase('th-TH').includes(term)
      || (note.content || '').toLocaleLowerCase('th-TH').includes(term)
    if (!matchesSearch) return false
    if (selectedFilter.value === 'plain') return !note.remindAt
    if (selectedFilter.value === 'sent') return Boolean(note.reminderSentAt)
    if (selectedFilter.value === 'upcoming') return Boolean(note.remindAt && !note.reminderSentAt)
    return true
  })
})

const nextUpcomingNote = computed(() => sortedNotes.value.find(
  note => note.remindAt && !note.reminderSentAt && timeOf(note.remindAt) > nowMs.value,
) || null)

const nextUpcomingText = computed(() => {
  const note = nextUpcomingNote.value
  if (!note?.remindAt) return ''
  return humanRemaining(timeOf(note.remindAt) - nowMs.value)
})

const itemTime = (note: NoteRow) => {
  if (!note.remindAt) return formatDayShort(parseApiDate(note.updatedAt))
  const date = parseApiDate(note.remindAt)
  const diff = dayDiff(date)
  if (diff === 0) return formatClock(date)
  if (diff === -1) return 'เมื่อวาน'
  if (diff === 1) return 'พรุ่งนี้'
  return formatDayShort(date, diff > 0 && diff < 7)
}

const itemSnippet = (note: NoteRow) =>
  (note.content || '').replace(/\s+/g, ' ').trim() || 'ไม่มีข้อความเพิ่มเติม'

/* ------------------------------------------------------------------ */
/* Editor state                                                        */
/* ------------------------------------------------------------------ */

const hasSelection = computed(() => selectedId.value !== '')
const editingId = computed(() => (selectedId.value && selectedId.value !== 'new' ? selectedId.value : ''))

const formReminderLabel = computed(() => {
  if (!form.reminderEnabled || !form.remindAt) return ''
  const date = new Date(form.remindAt)
  if (Number.isNaN(date.getTime())) return ''
  const diff = dayDiff(date)
  const clock = formatClock(date)
  if (diff === 0) return `วันนี้ ${clock}`
  if (diff === 1) return `พรุ่งนี้ ${clock}`
  return `${formatDayShort(date, diff > 0 && diff < 7)} ${clock}`
})

const formCountdownPreview = computed(() => {
  if (!form.reminderEnabled || !form.remindAt) return null
  const targetMs = new Date(form.remindAt).getTime()
  if (Number.isNaN(targetMs)) return null
  return buildCountdown(targetMs, false)
})

const quickOptions = computed(() => {
  const now = new Date(nowMs.value)
  const options: Array<{ key: string, label: string, date: Date }> = [
    { key: 'hour', label: 'อีก 1 ชม.', date: new Date(now.getTime() + 3_600_000) },
  ]
  const evening = new Date(now)
  evening.setHours(18, 0, 0, 0)
  if (evening.getTime() > now.getTime() + 30 * 60_000) options.push({ key: 'evening', label: 'เย็นนี้ 18:00', date: evening })
  const tomorrow = new Date(now)
  tomorrow.setDate(tomorrow.getDate() + 1)
  tomorrow.setHours(9, 0, 0, 0)
  options.push({ key: 'tomorrow', label: 'พรุ่งนี้ 09:00', date: tomorrow })
  return options
})

const saveStatusText = computed(() => {
  switch (saveState.value) {
    case 'pending': return 'กำลังแก้ไข…'
    case 'saving': return 'กำลังบันทึก…'
    case 'saved': return 'บันทึกแล้ว'
    case 'error': return 'บันทึกไม่สำเร็จ · จะลองใหม่เมื่อแก้ไขต่อ'
    case 'blocked': return form.title.trim() ? 'กรุณาเลือกวันและเวลาเตือน' : 'ต้องมีหัวข้อจึงจะบันทึก'
    default: return editingId.value ? 'บันทึกอัตโนมัติ' : 'โน้ตใหม่ · พิมพ์หัวข้อเพื่อเริ่มบันทึก'
  }
})

const formSnapshot = () => JSON.stringify([
  form.title,
  form.content,
  form.reminderEnabled,
  form.reminderEnabled ? form.remindAt : '',
  form.reminderMinutes,
])

let lastSnapshot = ''

const fillForm = (note: NoteRow) => {
  selectedId.value = note.id
  form.title = note.title
  form.content = note.content || ''
  form.reminderEnabled = Boolean(note.remindAt)
  form.remindAt = note.remindAt ? toLocalInput(note.remindAt) : defaultReminderTime()
  form.reminderMinutes = note.reminderMinutes ?? 15
  showCustomTime.value = false
  lastSnapshot = formSnapshot()
  saveState.value = 'idle'
}

/* ------------------------------------------------------------------ */
/* Autosave                                                            */
/* ------------------------------------------------------------------ */

const getErrorMessage = (error: any, fallback: string) =>
  error?.data?.message || error?.data?.title || error?.message || fallback

let saveTimer: ReturnType<typeof setTimeout> | null = null
let inflight: Promise<void> | null = null
let resaveQueued = false

const clearSaveTimer = () => {
  if (saveTimer) {
    clearTimeout(saveTimer)
    saveTimer = null
  }
}

const runSave = async () => {
  if (!hasSelection.value) return
  const snapshot = formSnapshot()
  if (snapshot === lastSnapshot) {
    if (saveState.value === 'pending') saveState.value = 'idle'
    return
  }
  const title = form.title.trim()
  if (!title || (form.reminderEnabled && !form.remindAt)) {
    saveState.value = 'blocked'
    return
  }

  const targetId = selectedId.value
  const body = {
    title,
    content: form.content.trim() || null,
    remindAt: form.reminderEnabled ? new Date(form.remindAt).toISOString() : null,
    reminderMinutes: form.reminderEnabled ? form.reminderMinutes : 15,
  }

  saveState.value = 'saving'
  try {
    let resolvedId = targetId
    if (targetId === 'new') {
      const created = await apiFetch<any>('/api/Note', { method: 'POST', body })
      const createdId = created?.id ?? created?.Id ?? created?.data?.id
      await loadNotes(true)
      resolvedId = createdId
        ? String(createdId)
        : [...notes.value].filter(note => note.title === title).sort((a, b) => timeOf(b.createdAt) - timeOf(a.createdAt))[0]?.id || ''
      if (resolvedId && selectedId.value === 'new') selectedId.value = resolvedId
    } else {
      await apiFetch(`/api/Note/${targetId}`, { method: 'PUT', body })
      await loadNotes(true)
    }
    if (resolvedId && selectedId.value === resolvedId) lastSnapshot = snapshot
    saveState.value = 'saved'
  } catch (error: any) {
    console.error('Save note error:', error)
    saveState.value = 'error'
    toastError(getErrorMessage(error, 'บันทึก Note ไม่สำเร็จ'))
  }
}

const persist = (): Promise<void> => {
  clearSaveTimer()
  if (inflight) {
    resaveQueued = true
    return inflight
  }
  inflight = runSave().finally(() => {
    inflight = null
    if (resaveQueued) {
      resaveQueued = false
      void persist()
    }
  })
  return inflight
}

const flushSave = async () => {
  if (saveTimer) await persist()
  else if (inflight) await inflight
}

watch(formSnapshot, (snapshot) => {
  if (!hasSelection.value || snapshot === lastSnapshot) return
  saveState.value = 'pending'
  clearSaveTimer()
  saveTimer = setTimeout(() => { void persist() }, 700)
})

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

let initialSelectionDone = false

const loadNotes = async (silent = false) => {
  if (!userId.value) { isLoading.value = false; return }
  if (!silent) {
    isLoading.value = true
    errorMessage.value = ''
  }
  try {
    const data = await apiFetch<NoteRow[]>(`/api/Note/${userId.value}`)
    notes.value = Array.isArray(data) ? data : []
    const current = selectedId.value
    if (current && current !== 'new' && !notes.value.some(note => note.id === current)) {
      selectedId.value = ''
    }
    if (!initialSelectionDone) {
      initialSelectionDone = true
      const first = sortedNotes.value[0]
      if (!isMobile.value && first) fillForm(first)
    }
  } catch (error: any) {
    console.error('Load notes error:', error)
    if (!silent) errorMessage.value = getErrorMessage(error, 'โหลด Note ไม่สำเร็จ')
  } finally {
    if (!silent) isLoading.value = false
  }
}

const selectNote = async (note: NoteRow) => {
  if (selectedId.value === note.id) return
  await flushSave()
  fillForm(note)
}

const startNew = async () => {
  await flushSave()
  selectedId.value = 'new'
  form.title = ''
  form.content = ''
  form.reminderEnabled = false
  form.remindAt = defaultReminderTime()
  form.reminderMinutes = 15
  showCustomTime.value = false
  lastSnapshot = formSnapshot()
  saveState.value = 'idle'
  await nextTick()
  titleInput.value?.focus()
}

const closeEditor = async () => {
  await flushSave()
  selectedId.value = ''
}

const applyQuick = (date: Date) => {
  form.reminderEnabled = true
  form.remindAt = toLocalInput(date)
  showCustomTime.value = false
}

const openCustomTime = () => {
  if (!form.reminderEnabled) {
    form.reminderEnabled = true
    if (!form.remindAt) form.remindAt = defaultReminderTime()
    showCustomTime.value = true
    return
  }
  showCustomTime.value = !showCustomTime.value
}

const clearReminder = () => {
  form.reminderEnabled = false
  showCustomTime.value = false
}

const deleteNote = async () => {
  clearSaveTimer()
  const id = editingId.value
  if (!id) {
    selectedId.value = ''
    saveState.value = 'idle'
    return
  }
  const confirmed = await confirmDelete('ลบ Note นี้?', 'Note และเวลาแจ้งเตือนจะถูกลบถาวร')
  if (!confirmed) return

  try {
    if (inflight) await inflight
    await apiFetch(`/api/Note/${id}`, { method: 'DELETE' })
    toastSuccess('ลบ Note แล้ว')
    const index = filteredNotes.value.findIndex(note => note.id === id)
    notes.value = notes.value.filter(note => note.id !== id)
    selectedId.value = ''
    const next = filteredNotes.value[Math.min(index, filteredNotes.value.length - 1)]
    if (!isMobile.value && next) fillForm(next)
    await loadNotes(true)
  } catch (error: any) {
    console.error('Delete note error:', error)
    toastError(getErrorMessage(error, 'ลบ Note ไม่สำเร็จ'))
  }
}

/* ------------------------------------------------------------------ */
/* Lifecycle                                                           */
/* ------------------------------------------------------------------ */

const handleMediaChange = (event: MediaQueryListEvent | MediaQueryList) => {
  isMobile.value = event.matches
}

const handleVisibility = () => {
  if (document.visibilityState === 'visible' && !inflight) void loadNotes(true)
}

// On a phone the editor is a full-screen sheet, so keep the page behind it from scrolling.
watch([isMobile, hasSelection], ([mobile, open]) => {
  if (!import.meta.client) return
  document.documentElement.style.overflow = mobile && open ? 'hidden' : ''
})

onMounted(() => {
  mediaQuery = window.matchMedia('(max-width: 767px)')
  handleMediaChange(mediaQuery)
  mediaQuery.addEventListener('change', handleMediaChange)
  document.addEventListener('visibilitychange', handleVisibility)

  loadNotes()
  countdownTimer = setInterval(() => {
    nowMs.value = Date.now()
  }, 1000)
})

onUnmounted(() => {
  if (countdownTimer) clearInterval(countdownTimer)
  mediaQuery?.removeEventListener('change', handleMediaChange)
  document.removeEventListener('visibilitychange', handleVisibility)
  document.documentElement.style.overflow = ''
  if (saveTimer) void persist()
  clearSaveTimer()
})
</script>

<style scoped>
/* =====================================================================
   NOTE PAGE — split inbox (list + live editor)
   desktop  >= 1024  list 360 | editor
   tablet   768-1023 list 300 | editor
   mobile   < 768    list, editor opens as a full-screen sheet
   ===================================================================== */
.note-shell {
  width: min(1180px, 100%);
  margin: 0 auto;
  padding: 20px 24px 24px;
  color: var(--text-primary);
  box-sizing: border-box;
}

.note-shell *,
.note-shell *::before,
.note-shell *::after {
  box-sizing: border-box;
}

.note-shell svg {
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/* semantic tone -> one custom property used by time / reminder text */
.tone-plain { --tone: var(--text-muted); }
.tone-sent { --tone: var(--ink-emerald); }
.tone-normal { --tone: var(--brand-ink); }
.tone-soon { --tone: var(--ink-amber); }
.tone-imminent,
.tone-overdue { --tone: var(--ink-rose); }

.note-alert {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
  padding: 12px 16px;
  border: 1px solid color-mix(in srgb, var(--ink-rose) 32%, transparent);
  border-radius: 14px;
  background: color-mix(in srgb, var(--ink-rose) 10%, transparent);
  color: var(--ink-rose);
  font-size: 13px;
  font-weight: 600;
}

.note-alert svg {
  width: 17px;
  height: 17px;
  flex-shrink: 0;
}

/* --- Workspace grid (desktop default) --- */
.note-workspace {
  display: grid;
  grid-template-columns: 360px minmax(0, 1fr);
  gap: 16px;
  height: calc(100dvh - 148px);
  min-height: 520px;
}

.note-list,
.note-editor {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--border-subtle);
  border-radius: 18px;
  background: var(--bg-card);
  box-shadow: var(--shadow-sm);
}

/* --- List: header --- */
.note-list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 16px 10px;
}

.note-list-titles {
  min-width: 0;
}

.note-list-titles h1 {
  margin: 0;
  font-size: 22px;
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.2;
}

.note-list-sub {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  margin: 2px 0 0;
  color: var(--text-secondary);
  font-size: 12px;
  white-space: nowrap;
}

.note-list-next {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.note-dot {
  width: 3px;
  height: 3px;
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--border-strong);
}

.note-add {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  border: 0;
  border-radius: 12px;
  background: var(--brand);
  color: var(--brand-on);
  box-shadow: var(--brand-glow);
  cursor: pointer;
  transition: background-color 0.16s ease, transform 0.16s ease;
}

.note-add:hover { background: var(--brand-strong); }
.note-add:active { transform: scale(0.96); }

.note-add svg {
  width: 18px;
  height: 18px;
  stroke-width: 2.4;
}

/* --- List: search + filters --- */
.note-list-tools {
  display: grid;
  gap: 10px;
  padding: 0 16px 12px;
}

.note-search {
  position: relative;
  display: block;
}

.note-search-icon {
  position: absolute;
  left: 13px;
  top: 50%;
  width: 16px;
  height: 16px;
  color: var(--text-muted);
  transform: translateY(-50%);
  pointer-events: none;
}

.note-search input {
  width: 100%;
  height: 42px;
  padding: 0 14px 0 38px;
  border: 1px solid var(--border-default);
  border-radius: 12px;
  outline: none;
  background: var(--bg-elevated);
  color: var(--text-primary);
  font: inherit;
  font-size: 13px;
  transition: border-color 0.16s ease, box-shadow 0.16s ease, background-color 0.16s ease;
}

.note-search input::placeholder { color: var(--text-muted); }

.note-search input:focus {
  border-color: var(--brand);
  background: var(--bg-card);
  box-shadow: 0 0 0 3px var(--brand-ring);
}

.note-filters {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
}

.note-filters::-webkit-scrollbar { display: none; }

.note-filters button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  min-height: 34px;
  padding: 0 12px;
  border: 1px solid var(--border-default);
  border-radius: 999px;
  background: transparent;
  color: var(--text-secondary);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.16s ease, color 0.16s ease, border-color 0.16s ease;
}

.note-filters button:hover { background: var(--bg-hover); }

.note-filters button.active {
  border-color: var(--brand);
  background: var(--brand);
  color: var(--brand-on);
}

.note-filters em {
  font-family: var(--font-mono);
  font-size: 11px;
  font-style: normal;
  font-variant-numeric: tabular-nums;
  opacity: 0.85;
}

/* --- List: rows --- */
.note-list-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  border-top: 1px solid var(--border-subtle);
}

.note-item {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 2px 12px;
  align-items: baseline;
  width: 100%;
  min-height: 64px;
  padding: 12px 16px;
  border: 0;
  border-bottom: 1px solid var(--border-subtle);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.14s ease;
}

.note-item:hover { background: var(--bg-hover); }

.note-item.is-selected {
  background: var(--brand-soft);
  box-shadow: inset 3px 0 0 var(--brand);
}

.note-item-title {
  min-width: 0;
  overflow: hidden;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.note-item-time {
  color: var(--tone, var(--text-muted));
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.note-item-snippet {
  grid-column: 1 / -1;
  min-width: 0;
  overflow: hidden;
  color: var(--text-secondary);
  font-size: 12px;
  line-height: 1.5;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.note-item--draft {
  cursor: default;
}

.note-skeleton {
  height: 64px;
  margin: 0;
  border-bottom: 1px solid var(--border-subtle);
  background: var(--bg-elevated);
  animation: note-pulse 1.1s ease-in-out infinite alternate;
}

@keyframes note-pulse {
  to { opacity: 0.5; }
}

.note-list-empty {
  display: grid;
  justify-items: center;
  gap: 6px;
  padding: 40px 20px;
  color: var(--text-secondary);
  font-size: 13px;
  text-align: center;
}

.note-list-empty strong {
  color: var(--text-primary);
  font-size: 15px;
}

.note-empty-cta {
  min-height: 44px;
  margin-top: 8px;
  padding: 0 18px;
  border: 1px solid var(--brand-border);
  border-radius: 12px;
  background: var(--brand-soft);
  color: var(--brand-ink);
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.16s ease;
}

.note-empty-cta:hover { background: var(--brand-soft-hover); }

/* --- Editor --- */
.ed-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 56px;
  padding: 6px 10px 6px 20px;
  border-bottom: 1px solid var(--border-subtle);
}

.ed-status {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: var(--text-muted);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ed-status.is-saved { color: var(--ink-emerald); }
.ed-status.is-error,
.ed-status.is-blocked { color: var(--ink-rose); }

.ed-icon {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  border: 0;
  border-radius: 12px;
  background: transparent;
  color: var(--text-secondary);
  cursor: pointer;
  transition: background-color 0.16s ease, color 0.16s ease;
}

.ed-icon:hover { background: var(--bg-hover); }
.ed-delete:hover { color: var(--ink-rose); }

.ed-icon svg {
  width: 19px;
  height: 19px;
}

.ed-back { display: none; }

.ed-body {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 22px 28px 12px;
}

.ed-title {
  width: 100%;
  padding: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--text-primary);
  font: inherit;
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.3;
}

.ed-content {
  flex: 1;
  width: 100%;
  min-height: 160px;
  padding: 0;
  border: 0;
  outline: none;
  resize: none;
  background: transparent;
  color: var(--text-secondary);
  font: inherit;
  font-size: 15px;
  line-height: 1.8;
}

.ed-title::placeholder,
.ed-content::placeholder { color: var(--text-muted); }

.ed-count {
  align-self: flex-end;
  color: var(--text-muted);
  font-family: var(--font-mono);
  font-size: 11px;
}

/* --- Editor: reminder bar --- */
.ed-reminder {
  display: grid;
  gap: 12px;
  padding: 14px 28px 18px;
  border-top: 1px solid var(--border-subtle);
  background: var(--bg-elevated);
}

.ed-reminder-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 12px;
  color: var(--tone, var(--text-muted));
  font-size: 13px;
  font-weight: 600;
}

.ed-reminder-text {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.ed-reminder-text svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

.ed-reminder-count {
  font-family: var(--font-mono);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}

.ed-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.ed-chips button {
  min-height: 44px;
  padding: 0 14px;
  border: 1px solid var(--border-default);
  border-radius: 12px;
  background: var(--bg-card);
  color: var(--text-primary);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.16s ease, background-color 0.16s ease, color 0.16s ease;
}

.ed-chips button:hover { border-color: var(--brand-border); background: var(--bg-card-hover); }

.ed-chips button.active {
  border-color: var(--brand);
  color: var(--brand-ink);
}

.ed-chips .ed-chip-clear {
  border-color: transparent;
  background: transparent;
  color: var(--text-secondary);
}

.ed-custom {
  display: grid;
  grid-template-columns: 1.35fr 1fr;
  gap: 10px;
}

.ed-custom label {
  display: grid;
  gap: 6px;
  min-width: 0;
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 700;
}

.ed-custom input,
.ed-custom select {
  width: 100%;
  min-height: 44px;
  padding: 0 12px;
  border: 1px solid var(--border-default);
  border-radius: 12px;
  outline: none;
  background: var(--bg-card);
  color: var(--text-primary);
  font: inherit;
  font-size: 14px;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}

.ed-custom input:focus,
.ed-custom select:focus {
  border-color: var(--brand);
  box-shadow: 0 0 0 3px var(--brand-ring);
}

/* --- Editor: placeholder (desktop/tablet, nothing selected) --- */
.ed-placeholder {
  flex: 1;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 6px;
  padding: 32px;
  color: var(--text-secondary);
  font-size: 13px;
  text-align: center;
}

.ed-placeholder svg {
  width: 44px;
  height: 44px;
  margin-bottom: 8px;
  color: var(--text-muted);
  stroke-width: 1.6;
}

.ed-placeholder strong {
  color: var(--text-primary);
  font-size: 16px;
}

/* =====================================================================
   TABLET 768 – 1023
   ===================================================================== */
@media (max-width: 1023px) {
  .note-shell {
    padding: 16px 20px 20px;
  }

  .note-workspace {
    grid-template-columns: 300px minmax(0, 1fr);
    height: calc(100dvh - 192px);
  }

  .ed-body {
    padding: 18px 22px 10px;
  }

  .ed-title {
    font-size: 22px;
  }

  .ed-reminder {
    padding: 12px 22px 16px;
  }

  .ed-custom {
    grid-template-columns: 1fr;
  }
}

/* =====================================================================
   MOBILE < 768 — list is the page, editor is a full-screen sheet
   ===================================================================== */
@media (max-width: 767px) {
  .note-shell {
    padding: 12px 14px 8px;
  }

  .note-workspace {
    display: block;
    height: auto;
    min-height: 0;
  }

  .note-list {
    overflow: visible;
  }

  .note-list-scroll {
    overflow: visible;
  }

  .note-item {
    min-height: 68px;
    padding: 13px 16px;
  }

  .note-item-snippet {
    font-size: 13px;
  }

  .note-search input {
    height: 44px;
    font-size: 16px;
  }

  .note-editor:not(.is-open) {
    display: none;
  }

  .note-editor.is-open {
    position: fixed;
    inset: 0;
    z-index: 60;
    border: 0;
    border-radius: 0;
    box-shadow: none;
    padding-bottom: env(safe-area-inset-bottom, 0px);
    animation: note-sheet-in 0.22s cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  .ed-top {
    min-height: 60px;
    padding: calc(env(safe-area-inset-top, 0px) + 6px) 8px 6px 6px;
  }

  .ed-back {
    display: grid;
  }

  .ed-status {
    text-align: center;
  }

  .ed-body {
    padding: 16px 18px 8px;
  }

  .ed-title {
    font-size: 22px;
  }

  .ed-content {
    font-size: 16px;
    min-height: 120px;
  }

  .ed-reminder {
    padding: 12px 16px 14px;
  }

  .ed-chips {
    flex-wrap: nowrap;
    margin: 0 -16px;
    padding: 0 16px;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .ed-chips::-webkit-scrollbar { display: none; }

  .ed-chips button {
    flex-shrink: 0;
  }

  .ed-custom {
    grid-template-columns: 1fr;
  }

  .ed-custom input,
  .ed-custom select {
    font-size: 16px;
  }
}

@keyframes note-sheet-in {
  from { opacity: 0; transform: translateX(24px); }
}

@media (prefers-reduced-motion: reduce) {
  .note-editor.is-open { animation: none; }
}
</style>
