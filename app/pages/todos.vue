<template>
  <AppTabsLayout>
    <div class="mx-auto w-full max-w-[760px] px-4 md:px-6 py-6 md:py-8 pb-28">
      <!-- Header: the date is the title, progress sits right under it -->
      <header class="px-1 pb-2">
        <div class="flex items-center justify-between gap-3">
          <p class="text-xs font-semibold" style="color: var(--text-muted);">สิ่งที่ต้องทำ</p>
          <button type="button" class="nav" :disabled="isLoading" aria-label="รีเฟรช" @click="loadTodos">
            <svg class="w-3.5 h-3.5" :class="{ 'animate-spin': isLoading }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5" /></svg>
          </button>
        </div>

        <h1 class="mt-1.5 text-[26px] md:text-3xl font-extrabold tracking-tight leading-tight" style="color: var(--text-primary);">{{ todayTitle }}</h1>

        <div class="progress mt-3" :class="{ full: allDone }">
          <p class="text-[13px] font-semibold">
            <template v-if="!totalCount">วันนี้ยังไม่มีรายการ</template>
            <template v-else-if="allDone">ครบแล้ว <span class="num">{{ totalCount }}</span> รายการ</template>
            <template v-else>วันนี้เสร็จ <span :key="`d${completedCount}`" class="pop num">{{ completedCount }}</span> จาก <span class="num">{{ totalCount }}</span></template>
          </p>
          <div class="bar"><i :style="{ width: `${completionPercentage * 100}%` }"></i></div>
        </div>
      </header>

      <!-- Error -->
      <div
        v-if="errorMessage"
        class="mt-4 rounded-2xl px-4 py-3 text-sm flex items-center gap-2 font-medium"
        style="background: rgba(182, 133, 42, 0.1); border: 1px solid rgba(182, 133, 42, 0.3); color: var(--ink-amber);"
      >
        <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4m0 4h.01M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" /></svg>
        <span>{{ errorMessage }}</span>
      </div>

      <!-- Tag chips -->
      <div class="chips no-scrollbar" role="tablist" aria-label="หมวดหมู่">
        <button
          v-for="tag in tagOptions"
          :key="tag"
          type="button"
          role="tab"
          :aria-selected="selectedTag === tag"
          class="chip"
          :class="{ on: selectedTag === tag }"
          :style="selectedTag === tag && tag !== 'ทั้งหมด' ? { background: tagColor(tag), borderColor: tagColor(tag) } : undefined"
          @click="selectTag(tag)"
        >
          <span v-if="tag !== 'ทั้งหมด'" class="cdot" :style="{ background: selectedTag === tag ? '#fff' : tagColor(tag) }"></span>
          {{ tag }}
        </button>
      </div>

      <!-- Loading -->
      <div v-if="isLoading" class="rows mt-5">
        <div v-for="i in 3" :key="i" class="skel"><i></i><b></b></div>
      </div>

      <template v-else>
        <TransitionGroup name="grp" tag="div">
          <section v-for="(group, gi) in groups" :key="group.key" class="grp" :style="{ '--i': gi }">
            <div class="grp-h">
              <h2 :style="{ color: group.key === 'overdue' ? 'var(--ink-rose)' : group.key === 'today' ? 'var(--ink-orange)' : 'var(--text-primary)' }">{{ group.title }}</h2>
              <span class="c num">{{ group.items.length }}</span>
              <span class="line"></span>
            </div>
            <TransitionGroup name="row" tag="div" class="rows">
              <TaskRow
                v-for="item in group.items"
                :key="item.id"
                :title="item.title"
                :subject="tagName(item)"
                :color="tagColor(item.tag)"
                :relative="whenLabel(item)"
                :tone="whenTone(item)"
                :completing="completingIds.has(item.id)"
                @toggle="toggleCompletion(item)"
                @menu="openMenu(item, $event)"
              />
            </TransitionGroup>
          </section>
        </TransitionGroup>

        <p v-if="!groups.length" class="empty">
          <template v-if="todos.length">ทำครบทุกอย่างแล้ว</template>
          <template v-else>{{ emptyLabel }}</template>
        </p>

        <!-- Completed fold -->
        <template v-if="completedItems.length">
          <button type="button" class="fold" :aria-expanded="showCompleted" @click="showCompleted = !showCompleted">
            <span>เสร็จแล้ว</span>
            <span class="num inline-flex items-center gap-1">
              {{ completedItems.length }}
              <svg class="w-3.5 h-3.5 chev" :class="{ open: showCompleted }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6" /></svg>
            </span>
          </button>
          <TransitionGroup v-if="showCompleted" name="row" tag="div" class="rows mt-3">
            <TaskRow
              v-for="item in completedItems"
              :key="item.id"
              :title="item.title"
              :subject="tagName(item)"
              :color="tagColor(item.tag)"
              :relative="whenLabel(item)"
              tone="muted"
              done
              @toggle="toggleCompletion(item)"
              @menu="openMenu(item, $event)"
            />
          </TransitionGroup>
        </template>
      </template>
    </div>

    <!-- Floating add button -->
    <button
      type="button"
      class="fixed right-5 bottom-24 md:bottom-8 z-40 h-14 px-5 rounded-full btn-primary shadow-xl inline-flex items-center gap-2 text-sm font-bold tap-scale"
      @click="openCreateModal"
    >
      <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14" /></svg>
      เพิ่มรายการ
    </button>

    <!-- Row menu -->
    <Teleport to="body">
      <Transition name="menu">
        <div
          v-if="menuTodo"
          data-todo-menu
          class="todo-menu"
          role="menu"
          :style="{ top: menuPos.top + 'px', right: menuPos.right + 'px' }"
        >
          <button type="button" role="menuitem" @click="menuEdit">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z" /></svg>
            แก้ไข
          </button>
          <button type="button" role="menuitem" class="danger" @click="menuDelete">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2m-9 0l1 14h8l1-14" /></svg>
            ลบ
          </button>
        </div>
      </Transition>
    </Teleport>

    <!-- Bottom sheet: full create / edit -->
    <Teleport to="body">
      <Transition name="backdrop">
        <div
          v-if="isModalOpen"
          class="fixed inset-0 z-[90] flex items-end sm:items-center justify-center sm:p-4"
          style="background: rgba(3,5,12,0.62); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);"
          @click.self="closeModal"
        >
          <Transition name="modal">
            <div v-if="isModalOpen" class="relative z-10 w-full sm:max-w-lg rounded-t-[32px] sm:rounded-[32px] overflow-hidden shadow-2xl" style="background: var(--bg-card);">
              <div class="px-6 pt-3 pb-4" style="background: var(--brand-soft);">
                <div class="w-10 h-1 rounded-full mx-auto mb-3 sm:hidden" style="background: var(--border-strong);"></div>
                <div class="flex items-center justify-between">
                  <h2 class="text-lg font-extrabold" style="color: var(--text-primary);">{{ editingId ? 'แก้ไขรายการ' : 'รายการใหม่' }}</h2>
                  <button type="button" @click="closeModal" class="w-9 h-9 rounded-full flex items-center justify-center tap-scale" style="background: var(--bg-card); color: var(--text-muted);" aria-label="ปิด">✕</button>
                </div>
              </div>

              <form class="p-6 space-y-4" @submit.prevent="submitTodo">
                <input
                  v-model="form.title"
                  type="text"
                  required
                  maxlength="100"
                  placeholder="ต้องทำอะไร *"
                  class="field text-base font-semibold"
                />

                <div>
                  <p class="flabel">ทำซ้ำ</p>
                  <div class="flex flex-wrap gap-1.5">
                    <button
                      v-for="opt in recurrenceOptions"
                      :key="opt.value"
                      type="button"
                      class="opt"
                      :class="{ on: form.recurrence === opt.value }"
                      @click="form.recurrence = opt.value"
                    >{{ opt.label }}</button>
                  </div>
                </div>

                <div>
                  <p class="flabel">วันที่เริ่ม</p>
                  <input v-model="form.targetDate" type="date" class="field text-sm" />
                  <p v-if="form.recurrence !== 0" class="fhint">{{ recurrenceHint }}</p>
                </div>

                <div>
                  <p class="flabel">หมวดหมู่</p>
                  <div class="flex flex-wrap gap-1.5">
                    <button
                      v-for="tag in formTags"
                      :key="tag"
                      type="button"
                      class="opt inline-flex items-center gap-1.5"
                      :class="{ on: form.tag === tag }"
                      :style="form.tag === tag ? { background: tagColor(tag), borderColor: tagColor(tag) } : undefined"
                      @click="form.tag = tag"
                    >
                      <span class="cdot" :style="{ background: form.tag === tag ? '#fff' : tagColor(tag) }"></span>{{ tag }}
                    </button>
                  </div>
                </div>

                <div class="flex gap-3 pt-2">
                  <button
                    v-if="editingId"
                    type="button"
                    class="w-12 shrink-0 rounded-full flex items-center justify-center tap-scale"
                    style="background: rgba(208,39,72,0.1); color: var(--ink-rose);"
                    aria-label="ลบรายการ"
                    @click="deleteTodo(editingId)"
                  >
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2m-9 0l1 14h8l1-14" /></svg>
                  </button>
                  <button type="button" @click="closeModal" class="flex-1 py-3 rounded-full text-sm font-semibold tap-scale" style="background: var(--bg-elevated); color: var(--text-secondary);">ยกเลิก</button>
                  <button
                    type="submit"
                    :disabled="isSubmitting"
                    class="flex-[2] btn-primary py-3 rounded-full disabled:opacity-50 text-sm font-bold flex items-center justify-center gap-2 tap-scale"
                  >
                    <span v-if="isSubmitting" class="inline-block w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></span>
                    {{ isSubmitting ? 'กำลังบันทึก...' : (editingId ? 'บันทึกแก้ไข' : 'เพิ่มรายการ') }}
                  </button>
                </div>
              </form>
            </div>
          </Transition>
        </div>
      </Transition>
    </Teleport>
  </AppTabsLayout>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'

type BackendTodo = {
  id: string
  userId: string
  title: string
  description: string | null
  targetDate: string
  tag: string
  recurrence: string | number
  status: string
  priority: string
  isCompleted: boolean
  reminderSentAt: string | null
}

definePageMeta({ middleware: 'auth' })
useHead({ title: 'สิ่งที่ต้องทำ' })

const { apiFetch, userId } = useBackendApi()
const { toastSuccess, toastError, confirmDelete } = useAlert()
const { notify: notifyEmail } = useEmailMessaging()

const todos = ref<BackendTodo[]>([])
const isLoading = ref(true)
const isSubmitting = ref(false)
const errorMessage = ref('')
const showCompleted = ref(false)

const selectedTag = ref('ทั้งหมด')

const formTags = ['เรียน', 'งาน', 'ส่วนตัว', 'สุขภาพ']
const tagOptions = ['ทั้งหมด', ...formTags]
const DEFAULT_TAG = 'เรียน'

const recurrenceOptions = [
  { label: 'ไม่ซ้ำ', value: 0 },
  { label: 'ทุกวัน', value: 1 },
  { label: 'ทุกสัปดาห์', value: 2 },
  { label: 'ทุกเดือน', value: 3 },
  { label: 'ทุกปี', value: 4 },
]

/* ---------- Dates (browser-local calendar days) ---------- */

const DAY_MS = 86_400_000

function startOfDay(d: Date) {
  const c = new Date(d)
  c.setHours(0, 0, 0, 0)
  return c
}

/** YYYY-MM-DD in local time (toISOString would shift to UTC and give yesterday before 07:00 in Thailand). */
const toDateInput = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** The API stores targetDate as a civil date ("2026-12-07T00:00:00"); read only the date part. */
const parseCivilDate = (value: string | null | undefined): Date | null => {
  const m = value?.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!m) return null
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
}

const dayDiff = (a: Date, b: Date) => Math.round((startOfDay(a).getTime() - startOfDay(b).getTime()) / DAY_MS)

const fmt = (d: Date, options: Intl.DateTimeFormatOptions) => d.toLocaleDateString('th-TH', options)

const today = ref(startOfDay(new Date()))

/* ---------- Header ---------- */

const todayTitle = computed(() => fmt(today.value, { weekday: 'long', day: 'numeric', month: 'short' }))

/** Progress covers what is on the plate today: today's items, repeating ones, and unfinished overdue ones. */
const progressItems = computed(() =>
  todos.value.filter((t) => {
    const key = groupOf(t)
    return key === 'today' || key === 'repeat' || (key === 'overdue' && !t.isCompleted)
  }),
)
const completedCount = computed(() => progressItems.value.filter(t => t.isCompleted).length)
const totalCount = computed(() => progressItems.value.length)
const completionPercentage = computed(() => totalCount.value ? completedCount.value / totalCount.value : 0)
const allDone = computed(() => totalCount.value > 0 && completedCount.value === totalCount.value)

const emptyLabel = computed(() =>
  selectedTag.value === 'ทั้งหมด'
    ? 'ยังไม่มีรายการ — กด “เพิ่มรายการ” เพื่อเริ่มต้น'
    : `ยังไม่มีรายการในหมวด${selectedTag.value}`,
)

const selectTag = (tag: string) => {
  if (selectedTag.value === tag) return
  selectedTag.value = tag
  loadTodos()
}

/* ---------- Tags ---------- */

const TAG_COLORS: Record<string, string> = {
  'เรียน': 'var(--brand)',
  'งาน': 'var(--ink-amber)',
  'ส่วนตัว': 'color-mix(in srgb, var(--ink-rose) 55%, var(--ink-sky))',
  'สุขภาพ': 'var(--ink-emerald)',
}
const tagColor = (tag?: string | null) => (tag && TAG_COLORS[tag]) || 'var(--border-strong)'
const tagName = (item: BackendTodo) => (item.tag && item.tag !== 'ทั่วไป' ? item.tag : 'ทั่วไป')

/* ---------- Recurrence ---------- */

const parseRecurrence = (value: string | number | null | undefined): number => {
  if (value === null || value === undefined) return 0
  if (typeof value === 'number') return value
  const n = parseInt(String(value))
  if (!isNaN(n)) return n
  switch (String(value).toLowerCase().trim()) {
    case 'daily': return 1
    case 'weekly': return 2
    case 'monthly': return 3
    case 'yearly': return 4
    default: return 0
  }
}

const recurrenceLabel = (value: string | number) =>
  recurrenceOptions.find(o => o.value === parseRecurrence(value) && o.value !== 0)?.label ?? ''

const RECURRENCE_HINTS: Record<number, string> = {
  1: 'ทำทุกวัน นับตั้งแต่วันที่เริ่ม',
  2: 'ทำทุกสัปดาห์ ในวันเดียวกับวันที่เริ่ม',
  3: 'ทำทุกเดือน ในวันที่เดียวกับวันที่เริ่ม',
  4: 'ทำทุกปี ในวันและเดือนเดียวกับวันที่เริ่ม',
}
const recurrenceHint = computed(() => RECURRENCE_HINTS[form.recurrence] ?? '')

/* ---------- Grouping ---------- */

type GroupKey = 'overdue' | 'today' | 'upcoming' | 'repeat'

/** One-off items are placed by their date relative to today; repeating ones get their own group. */
const groupOf = (item: BackendTodo): GroupKey => {
  if (parseRecurrence(item.recurrence) !== 0) return 'repeat'
  const d = parseCivilDate(item.targetDate)
  if (!d) return 'today'
  const diff = dayDiff(d, today.value)
  if (diff < 0) return 'overdue'
  if (diff === 0) return 'today'
  return 'upcoming'
}

const GROUP_TITLES: Record<GroupKey, string> = {
  overdue: 'เลยกำหนด',
  today: 'วันนี้',
  upcoming: 'กำลังจะถึง',
  repeat: 'ทำประจำ',
}

const GROUP_ORDER: GroupKey[] = ['overdue', 'today', 'upcoming', 'repeat']

const sortKey = (item: BackendTodo) => parseCivilDate(item.targetDate)?.getTime() ?? Number.POSITIVE_INFINITY

/** Rows that were just ticked stay in their group while the check animation plays. */
const COMPLETE_ANIM_MS = 800
const completingIds = ref<Set<string>>(new Set())
const completingTimers = new Map<string, ReturnType<typeof setTimeout>>()

const groups = computed(() => {
  const byKey = new Map<GroupKey, BackendTodo[]>()
  for (const t of todos.value) {
    if (t.isCompleted && !completingIds.value.has(t.id)) continue
    const key = groupOf(t)
    const list = byKey.get(key)
    if (list) list.push(t)
    else byKey.set(key, [t])
  }
  return GROUP_ORDER
    .map(key => ({ key, title: GROUP_TITLES[key], items: [...(byKey.get(key) ?? [])].sort((a, b) => sortKey(a) - sortKey(b)) }))
    .filter(g => g.items.length)
})

const completedItems = computed(() =>
  todos.value.filter(t => t.isCompleted && !completingIds.value.has(t.id)),
)

/* ---------- Right-hand label on each row ---------- */

const whenLabel = (item: BackendTodo) => {
  const repeat = recurrenceLabel(item.recurrence)
  if (repeat) return repeat
  const d = parseCivilDate(item.targetDate)
  if (!d) return ''
  const diff = dayDiff(d, today.value)
  if (diff === 0) return 'วันนี้'
  if (diff === 1) return 'พรุ่งนี้'
  if (diff < 0 && !item.isCompleted) return `เลย ${-diff} วัน`
  return fmt(d, d.getFullYear() === today.value.getFullYear() ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: '2-digit' })
}

const whenTone = (item: BackendTodo): 'late' | 'soon' | 'plain' | 'muted' => {
  if (parseRecurrence(item.recurrence) !== 0) return 'muted'
  const key = groupOf(item)
  if (key === 'overdue') return 'late'
  if (key === 'today') return 'soon'
  return 'plain'
}

/* ---------- Data ---------- */

const loadTodos = async () => {
  isLoading.value = true
  errorMessage.value = ''
  today.value = startOfDay(new Date())
  try {
    if (!userId.value) return
    const params = new URLSearchParams()
    if (selectedTag.value !== 'ทั้งหมด') params.append('tag', selectedTag.value)

    const query = params.toString() ? `?${params.toString()}` : ''
    const data = await apiFetch<BackendTodo[]>(`/api/Todo/${userId.value}${query}`)
    todos.value = Array.isArray(data) ? data : []
  } catch (error: any) {
    console.error('Load todos error:', error)
    errorMessage.value = error?.data?.message || error?.message || 'โหลดข้อมูลไม่สำเร็จ'
  } finally {
    isLoading.value = false
  }
}

const stopCompleting = (id: string) => {
  const timer = completingTimers.get(id)
  if (timer) clearTimeout(timer)
  completingTimers.delete(id)
  completingIds.value.delete(id)
}

const toggleCompletion = async (item: BackendTodo) => {
  const next = !item.isCompleted
  item.isCompleted = next

  stopCompleting(item.id)
  if (next) {
    completingIds.value.add(item.id)
    completingTimers.set(item.id, setTimeout(() => stopCompleting(item.id), COMPLETE_ANIM_MS))
  }

  try {
    // repeating items are completed per day, so ticking one counts for today
    const completionDate = parseRecurrence(item.recurrence) !== 0
      ? today.value
      : (parseCivilDate(item.targetDate) ?? today.value)

    await apiFetch(`/api/Todo/${item.id}/completion`, {
      method: 'PUT',
      body: { date: completionDate.toISOString(), isCompleted: next },
    })
  } catch (error: any) {
    item.isCompleted = !next
    stopCompleting(item.id)
    console.error('Toggle completion error:', error)
    toastError('อัปเดตสถานะไม่สำเร็จ')
  }
}

const defaultTargetDate = () => toDateInput(today.value)

const defaultTag = () => (selectedTag.value !== 'ทั้งหมด' ? selectedTag.value : DEFAULT_TAG)

const buildBody = (title: string, targetDate: string, tag: string, recurrence: number) => ({
  userId: userId.value,
  title,
  description: null,
  targetDate: `${targetDate}T00:00:00`,
  tag,
  recurrence,
  status: 'pending',
  priority: 'medium',
  isCompleted: false,
})

/* ---------- Row menu ---------- */

const menuTodo = ref<BackendTodo | null>(null)
const menuPos = reactive({ top: 0, right: 0 })
const MENU_HEIGHT = 104

const closeMenu = () => { menuTodo.value = null }

const openMenu = (item: BackendTodo, event: MouseEvent) => {
  if (menuTodo.value?.id === item.id) { closeMenu(); return }
  const el = event.currentTarget as HTMLElement | null
  if (!el) return
  const rect = el.getBoundingClientRect()
  menuPos.top = rect.bottom + 6 + MENU_HEIGHT > window.innerHeight ? rect.top - 6 - MENU_HEIGHT : rect.bottom + 6
  menuPos.right = Math.max(8, window.innerWidth - rect.right)
  menuTodo.value = item
}

const onDocumentClick = (event: MouseEvent) => {
  const target = event.target as HTMLElement | null
  if (!target?.closest('[data-todo-menu],[data-task-more]')) closeMenu()
}
const onKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') closeMenu()
}

const menuEdit = () => {
  const item = menuTodo.value
  closeMenu()
  if (item) openEditModal(item)
}
const menuDelete = () => {
  const item = menuTodo.value
  closeMenu()
  if (item) void deleteTodo(item.id)
}

/* ---------- Sheet ---------- */

const isModalOpen = ref(false)
const editingId = ref('')
const form = reactive({ title: '', tag: DEFAULT_TAG, targetDate: '', recurrence: 0 })

const openCreateModal = () => {
  editingId.value = ''
  form.title = ''
  form.tag = defaultTag()
  form.targetDate = defaultTargetDate()
  form.recurrence = 0
  isModalOpen.value = true
}

const openEditModal = (item: BackendTodo) => {
  editingId.value = item.id
  form.title = item.title
  form.tag = formTags.includes(item.tag) ? item.tag : DEFAULT_TAG
  form.targetDate = item.targetDate ? item.targetDate.slice(0, 10) : toDateInput(today.value)
  form.recurrence = parseRecurrence(item.recurrence)
  isModalOpen.value = true
}

const closeModal = () => {
  isModalOpen.value = false
  editingId.value = ''
}

const submitTodo = async () => {
  if (isSubmitting.value) return
  const title = form.title.trim()
  if (!title) { toastError('กรุณาระบุรายการที่ต้องทำ'); return }
  isSubmitting.value = true
  const isEditing = Boolean(editingId.value)
  try {
    const body = buildBody(title, form.targetDate || toDateInput(today.value), form.tag, form.recurrence)
    if (isEditing) {
      await apiFetch(`/api/Todo/${editingId.value}`, { method: 'PUT', body })
      toastSuccess('แก้ไขรายการสำเร็จ')
    } else {
      await apiFetch('/api/Todo', { method: 'POST', body })
      toastSuccess('เพิ่มรายการสำเร็จ')
    }
    closeModal()
    await loadTodos()
    void notifyEmail('todo', { title, targetDate: form.targetDate, priority: 'medium', isEditing })
  } catch (error: any) {
    console.error('Save todo error:', error)
    toastError(error?.data?.message || error?.message || 'บันทึกไม่สำเร็จ')
  } finally {
    isSubmitting.value = false
  }
}

const deleteTodo = async (id: string) => {
  if (!id) return
  const confirmed = await confirmDelete('ยืนยันการลบรายการนี้?', 'จะไม่สามารถกู้คืนได้')
  if (!confirmed) return
  try {
    await apiFetch(`/api/Todo/${id}`, { method: 'DELETE' })
    toastSuccess('ลบรายการสำเร็จ')
    closeModal()
    await loadTodos()
  } catch (error: any) {
    console.error('Delete todo error:', error)
    toastError('ลบรายการไม่สำเร็จ')
  }
}

onMounted(() => {
  loadTodos()
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('keydown', onKeydown)
  window.addEventListener('scroll', closeMenu, true)
})

onBeforeUnmount(() => {
  completingTimers.forEach(timer => clearTimeout(timer))
  completingTimers.clear()
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onKeydown)
  window.removeEventListener('scroll', closeMenu, true)
})
</script>

<style scoped>
/* header controls */
.nav {
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  border-radius: 50%;
  border: 1px solid var(--border-subtle);
  background: var(--bg-elevated);
  color: var(--text-secondary);
  cursor: pointer;
  transition: color 0.15s, border-color 0.15s, transform 0.12s;
}
.nav:hover { color: var(--brand); border-color: var(--brand-border); }
.nav:active { transform: scale(0.9); }
.nav:disabled { opacity: 0.5; }

/* progress line under the title */
.progress p { color: var(--text-secondary); }
.progress .bar { height: 4px; margin-top: 8px; border-radius: 99px; background: var(--bg-elevated-2); overflow: hidden; }
.progress .bar i { display: block; height: 100%; border-radius: inherit; background: var(--brand); transition: width 0.5s cubic-bezier(0.2, 0.8, 0.2, 1), background 0.3s; }
.progress.full p { color: var(--ink-emerald); }
.progress.full .bar i { background: var(--ink-emerald); }

/* tag chips */
.chips { display: flex; gap: 6px; margin: 16px 0 12px; overflow-x: auto; }
.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  padding: 7px 14px;
  border-radius: 999px;
  white-space: nowrap;
  background: var(--bg-elevated);
  color: var(--text-muted);
  border: 1px solid var(--border-subtle);
  cursor: pointer;
  transition: background 0.2s, color 0.2s, border-color 0.2s, transform 0.12s;
}
.chip:active { transform: scale(0.94); }
.chip.on { background: var(--brand); color: var(--brand-on, #fff); border-color: var(--brand); }
.cdot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }

/* groups */
.grp {
  margin-top: 22px;
  animation: grp-rise 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) backwards;
  animation-delay: calc(var(--i, 0) * 70ms);
}
.grp-h { display: flex; align-items: center; gap: 8px; padding: 0 4px 8px; }
.grp-h h2 { font-size: 13px; font-weight: 800; letter-spacing: 0.02em; margin: 0; }
.grp-h .c { font-size: 12px; color: var(--text-muted); }
.grp-h .line { flex: 1; height: 1px; background: var(--border-subtle); }

.rows {
  background: var(--bg-card);
  border: 1px solid var(--border-subtle);
  border-radius: 20px;
  overflow: hidden;
}

.row-enter-active { animation: row-in 0.7s cubic-bezier(0.2, 0.8, 0.2, 1); }
/* `.row` is added so this outranks TaskRow's own scoped `.row { transition }` */
.row-leave-active.row {
  overflow: hidden;
  transition: max-height 0.38s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s, padding 0.38s cubic-bezier(0.4, 0, 0.2, 1), border-width 0.38s;
}
.row-leave-from { max-height: 140px; }
.row-leave-to { max-height: 0 !important; opacity: 0; padding-top: 0 !important; padding-bottom: 0 !important; border-top-width: 0 !important; }

.grp-leave-active { overflow: hidden; transition: max-height 0.4s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s, margin-top 0.4s; }
.grp-leave-from { max-height: 600px; }
.grp-leave-to { max-height: 0; opacity: 0; margin-top: 0; }

.empty { padding: 40px 12px; text-align: center; font-size: 13px; color: var(--text-muted); }

/* loading rows */
.skel { display: flex; align-items: center; gap: 12px; padding: 18px 16px; }
.skel + .skel { border-top: 1px solid var(--border-subtle); }
.skel i { width: 22px; height: 22px; border-radius: 50%; background: var(--bg-elevated-2); flex-shrink: 0; }
.skel b { height: 12px; width: 55%; border-radius: 6px; background: var(--bg-elevated-2); }
.skel i, .skel b { animation: skel 1.1s ease-in-out infinite alternate; }

/* completed fold */
.fold {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  margin-top: 22px;
  padding: 12px 16px;
  border-radius: 16px;
  border: 1px dashed var(--border-default);
  background: transparent;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
  cursor: pointer;
  transition: background 0.2s;
}
.fold:hover { background: var(--bg-elevated); }
.chev { transition: transform 0.25s; }
.chev.open { transform: rotate(90deg); }

.pop { display: inline-block; animation: pop 0.45s; }

/* row menu */
.todo-menu {
  position: fixed;
  z-index: 70;
  min-width: 170px;
  padding: 6px;
  background: var(--bg-card);
  border: 1px solid var(--border-default);
  border-radius: 14px;
  box-shadow: 0 18px 38px -12px rgba(0, 0, 0, 0.4);
  transform-origin: top right;
}
.todo-menu button {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 10px 12px;
  border: 0;
  border-radius: 9px;
  background: none;
  font-size: 13px;
  font-weight: 600;
  text-align: left;
  color: var(--text-primary);
  cursor: pointer;
}
.todo-menu button svg { width: 16px; height: 16px; flex-shrink: 0; }
.todo-menu button:hover { background: var(--bg-elevated); }
.todo-menu button.danger { color: var(--ink-rose); }
.todo-menu button.danger:hover { background: rgba(208, 39, 72, 0.1); }

.menu-enter-active, .menu-leave-active { transition: opacity 0.16s, transform 0.16s; }
.menu-enter-from, .menu-leave-to { opacity: 0; transform: scale(0.92) translateY(-6px); }

/* sheet form */
.field {
  width: 100%;
  padding: 12px 16px;
  border-radius: 16px;
  outline: 0;
  background: var(--bg-elevated);
  border: 1px solid var(--border-subtle);
  color: var(--text-primary);
}
.field:focus { border-color: var(--brand); }
.flabel { margin: 0 0 6px; padding: 0 4px; font-size: 11px; font-weight: 600; color: var(--text-muted); }
.fhint { margin: 6px 0 0; padding: 0 4px; font-size: 11px; color: var(--text-muted); }
.opt {
  padding: 7px 13px;
  border-radius: 999px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-elevated);
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s, color 0.2s, border-color 0.2s;
}
.opt.on { background: var(--brand); border-color: var(--brand); color: var(--brand-on, #fff); }

@keyframes grp-rise {
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: none; }
}
@keyframes row-in {
  0% { max-height: 0; opacity: 0; transform: translateY(-12px); background: color-mix(in srgb, var(--brand) 20%, var(--bg-card)); }
  55% { max-height: 140px; opacity: 1; transform: none; }
  100% { background: transparent; }
}
@keyframes pop {
  0% { transform: scale(1); }
  40% { transform: scale(1.3); }
  100% { transform: scale(1); }
}
@keyframes skel { to { opacity: 0.45; } }

@media (prefers-reduced-motion: reduce) {
  .grp, .row-enter-active, .pop, .skel i, .skel b { animation: none !important; }
  .progress .bar i { transition: none; }
}
</style>
