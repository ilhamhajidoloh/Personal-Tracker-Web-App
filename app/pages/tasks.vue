<template>
  <AppTabsLayout>
    <div class="mx-auto w-full max-w-[760px] px-4 md:px-6 py-6 md:py-8 pb-28">
      <!-- Header: one line that answers "what is due" -->
      <header class="px-1 pb-4">
        <p class="text-xs font-semibold" style="color: var(--text-muted);">งานและการบ้าน · {{ todayLabel }}</p>
        <h1 class="text-[26px] md:text-3xl font-extrabold tracking-tight leading-tight mt-1" style="color: var(--text-primary);">
          <template v-if="todayCount">วันนี้มี <span :key="`t${todayCount}`" class="pop num">{{ todayCount }}</span> งาน</template>
          <template v-else>วันนี้ไม่มีงานส่ง</template>
          <br />
          <span v-if="overdueCount" style="color: var(--ink-rose);">เลยกำหนด <span :key="`o${overdueCount}`" class="pop num">{{ overdueCount }}</span></span>
          <span v-else style="color: var(--ink-emerald);">ไม่มีงานเลยกำหนด</span>
        </h1>
        <p class="text-[13px] mt-1.5" style="color: var(--text-secondary);">
          ค้างทั้งหมด <span class="num">{{ pendingTasks.length }}</span> · เสร็จแล้ว <span class="num">{{ completedTasks.length }}</span>
        </p>
      </header>

      <!-- Error -->
      <div
        v-if="errorMessage"
        class="mb-4 rounded-2xl px-4 py-3 text-sm flex items-center gap-2 font-medium"
        style="background: rgba(182, 133, 42, 0.1); border: 1px solid rgba(182, 133, 42, 0.3); color: var(--ink-amber);"
      >
        <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4m0 4h.01M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" /></svg>
        <span>{{ errorMessage }}</span>
      </div>

      <!-- Search + refresh -->
      <div class="flex items-center gap-2">
        <label class="search flex-1">
          <svg class="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          <input v-model="searchQuery" type="text" placeholder="ค้นหางาน หรือ วิชา..." />
        </label>
        <button
          @click="refreshData"
          :disabled="isLoading"
          class="w-11 h-11 rounded-full flex items-center justify-center shrink-0 disabled:opacity-50 tap-scale"
          style="background: var(--bg-elevated); border: 1px solid var(--border-subtle); color: var(--text-secondary);"
          aria-label="รีเฟรช"
        >
          <svg class="w-4 h-4" :class="isLoading ? 'animate-spin' : ''" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5" /></svg>
        </button>
      </div>

      <!-- Filter chips -->
      <div class="chips no-scrollbar" role="tablist" aria-label="ตัวกรองงาน">
        <button
          v-for="filter in filterOptions"
          :key="filter.value"
          type="button"
          role="tab"
          :aria-selected="activeFilter === filter.value"
          class="chip"
          :class="{ on: activeFilter === filter.value }"
          @click="activeFilter = filter.value"
        >
          {{ filter.label }}
        </button>
      </div>

      <!-- Loading -->
      <div v-if="isLoading" class="py-20 text-center">
        <span class="inline-block w-8 h-8 border-[3px] rounded-full animate-spin mb-3" style="border-color: var(--brand); border-top-color: transparent;"></span>
        <p class="text-sm font-medium" style="color: var(--text-muted);">กำลังโหลดข้อมูลงาน...</p>
      </div>

      <!-- First-time empty -->
      <div v-else-if="!tasks.length" class="mt-8 rounded-[28px] py-16 px-6 text-center" style="border: 2px dashed var(--border-default);">
        <svg class="w-10 h-10 mx-auto mb-3" style="color: var(--text-muted);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 012-2h2a2 2 0 012 2M9 5h6M9 13l2 2 4-4" /></svg>
        <h3 class="text-base font-semibold" style="color: var(--text-primary);">ยังไม่มีงาน</h3>
        <p class="text-xs mt-1" style="color: var(--text-muted);">เพิ่มงานหรือการบ้านชิ้นแรกเพื่อเริ่มติดตามกำหนดส่ง</p>
        <button @click="openCreateTaskModal" class="mt-5 btn-primary text-xs py-2.5 px-5 rounded-full tap-scale">+ เพิ่มงานแรก</button>
      </div>

      <!-- Timeline -->
      <template v-else>
        <TransitionGroup name="grp" tag="div">
          <section v-for="(group, gi) in groups" :key="group.key" class="grp" :style="{ '--i': gi }">
            <div class="grp-h">
              <h2 :style="{ color: group.tone === 'late' ? 'var(--ink-rose)' : group.tone === 'today' ? 'var(--ink-orange)' : 'var(--text-primary)' }">{{ group.title }}</h2>
              <span class="c num">{{ group.items.length }}</span>
              <span class="line"></span>
            </div>
            <TransitionGroup name="row" tag="div" class="rows">
              <TaskRow
                v-for="item in group.items"
                :key="item.id"
                :title="item.title"
                :subject="item.subject?.trim() || 'ทั่วไป'"
                :color="subjectColor(item)"
                :urgent="item.isUrgent"
                :relative="relativeLabel(item)"
                :secondary="secondaryLabel(item)"
                :tone="toneOf(item)"
                :completing="completingIds.has(item.id)"
                @toggle="toggleTaskComplete(item)"
                @menu="openMenu(item, $event)"
              />
            </TransitionGroup>
          </section>
        </TransitionGroup>

        <div v-if="!groups.length" class="noresult">
          {{ hasActiveFilter ? 'ไม่พบงานที่ตรงกับตัวกรอง' : 'ไม่มีงานค้างแล้ว' }}
        </div>

        <!-- Completed fold -->
        <template v-if="completedVisible.length">
          <button
            type="button"
            class="fold"
            :aria-expanded="showCompleted"
            @click="showCompleted = !showCompleted"
          >
            <span>เสร็จแล้ว</span>
            <span class="num inline-flex items-center gap-1">
              {{ completedVisible.length }}
              <svg class="w-3.5 h-3.5 chev" :class="{ open: showCompleted }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6" /></svg>
            </span>
          </button>
          <TransitionGroup v-if="showCompleted" name="row" tag="div" class="rows mt-3">
            <TaskRow
              v-for="item in completedVisible"
              :key="item.id"
              :title="item.title"
              :subject="item.subject?.trim() || 'ทั่วไป'"
              :color="subjectColor(item)"
              :relative="completedLabel(item)"
              tone="muted"
              done
              @toggle="toggleTaskComplete(item)"
              @menu="openMenu(item, $event)"
            />
          </TransitionGroup>
        </template>
      </template>
    </div>

    <!-- Floating add button -->
    <button
      @click="openCreateTaskModal"
      class="fixed right-5 bottom-24 md:bottom-8 z-40 h-14 px-5 rounded-full btn-primary shadow-xl inline-flex items-center gap-2 text-sm font-bold tap-scale"
    >
      <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14" /></svg>
      เพิ่มงาน
    </button>

    <!-- Row menu -->
    <Teleport to="body">
      <Transition name="menu">
        <div
          v-if="menuTask"
          data-task-menu
          class="task-menu"
          role="menu"
          :style="{ top: menuPos.top + 'px', right: menuPos.right + 'px' }"
        >
          <button type="button" role="menuitem" @click="menuEdit">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z" /></svg>
            แก้ไข
          </button>
          <button type="button" role="menuitem" @click="menuUrgent">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4m0 0h12l-2 4 2 4H5" /></svg>
            {{ menuTask.isUrgent ? 'ยกเลิกงานด่วน' : 'ทำเครื่องหมายด่วน' }}
          </button>
          <button type="button" role="menuitem" class="danger" :disabled="deletingId === menuTask.id" @click="menuDelete">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2m-9 0l1 14h8l1-14" /></svg>
            ลบ
          </button>
        </div>
      </Transition>
    </Teleport>

    <!-- Bottom sheet -->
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
                  <div>
                    <h2 class="text-lg font-extrabold" style="color: var(--text-primary);">{{ editingId ? 'แก้ไขงาน' : 'งานใหม่' }}</h2>
                    <p class="text-xs mt-0.5" style="color: var(--text-muted);">{{ editingId ? 'ปรับปรุงข้อมูลงานและการบ้าน' : 'ใส่รายละเอียดงานที่ต้องทำ' }}</p>
                  </div>
                  <button type="button" @click="closeModal" class="w-9 h-9 rounded-full flex items-center justify-center tap-scale" style="background: var(--bg-card); color: var(--text-muted);" aria-label="ปิด">✕</button>
                </div>
              </div>

              <form class="p-6 space-y-4" @submit.prevent="submitTask">
                <input
                  v-model="form.title"
                  type="text"
                  required
                  maxlength="150"
                  placeholder="ชื่องาน / การบ้าน *"
                  class="w-full text-base font-semibold px-4 py-3 rounded-2xl outline-none"
                  style="background: var(--bg-elevated); border: 1px solid var(--border-subtle); color: var(--text-primary);"
                />
                <!-- Subject / Category Selector with Source Mode Toggle -->
                <div class="space-y-1.5">
                  <div class="flex items-center justify-between px-1">
                    <p class="text-[11px] font-semibold" style="color: var(--text-muted);">วิชา / หมวดหมู่</p>
                    <!-- Mode Switcher -->
                    <div class="inline-flex p-0.5 rounded-xl border text-[11px] font-semibold" style="background: var(--bg-elevated); border-color: var(--border-subtle);">
                      <button
                        type="button"
                        @click="subjectMode = 'schedule'"
                        class="px-2.5 py-1 rounded-lg transition-all tap-scale"
                        :style="subjectMode === 'schedule'
                          ? { background: 'var(--bg-card)', color: 'var(--brand)', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }
                          : { color: 'var(--text-muted)' }"
                      >
                        จากตารางเรียน
                      </button>
                      <button
                        type="button"
                        @click="subjectMode = 'custom'"
                        class="px-2.5 py-1 rounded-lg transition-all tap-scale"
                        :style="subjectMode === 'custom'
                          ? { background: 'var(--bg-card)', color: 'var(--brand)', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }
                          : { color: 'var(--text-muted)' }"
                      >
                        เขียนใหม่
                      </button>
                    </div>
                  </div>

                  <!-- Option A: From Schedule -->
                  <div v-if="subjectMode === 'schedule'" class="space-y-2">
                    <!-- Term Selector & Indicator -->
                    <div class="flex items-center justify-between text-[11px] px-1 py-0.5">
                      <div class="flex items-center gap-1.5 min-w-0">
                        <span style="color: var(--text-muted);">ภาคเรียน:</span>
                        <span class="font-bold truncate" style="color: var(--brand-ink);">
                          {{ selectedTermFilter === 'current' ? (currentTerm?.termName ? `${currentTerm.termName} (ปัจจุบัน)` : 'ภาคเรียนปัจจุบัน') : 'ทุกภาคเรียน' }}
                        </span>
                      </div>
                      <div v-if="academicTerms.length > 1" class="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          @click="selectedTermFilter = 'current'"
                          class="px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all tap-scale"
                          :style="selectedTermFilter === 'current'
                            ? { background: 'var(--brand)', color: '#ffffff' }
                            : { background: 'var(--bg-elevated)', color: 'var(--text-muted)', border: '1px solid var(--border-subtle)' }"
                        >
                          ภาคปัจจุบัน
                        </button>
                        <button
                          type="button"
                          @click="selectedTermFilter = 'all'"
                          class="px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all tap-scale"
                          :style="selectedTermFilter === 'all'
                            ? { background: 'var(--brand)', color: '#ffffff' }
                            : { background: 'var(--bg-elevated)', color: 'var(--text-muted)', border: '1px solid var(--border-subtle)' }"
                        >
                          ทั้งหมด
                        </button>
                      </div>
                    </div>

                    <div class="relative">
                      <select
                        v-if="scheduleCourses.length"
                        v-model="form.subject"
                        class="w-full text-sm px-4 py-3 rounded-2xl outline-none appearance-none pr-10 cursor-pointer"
                        style="background: var(--bg-elevated); border: 1px solid var(--border-subtle); color: var(--text-primary);"
                      >
                        <option value="">-- ไม่ระบุวิชา / ทั่วไป --</option>
                        <option v-for="course in scheduleCourses" :key="course" :value="course">
                          {{ course }}
                        </option>
                      </select>
                      <div
                        v-else
                        class="text-xs px-4 py-3 rounded-2xl border flex items-center justify-between gap-2"
                        style="background: var(--bg-elevated); border-color: var(--border-subtle); color: var(--text-muted);"
                      >
                        <span class="truncate">
                          {{
                            isLoadingCourses
                              ? 'กำลังโหลดวิชาจากตาราง...'
                              : selectedTermFilter === 'current' && allTermsCourses.length
                                ? `ไม่พบวิชาในภาคปัจจุบัน (มี ${allTermsCourses.length} วิชาในภาคอื่น)`
                                : 'ยังไม่มีวิชาในตารางเรียน'
                          }}
                        </span>
                        <button
                          v-if="selectedTermFilter === 'current' && allTermsCourses.length"
                          type="button"
                          @click="selectedTermFilter = 'all'"
                          class="font-bold underline shrink-0"
                          style="color: var(--brand);"
                        >
                          ดูทุกภาคเรียน
                        </button>
                        <button
                          v-else
                          type="button"
                          @click="subjectMode = 'custom'"
                          class="font-bold underline shrink-0"
                          style="color: var(--brand);"
                        >
                          สลับไปเขียนใหม่
                        </button>
                      </div>
                      <div v-if="scheduleCourses.length" class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-xs opacity-60">
                        ▼
                      </div>
                    </div>

                    <!-- Quick pills for tapping directly -->
                    <div v-if="scheduleCourses.length" class="flex flex-wrap gap-1.5 px-0.5 max-h-24 overflow-y-auto">
                      <button
                        v-for="course in scheduleCourses"
                        :key="course"
                        type="button"
                        @click="form.subject = course"
                        class="text-[11px] px-2.5 py-1 rounded-lg border font-semibold transition-all tap-scale truncate max-w-[160px]"
                        :style="form.subject === course
                          ? { background: 'var(--brand)', color: '#ffffff', borderColor: 'var(--brand)' }
                          : { background: 'var(--bg-card)', color: 'var(--text-secondary)', borderColor: 'var(--border-subtle)' }"
                      >
                        {{ course }}
                      </button>
                    </div>
                  </div>

                  <!-- Option B: Custom / Freeform -->
                  <div v-else>
                    <input
                      v-model="form.subject"
                      type="text"
                      maxlength="100"
                      placeholder="พิมพ์วิชา หรืองานนอกตาราง (เช่น โครงการ, งานส่วนตัว, กิจกรรม)"
                      class="w-full text-sm px-4 py-3 rounded-2xl outline-none"
                      style="background: var(--bg-elevated); border: 1px solid var(--border-subtle); color: var(--text-primary);"
                    />
                  </div>
                </div>
                <div>
                  <p class="text-[11px] font-semibold mb-1.5 px-1" style="color: var(--text-muted);">กำหนดส่ง (ถ้าทราบ)</p>
                  <input
                    v-model="form.deadline"
                    type="datetime-local"
                    class="w-full text-sm px-4 py-3 rounded-2xl outline-none"
                    style="background: var(--bg-elevated); border: 1px solid var(--border-subtle); color: var(--text-primary);"
                  />
                  <button v-if="form.deadline" type="button" class="text-xs font-semibold mt-2 px-1" style="color: var(--brand);" @click="form.deadline = ''">ล้างวันส่ง</button>
                  <p class="text-[11px] mt-1.5 px-1" style="color: var(--text-muted);">ยังไม่ทราบวันส่ง เว้นว่างไว้แล้วมาเพิ่มภายหลังได้</p>
                </div>

                <button
                  type="button"
                  @click="form.isUrgent = !form.isUrgent"
                  class="w-full flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-semibold transition-all"
                  :style="form.isUrgent
                    ? { background: 'rgba(208,39,72,0.12)', color: 'var(--ink-rose)', border: '1px solid rgba(208,39,72,0.35)' }
                    : { background: 'var(--bg-elevated)', color: 'var(--text-secondary)', border: '1px solid var(--border-subtle)' }"
                >
                  <span>งานด่วน</span>
                  <span class="w-10 h-6 rounded-full relative transition-all" :style="{ background: form.isUrgent ? 'var(--ink-rose)' : 'var(--border-strong)' }">
                    <span class="absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all" :style="{ left: form.isUrgent ? '18px' : '2px' }"></span>
                  </span>
                </button>

                <div class="flex gap-3 pt-2">
                  <button type="button" @click="closeModal" class="flex-1 py-3 rounded-full text-sm font-semibold tap-scale" style="background: var(--bg-elevated); color: var(--text-secondary);">ยกเลิก</button>
                  <button
                    type="submit"
                    :disabled="isSubmitting"
                    class="flex-[2] btn-primary py-3 rounded-full disabled:opacity-50 text-sm font-bold flex items-center justify-center gap-2 tap-scale"
                  >
                    <span v-if="isSubmitting" class="inline-block w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></span>
                    {{ isSubmitting ? 'กำลังบันทึก...' : (editingId ? 'บันทึกแก้ไข' : 'บันทึกงาน') }}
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
import { getTodayTH } from '~/utils/date'
import { createCourseColorResolver } from '~/utils/courseColor'

type BackendCourse = {
  id: string
  termId: string
  courseCode: string
  courseName: string
  room: string | null
  colorHex?: string | null
}

type BackendTerm = {
  id: string
  userId: string
  termName: string
  startDate: string
  endDate: string
  courses: BackendCourse[]
}

type AssignmentTask = {
  id: string
  userId: string
  title: string
  subject?: string
  deadline: string | null
  isUrgent: boolean
  isCompleted: boolean
}

useHead({
  title: 'งานและการบ้าน',
})

const { apiFetch, userId } = useBackendApi()
const { confirmDelete, toastSuccess, toastError, toastWarning } = useAlert()
const { notify: notifyEmail } = useEmailMessaging()

const tasks = ref<AssignmentTask[]>([])
const isLoading = ref(true)
const isSubmitting = ref(false)
const deletingId = ref('')
const errorMessage = ref('')
type FilterType = 'all' | 'urgent' | 'dated'
const activeFilter = ref<FilterType>('all')
const searchQuery = ref('')
const showCompleted = ref(false)

const isModalOpen = ref(false)
const editingId = ref('')
const subjectMode = ref<'schedule' | 'custom'>('schedule')
const academicTerms = ref<BackendTerm[]>([])
const currentTerm = ref<BackendTerm | null>(null)
const selectedTermFilter = ref<'current' | 'all'>('current')
const isLoadingCourses = ref(false)

const scheduleCourses = computed(() => {
  if (!academicTerms.value.length) return []

  let targetTerms = academicTerms.value
  if (selectedTermFilter.value === 'current' && currentTerm.value) {
    targetTerms = [currentTerm.value]
  }

  const names = new Set<string>()
  for (const term of targetTerms) {
    if (Array.isArray(term.courses)) {
      for (const c of term.courses) {
        const name = (c.courseName || '').trim()
        if (name) names.add(name)
      }
    }
  }
  return Array.from(names).sort((a, b) => a.localeCompare(b, 'th'))
})

const allTermsCourses = computed(() => {
  const names = new Set<string>()
  for (const term of academicTerms.value) {
    if (Array.isArray(term.courses)) {
      for (const c of term.courses) {
        const name = (c.courseName || '').trim()
        if (name) names.add(name)
      }
    }
  }
  return Array.from(names).sort((a, b) => a.localeCompare(b, 'th'))
})

const form = reactive({
  title: '',
  subject: '',
  deadline: '',
  isUrgent: false,
})

const BANGKOK_TIME_ZONE = 'Asia/Bangkok'

/** Convert an instant to the value required by a datetime-local input in Thailand. */
const toBangkokDateTimeLocal = (value: string | Date) => {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return typeof value === 'string' ? value.slice(0, 16) : ''

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: BANGKOK_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]))
  return `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}`
}

/**
 * Task deadlines are civil times in Thailand. The Task API persists DateTime
 * without its offset, so sending UTC would permanently turn 08:00 into 01:00.
 */
const normalizeBangkokDateTimeLocal = (value: string) => {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/)
  if (!match) return null
  const [, year, month, day, hour, minute, second = '0'] = match
  const local = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second))
  if (
    Number.isNaN(local.getTime()) ||
    local.getFullYear() !== Number(year) ||
    local.getMonth() !== Number(month) - 1 ||
    local.getDate() !== Number(day) ||
    local.getHours() !== Number(hour) ||
    local.getMinutes() !== Number(minute)
  ) return null
  return `${year}-${month}-${day}T${hour}:${minute}:${second.padStart(2, '0')}`
}

/* ---------- Time buckets ----------
 * Everything below compares Bangkok civil time (as pseudo-UTC milliseconds), so
 * "today" / "tomorrow" match what the user sees on the wall clock in Thailand. */

const MINUTE_MS = 60_000
const HOUR_MS = 3_600_000
const DAY_MS = 86_400_000

/** Re-evaluated every minute so countdowns ("อีก 5 ชม.") stay fresh. */
const now = ref(Date.now())
let nowTimer: ReturnType<typeof setInterval> | undefined

const civilMs = (local: string) => {
  const m = local.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/)
  if (!m) return Number.NaN
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]))
}

const nowLocal = computed(() => toBangkokDateTimeLocal(new Date(now.value)))

type Bucket = 'overdue' | 'today' | 'tomorrow' | 'week' | 'later' | 'none'

type DeadlineInfo = {
  bucket: Bucket
  /** deadline - now, in ms (negative once overdue). Infinity when there is no deadline. */
  diff: number
  /** calendar days between today and the deadline day */
  dayDiff: number
  /** Bangkok civil "YYYY-MM-DDTHH:mm" */
  local: string
  /** sortable civil ms; Infinity when there is no deadline */
  ms: number
}

const NO_DEADLINE: DeadlineInfo = { bucket: 'none', diff: Number.POSITIVE_INFINITY, dayDiff: 0, local: '', ms: Number.POSITIVE_INFINITY }

const getDeadlineInfo = (task: AssignmentTask): DeadlineInfo => {
  if (!task.deadline) return NO_DEADLINE
  const local = toBangkokDateTimeLocal(task.deadline)
  const ms = civilMs(local)
  if (Number.isNaN(ms)) return NO_DEADLINE

  const nowMs = civilMs(nowLocal.value)
  const diff = ms - nowMs
  const dayDiff = Math.floor(ms / DAY_MS) - Math.floor(nowMs / DAY_MS)

  let bucket: Bucket
  if (diff < 0) bucket = 'overdue'
  else if (dayDiff <= 0) bucket = 'today'
  else if (dayDiff === 1) bucket = 'tomorrow'
  else if (dayDiff <= 7) bucket = 'week'
  else bucket = 'later'

  return { bucket, diff, dayDiff, local, ms }
}

const isTaskUrgent = (task: AssignmentTask): boolean => {
  if (task.isCompleted) return false
  // Case 1: the user marked it urgent
  if (task.isUrgent) return true
  // Case 2: due within 24 hours, or already overdue
  const info = getDeadlineInfo(task)
  return info.bucket === 'overdue' || info.diff <= DAY_MS
}

const formatCivilDate = (local: string, options: Intl.DateTimeFormatOptions) => {
  const datePart = local.split('T')[0]
  const d = new Date(`${datePart}T00:00:00.000Z`)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('th-TH', { timeZone: 'UTC', ...options })
}

/** The big text on the right: how long is left ("อีก 5 ชม.", "เลย 2 วัน"). */
const relativeLabel = (task: AssignmentTask) => {
  const info = getDeadlineInfo(task)
  switch (info.bucket) {
    case 'none':
      return 'ไม่มีกำหนด'
    case 'overdue': {
      const over = -info.diff
      if (over < HOUR_MS) return `เลย ${Math.max(1, Math.floor(over / MINUTE_MS))} นาที`
      if (over < DAY_MS) return `เลย ${Math.floor(over / HOUR_MS)} ชม.`
      return `เลย ${Math.floor(over / DAY_MS)} วัน`
    }
    case 'today':
      if (info.diff < HOUR_MS) return `อีก ${Math.max(1, Math.ceil(info.diff / MINUTE_MS))} นาที`
      return `อีก ${Math.floor(info.diff / HOUR_MS)} ชม.`
    case 'tomorrow':
      return 'พรุ่งนี้'
    default:
      return `อีก ${info.dayDiff} วัน`
  }
}

/** The small text under it: the actual date/time. */
const secondaryLabel = (task: AssignmentTask) => {
  const info = getDeadlineInfo(task)
  if (info.bucket === 'none') return ''
  const time = info.local.slice(11, 16)
  switch (info.bucket) {
    case 'today':
      return `วันนี้ ${time}`
    case 'week':
      return formatCivilDate(info.local, { weekday: 'short', day: 'numeric', month: 'short' })
    case 'later':
      return formatCivilDate(info.local, { day: 'numeric', month: 'short', year: 'numeric' })
    default:
      return `${formatCivilDate(info.local, { day: 'numeric', month: 'short' })} ${time}`
  }
}

/** Completed rows show the original deadline instead of a countdown. */
const completedLabel = (task: AssignmentTask) => {
  const info = getDeadlineInfo(task)
  if (info.bucket === 'none') return 'ไม่มีกำหนด'
  return `${formatCivilDate(info.local, { day: 'numeric', month: 'short' })} ${info.local.slice(11, 16)}`
}

const toneOf = (task: AssignmentTask): 'late' | 'soon' | 'plain' | 'muted' => {
  const { bucket } = getDeadlineInfo(task)
  if (bucket === 'overdue') return 'late'
  if (bucket === 'today') return 'soon'
  if (bucket === 'none') return 'muted'
  return 'plain'
}

/* ---------- Course colour (same resolver as dashboard + study schedule) ---------- */

const courseTint = computed(() =>
  createCourseColorResolver(
    academicTerms.value.flatMap(term => (Array.isArray(term.courses) ? term.courses : [])),
  ),
)
const knownCourseNames = computed(() => new Set(allTermsCourses.value))

/** Tasks whose subject isn't a schedule course (or has none) get a neutral bar. */
const subjectColor = (task: AssignmentTask) => {
  const subject = (task.subject || '').trim()
  return subject && knownCourseNames.value.has(subject) ? courseTint.value(subject) : 'var(--border-strong)'
}

/* ---------- Lists ---------- */

/**
 * Ticked-off rows stay in their group for a moment so the check/strike animation
 * can play; after that they leave and appear in the "เสร็จแล้ว" fold.
 */
const COMPLETE_ANIM_MS = 800
const completingIds = ref<Set<string>>(new Set())
const completingTimers = new Map<string, ReturnType<typeof setTimeout>>()

const pendingTasks = computed(() => tasks.value.filter(t => !t.isCompleted))
const completedTasks = computed(() => tasks.value.filter(t => t.isCompleted))

const overdueCount = computed(() => pendingTasks.value.filter(t => getDeadlineInfo(t).bucket === 'overdue').length)
const todayCount = computed(() => pendingTasks.value.filter(t => getDeadlineInfo(t).bucket === 'today').length)

const todayLabel = computed(() =>
  formatCivilDate(nowLocal.value, { weekday: 'long', day: 'numeric', month: 'short' }),
)

const filterOptions: { label: string; value: FilterType }[] = [
  { label: 'ทั้งหมด', value: 'all' },
  { label: 'งานด่วน', value: 'urgent' },
  { label: 'มีกำหนดส่ง', value: 'dated' },
]

const hasActiveFilter = computed(() => activeFilter.value !== 'all' || !!searchQuery.value.trim())

const matchesFilters = (t: AssignmentTask) => {
  const q = searchQuery.value.trim().toLowerCase()
  if (q && !(t.title.toLowerCase().includes(q) || (t.subject && t.subject.toLowerCase().includes(q)))) return false
  // A row that was just ticked must not vanish mid-animation because of the chip filter.
  if (completingIds.value.has(t.id)) return true
  if (activeFilter.value === 'urgent') return isTaskUrgent(t)
  if (activeFilter.value === 'dated') return !!t.deadline
  return true
}

type Group = { key: Bucket; title: string; tone: 'late' | 'today' | 'plain'; items: AssignmentTask[] }

const BUCKETS: { key: Bucket; title: string; tone: Group['tone'] }[] = [
  { key: 'overdue', title: 'เลยกำหนด', tone: 'late' },
  { key: 'today', title: 'วันนี้', tone: 'today' },
  { key: 'tomorrow', title: 'พรุ่งนี้', tone: 'plain' },
  { key: 'week', title: 'สัปดาห์นี้', tone: 'plain' },
  { key: 'later', title: 'ภายหลัง', tone: 'plain' },
  { key: 'none', title: 'ยังไม่มีกำหนดส่ง', tone: 'plain' },
]

const groups = computed<Group[]>(() => {
  const byBucket = new Map<Bucket, AssignmentTask[]>()
  for (const t of tasks.value) {
    if (t.isCompleted && !completingIds.value.has(t.id)) continue
    if (!matchesFilters(t)) continue
    const bucket = getDeadlineInfo(t).bucket
    const list = byBucket.get(bucket)
    if (list) list.push(t)
    else byBucket.set(bucket, [t])
  }

  return BUCKETS
    .map(b => ({
      ...b,
      // earliest deadline first; "none" keeps the order the API returned
      items: [...(byBucket.get(b.key) ?? [])].sort((a, c) => getDeadlineInfo(a).ms - getDeadlineInfo(c).ms || 0),
    }))
    .filter(g => g.items.length)
})

const completedVisible = computed(() =>
  tasks.value
    .filter(t => t.isCompleted && !completingIds.value.has(t.id) && matchesFilters(t))
    // most recent deadline first; undated last
    .sort((a, b) => {
      const ma = getDeadlineInfo(a).ms
      const mb = getDeadlineInfo(b).ms
      if (ma === mb) return 0
      if (!Number.isFinite(ma)) return 1
      if (!Number.isFinite(mb)) return -1
      return mb - ma
    }),
)

/* ---------- Row menu ---------- */

const menuTask = ref<AssignmentTask | null>(null)
const menuPos = reactive({ top: 0, right: 0 })
const MENU_HEIGHT = 150

const closeMenu = () => { menuTask.value = null }

const openMenu = (item: AssignmentTask, event: MouseEvent) => {
  if (menuTask.value?.id === item.id) { closeMenu(); return }
  const el = event.currentTarget as HTMLElement | null
  if (!el) return
  const rect = el.getBoundingClientRect()
  // flip above the button when there isn't room below
  menuPos.top = rect.bottom + 6 + MENU_HEIGHT > window.innerHeight ? rect.top - 6 - MENU_HEIGHT : rect.bottom + 6
  menuPos.right = Math.max(8, window.innerWidth - rect.right)
  menuTask.value = item
}

const onDocumentClick = (event: MouseEvent) => {
  const target = event.target as HTMLElement | null
  if (!target?.closest('[data-task-menu],[data-task-more]')) closeMenu()
}
const onKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') closeMenu()
}

const menuEdit = () => {
  const task = menuTask.value
  closeMenu()
  if (task) openEditTaskModal(task)
}
const menuUrgent = () => {
  const task = menuTask.value
  closeMenu()
  if (task) void toggleUrgent(task)
}
const menuDelete = () => {
  const task = menuTask.value
  closeMenu()
  if (task) void deleteTask(task.id)
}

/* ---------- Data ---------- */

const loadTasks = async () => {
  isLoading.value = true
  errorMessage.value = ''
  try {
    if (!userId.value) return
    const data = await apiFetch<AssignmentTask[]>(`/api/Task/${userId.value}`)
    tasks.value = Array.isArray(data) ? data : []
  } catch (error: any) {
    console.error('Load tasks error:', error)
    errorMessage.value = error?.data?.message || error?.message || 'โหลดข้อมูลงานไม่สำเร็จ'
  } finally {
    isLoading.value = false
  }
}

const findCurrentTerm = (termList: BackendTerm[]): BackendTerm | null => {
  if (!termList || !termList.length) return null
  const todayStr = getTodayTH()

  // 1. Term active today (startDate <= todayStr <= endDate)
  const activeTerm = termList.find(t => {
    const start = t.startDate ? t.startDate.slice(0, 10) : ''
    const end = t.endDate ? t.endDate.slice(0, 10) : ''
    return start <= todayStr && end >= todayStr
  })
  if (activeTerm) return activeTerm

  // 2. Outside a term, show the next upcoming term
  const upcomingTerm = termList
    .filter(t => (t.startDate ? t.startDate.slice(0, 10) : '') > todayStr)
    .sort((a, b) => (a.startDate || '').localeCompare(b.startDate || ''))[0]
  if (upcomingTerm) return upcomingTerm

  // 3. Fall back to most recently started term
  const sorted = [...termList].sort((a, b) => {
    const startA = a.startDate ? a.startDate.slice(0, 10) : ''
    const startB = b.startDate ? b.startDate.slice(0, 10) : ''
    return startB.localeCompare(startA)
  })

  return sorted[0] || null
}

const loadScheduleCourses = async () => {
  if (!userId.value) return
  isLoadingCourses.value = true
  try {
    const data = await apiFetch<BackendTerm[]>(`/api/Schedule/terms/${userId.value}`)
    academicTerms.value = Array.isArray(data) ? data : []
    currentTerm.value = findCurrentTerm(academicTerms.value)
  } catch (err) {
    console.error('Failed to load schedule courses for tasks:', err)
  } finally {
    isLoadingCourses.value = false
  }
}

const refreshData = async () => {
  await Promise.all([loadTasks(), loadScheduleCourses()])
}

const openCreateTaskModal = () => {
  editingId.value = ''
  form.title = ''
  form.subject = ''
  selectedTermFilter.value = 'current'
  if (scheduleCourses.value.length > 0) {
    subjectMode.value = 'schedule'
  } else if (allTermsCourses.value.length > 0) {
    selectedTermFilter.value = 'all'
    subjectMode.value = 'schedule'
  } else {
    subjectMode.value = 'custom'
  }
  form.deadline = ''
  form.isUrgent = false
  isModalOpen.value = true
}

const openEditTaskModal = (item: AssignmentTask) => {
  editingId.value = item.id
  form.title = item.title
  form.subject = item.subject || ''

  const trimmed = (item.subject || '').trim()
  if (trimmed) {
    if (scheduleCourses.value.includes(trimmed)) {
      selectedTermFilter.value = 'current'
      subjectMode.value = 'schedule'
    } else if (allTermsCourses.value.includes(trimmed)) {
      selectedTermFilter.value = 'all'
      subjectMode.value = 'schedule'
    } else {
      subjectMode.value = 'custom'
    }
  } else {
    selectedTermFilter.value = 'current'
    subjectMode.value = scheduleCourses.value.length > 0 ? 'schedule' : 'custom'
  }

  form.deadline = item.deadline ? toBangkokDateTimeLocal(item.deadline) : ''
  form.isUrgent = item.isUrgent
  isModalOpen.value = true
}

const closeModal = () => {
  isModalOpen.value = false
  editingId.value = ''
}

const submitTask = async () => {
  if (isSubmitting.value) return
  if (!form.title.trim()) { toastWarning('กรุณาระบุชื่องาน'); return }
  isSubmitting.value = true
  try {
    const deadline = form.deadline ? normalizeBangkokDateTimeLocal(form.deadline) : null
    if (form.deadline && !deadline) { toastWarning('รูปแบบวันกำหนดส่งไม่ถูกต้อง'); return }
    const body = {
      title: form.title.trim(),
      subject: form.subject.trim() || null,
      deadline,
      isUrgent: form.isUrgent,
      isCompleted: false,
    }

    if (editingId.value) {
      const existing = tasks.value.find(t => t.id === editingId.value)
      await apiFetch(`/api/Task/${editingId.value}`, {
        method: 'PUT',
        body: {
          ...body,
          isCompleted: existing ? existing.isCompleted : false,
        },
      })
      toastSuccess('แก้ไขข้อมูลงานสำเร็จ')
    } else {
      await apiFetch('/api/Task', {
        method: 'POST',
        body,
      })
      toastSuccess('เพิ่มงานใหม่สำเร็จ')
    }

    closeModal()
    await loadTasks()
    void notifyEmail('task', {
      title: form.title.trim(),
      courseName: form.subject?.trim() || null,
      deadline,
      isUrgent: form.isUrgent,
    })
  } catch (error: any) {
    console.error('Submit task error:', error)
    toastError(error?.data?.message || error?.message || 'บันทึกงานไม่สำเร็จ')
  } finally {
    isSubmitting.value = false
  }
}

const stopCompleting = (id: string) => {
  const timer = completingTimers.get(id)
  if (timer) clearTimeout(timer)
  completingTimers.delete(id)
  completingIds.value.delete(id)
}

const toggleTaskComplete = async (item: AssignmentTask) => {
  const nextState = !item.isCompleted
  item.isCompleted = nextState

  stopCompleting(item.id)
  if (nextState) {
    // keep the row in its group while the check/strike animation plays
    completingIds.value.add(item.id)
    completingTimers.set(item.id, setTimeout(() => stopCompleting(item.id), COMPLETE_ANIM_MS))
  }

  try {
    await apiFetch(`/api/Task/${item.id}`, {
      method: 'PUT',
      body: {
        title: item.title,
        subject: item.subject,
        deadline: item.deadline,
        isUrgent: item.isUrgent,
        isCompleted: nextState,
      },
    })
    toastSuccess(nextState ? 'ทำเสร็จเรียบร้อย' : 'ทำรายการต่อ')
  } catch (error: any) {
    item.isCompleted = !nextState
    stopCompleting(item.id)
    console.error('Toggle task complete error:', error)
    toastError('อัปเดตสถานะไม่สำเร็จ')
  }
}

const toggleUrgent = async (item: AssignmentTask) => {
  const nextState = !item.isUrgent
  item.isUrgent = nextState
  try {
    await apiFetch(`/api/Task/${item.id}`, {
      method: 'PUT',
      body: {
        title: item.title,
        subject: item.subject,
        deadline: item.deadline,
        isUrgent: nextState,
        isCompleted: item.isCompleted,
      },
    })
    toastSuccess(nextState ? 'ทำเครื่องหมายเป็นงานด่วนแล้ว' : 'ยกเลิกสถานะงานด่วนแล้ว')
  } catch (error: any) {
    item.isUrgent = !nextState
    console.error('Toggle urgent error:', error)
    toastError('อัปเดตสถานะไม่สำเร็จ')
  }
}

const deleteTask = async (taskId: string) => {
  if (!taskId || deletingId.value) return
  const confirmed = await confirmDelete('ยืนยันการลบงานนี้?', 'การลบจะไม่สามารถย้อนกลับได้')
  if (!confirmed) return

  deletingId.value = taskId
  try {
    await apiFetch(`/api/Task/${taskId}`, { method: 'DELETE' })
    toastSuccess('ลบรายการงานสำเร็จ')
    await loadTasks()
  } catch (error: any) {
    console.error('Delete task error:', error)
    toastError('ลบงานไม่สำเร็จ')
  } finally {
    deletingId.value = ''
  }
}

onMounted(() => {
  refreshData()
  nowTimer = setInterval(() => { now.value = Date.now() }, MINUTE_MS)
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('keydown', onKeydown)
  window.addEventListener('scroll', closeMenu, true)
})

onBeforeUnmount(() => {
  if (nowTimer) clearInterval(nowTimer)
  completingTimers.forEach(timer => clearTimeout(timer))
  completingTimers.clear()
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onKeydown)
  window.removeEventListener('scroll', closeMenu, true)
})
</script>

<style scoped>
/* search + chips */
.search {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 16px;
  height: 44px;
  border-radius: 999px;
  background: var(--bg-card);
  border: 1px solid var(--border-default);
  color: var(--text-muted);
  transition: border-color 0.2s, box-shadow 0.2s;
}
.search:focus-within {
  border-color: var(--brand);
  box-shadow: 0 0 0 3px var(--brand-soft);
}
.search input {
  flex: 1;
  min-width: 0;
  border: 0;
  background: none;
  outline: 0;
  font-size: 14px;
  color: var(--text-primary);
}

.chips { display: flex; gap: 6px; margin: 12px 0 4px; overflow-x: auto; }
.chip {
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
.chip.on {
  background: var(--brand);
  color: var(--brand-on, #fff);
  border-color: var(--brand);
}

/* time groups */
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

/* rows entering / leaving a group */
.row-enter-active { animation: row-in 0.7s cubic-bezier(0.2, 0.8, 0.2, 1); }
/* `.row` is added so this outranks TaskRow's own scoped `.row { transition }` */
.row-leave-active.row {
  overflow: hidden;
  transition: max-height 0.38s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s, padding 0.38s cubic-bezier(0.4, 0, 0.2, 1), border-width 0.38s;
}
.row-leave-from { max-height: 140px; }
.row-leave-to { max-height: 0 !important; opacity: 0; padding-top: 0 !important; padding-bottom: 0 !important; border-top-width: 0 !important; }

/* a whole group collapsing once its last row is gone */
.grp-leave-active { overflow: hidden; transition: max-height 0.4s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s, margin-top 0.4s; }
.grp-leave-from { max-height: 600px; }
.grp-leave-to { max-height: 0; opacity: 0; margin-top: 0; }

.noresult { padding: 36px 0; text-align: center; font-size: 13px; color: var(--text-muted); }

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

/* number pop when a count changes */
.pop { display: inline-block; animation: pop 0.45s; }

/* row menu */
.task-menu {
  position: fixed;
  z-index: 70;
  min-width: 190px;
  padding: 6px;
  background: var(--bg-card);
  border: 1px solid var(--border-default);
  border-radius: 14px;
  box-shadow: 0 18px 38px -12px rgba(0, 0, 0, 0.4);
  transform-origin: top right;
}
.task-menu button {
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
.task-menu button svg { width: 16px; height: 16px; flex-shrink: 0; }
.task-menu button:hover { background: var(--bg-elevated); }
.task-menu button:disabled { opacity: 0.5; }
.task-menu button.danger { color: var(--ink-rose); }
.task-menu button.danger:hover { background: rgba(208, 39, 72, 0.1); }

.menu-enter-active, .menu-leave-active { transition: opacity 0.16s, transform 0.16s; }
.menu-enter-from, .menu-leave-to { opacity: 0; transform: scale(0.92) translateY(-6px); }

@keyframes grp-rise {
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: none; }
}
@keyframes row-in {
  0% { max-height: 0; opacity: 0; transform: translateY(-12px); background: color-mix(in srgb, var(--brand) 20%, var(--bg-card)); }
  55% { max-height: 140px; opacity: 1; transform: none; }
  100% { background: var(--bg-card); }
}
@keyframes pop {
  0% { transform: scale(1); }
  40% { transform: scale(1.28); }
  100% { transform: scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .grp, .row-enter-active, .pop { animation: none; }
  .row-leave-active, .grp-leave-active, .menu-enter-active, .menu-leave-active, .chev, .chip, .search { transition-duration: 0.01ms !important; }
}
</style>
