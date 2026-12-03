<template>
  <AppTabsLayout>
    <div class="mx-auto w-full max-w-[1100px] px-4 md:px-6 py-6 md:py-8 pb-28">
      <!-- Hero -->
      <header
        class="relative overflow-hidden rounded-[28px] p-6 md:p-8"
        style="background: linear-gradient(135deg, var(--brand) 0%, #6d4aff 100%); color: #ffffff;"
      >
        <div class="absolute -right-10 -top-10 w-48 h-48 rounded-full bg-white/10"></div>
        <div class="absolute right-24 -bottom-16 w-40 h-40 rounded-full bg-white/10"></div>
        <div class="relative flex items-center justify-between gap-6">
          <div class="min-w-0">
            <p class="text-[11px] font-bold tracking-[0.18em] uppercase opacity-80">Assignments</p>
            <h1 class="text-2xl md:text-3xl font-extrabold tracking-tight mt-1">งานและการบ้าน</h1>
            <div class="flex flex-wrap gap-2 mt-4">
              <span class="px-3 py-1 rounded-full bg-white/20 text-xs font-semibold">ทั้งหมด <b class="num">{{ tasks.length }}</b></span>
              <span class="px-3 py-1 rounded-full bg-white/20 text-xs font-semibold">ยังไม่เสร็จ <b class="num">{{ pendingTasks.length }}</b></span>
              <span class="px-3 py-1 rounded-full bg-white/20 text-xs font-semibold">ด่วน <b class="num">{{ urgentTasks.length }}</b></span>
              <span class="px-3 py-1 rounded-full bg-white/20 text-xs font-semibold">เสร็จ <b class="num">{{ completedTasks.length }}</b></span>
            </div>
          </div>
          <div class="relative w-24 h-24 md:w-28 md:h-28 shrink-0">
            <svg viewBox="0 0 36 36" class="w-full h-full -rotate-90">
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="3" />
              <circle
                cx="18" cy="18" r="15.9" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round"
                :stroke-dasharray="`${completionPercent} 100`"
                style="transition: stroke-dasharray .5s ease;"
              />
            </svg>
            <div class="absolute inset-0 flex flex-col items-center justify-center">
              <span class="num text-xl md:text-2xl font-extrabold leading-none">{{ completionPercent }}%</span>
              <span class="text-[10px] opacity-80 mt-0.5">สำเร็จ</span>
            </div>
          </div>
        </div>
      </header>

      <!-- Error -->
      <div
        v-if="errorMessage"
        class="mt-4 rounded-2xl px-4 py-3 text-sm flex items-center gap-2 font-medium"
        style="background: rgba(182, 133, 42, 0.1); border: 1px solid rgba(182, 133, 42, 0.3); color: var(--ink-amber);"
      >
        <span>⚠️</span><span>{{ errorMessage }}</span>
      </div>

      <!-- Toolbar -->
      <div class="mt-6 flex flex-col md:flex-row md:items-center gap-3">
        <div class="relative flex-1">
          <svg class="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2" style="color: var(--text-muted);" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          <input
            v-model="searchQuery"
            type="text"
            placeholder="ค้นหางาน หรือ วิชา..."
            class="w-full text-sm pl-11 pr-4 py-3 rounded-full outline-none"
            style="background: var(--bg-card); border: 1px solid var(--border-default); color: var(--text-primary);"
          />
        </div>
        <div class="flex items-center gap-2">
          <div class="flex p-1 rounded-full overflow-x-auto no-scrollbar" style="background: var(--bg-elevated); border: 1px solid var(--border-subtle);">
            <button
              v-for="filter in filterOptions"
              :key="filter.value"
              @click="activeFilter = filter.value"
              class="px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all tap-scale"
              :style="activeFilter === filter.value
                ? { background: 'var(--bg-card)', color: 'var(--brand)', boxShadow: '0 1px 4px rgba(0,0,0,0.15)' }
                : { color: 'var(--text-muted)' }"
            >
              {{ filter.label }} <span class="num opacity-70">{{ filter.count }}</span>
            </button>
          </div>
          <button
            @click="refreshData"
            :disabled="isLoading"
            class="w-10 h-10 rounded-full flex items-center justify-center shrink-0 disabled:opacity-50 tap-scale"
            style="background: var(--bg-elevated); border: 1px solid var(--border-subtle); color: var(--text-secondary);"
            aria-label="รีเฟรช"
          >
            <svg class="w-4 h-4" :class="isLoading ? 'animate-spin' : ''" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/></svg>
          </button>
        </div>
      </div>

      <!-- Loading -->
      <div v-if="isLoading" class="py-20 text-center">
        <span class="inline-block w-8 h-8 border-[3px] rounded-full animate-spin mb-3" style="border-color: var(--brand); border-top-color: transparent;"></span>
        <p class="text-sm font-medium" style="color: var(--text-muted);">กำลังโหลดข้อมูลงาน...</p>
      </div>

      <!-- Empty -->
      <div v-else-if="!filteredTasks.length" class="mt-8 rounded-[28px] py-16 px-6 text-center" style="border: 2px dashed var(--border-default);">
        <div class="text-4xl mb-3">📝</div>
        <h3 class="text-base font-semibold" style="color: var(--text-primary);">ไม่พบรายการงาน</h3>
        <p class="text-xs mt-1" style="color: var(--text-muted);">ลองเปลี่ยนตัวกรอง ค้นหาด้วยคำอื่น หรือเพิ่มงานใหม่</p>
        <button @click="openCreateTaskModal" class="mt-5 btn-primary text-xs py-2.5 px-5 rounded-full tap-scale">+ เพิ่มงานแรก</button>
      </div>

      <!-- Card grid -->
      <div v-else class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <article
          v-for="item in filteredTasks"
          :key="item.id"
          class="relative rounded-3xl p-5 flex flex-col gap-3 transition-all hover:-translate-y-0.5"
          :style="{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
            opacity: item.isCompleted ? 0.7 : 1,
          }"
        >
          <span
            class="absolute top-0 left-6 right-6 h-1 rounded-b-full"
            :style="{ background: item.isCompleted ? 'var(--ink-emerald)' : isTaskUrgent(item) ? 'var(--ink-rose)' : 'var(--brand)' }"
          ></span>

          <div class="flex items-center justify-between gap-2 pt-1">
            <span class="text-[11px] px-2.5 py-1 rounded-full font-semibold truncate" style="background: var(--brand-soft); color: var(--brand);">
              {{ item.subject || 'ทั่วไป' }}
            </span>
            <span v-if="isTaskUrgent(item) && !item.isCompleted" class="text-[11px] px-2.5 py-1 rounded-full font-bold shrink-0" style="background: rgba(208,39,72,0.12); color: var(--ink-rose);">
              {{ item.isUrgent ? '🔥 ด่วน' : '⏰ ใกล้ส่ง (1 วัน)' }}
            </span>
            <span v-else-if="item.isCompleted" class="text-[11px] px-2.5 py-1 rounded-full font-bold shrink-0" style="background: rgba(16,185,129,0.12); color: var(--ink-emerald);">เสร็จแล้ว</span>
          </div>

          <h3
            class="text-[15px] font-bold leading-snug break-words"
            :style="{ color: item.isCompleted ? 'var(--text-muted)' : 'var(--text-primary)', textDecoration: item.isCompleted ? 'line-through' : 'none' }"
          >
            {{ item.title }}
          </h3>

          <div class="rounded-2xl px-3.5 py-2.5 text-[12px] flex items-center gap-2" style="background: var(--bg-elevated);">
            <span>📅</span>
            <span class="num font-medium" :style="getDeadlineStyle(item)">{{ formatDeadline(item.deadline) }}</span>
          </div>

          <div class="flex items-center gap-2 mt-auto pt-1">
            <button
              type="button"
              @click="toggleTaskComplete(item)"
              class="flex-1 py-2 rounded-full text-xs font-bold transition-all tap-scale"
              :style="item.isCompleted
                ? { background: 'var(--bg-elevated)', color: 'var(--text-secondary)', border: '1px solid var(--border-default)' }
                : { background: 'var(--ink-emerald)', color: '#ffffff' }"
            >
              {{ item.isCompleted ? '↩ ทำต่อ' : '✓ เสร็จแล้ว' }}
            </button>
            <button
              @click="openEditTaskModal(item)"
              class="w-9 h-9 rounded-full flex items-center justify-center tap-scale"
              style="background: var(--bg-elevated); color: var(--text-secondary);"
              aria-label="แก้ไข"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>
            </button>
            <button
              @click="deleteTask(item.id)"
              :disabled="deletingId === item.id"
              class="w-9 h-9 rounded-full flex items-center justify-center disabled:opacity-50 tap-scale"
              style="background: rgba(208,39,72,0.1); color: var(--ink-rose);"
              aria-label="ลบ"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M3 6h18M8 6V4h8v2m-9 0l1 14h8l1-14"/></svg>
            </button>
          </div>
        </article>
      </div>
    </div>

    <!-- Floating add button -->
    <button
      @click="openCreateTaskModal"
      class="fixed right-5 bottom-24 md:bottom-8 z-40 h-14 px-5 rounded-full btn-primary shadow-xl inline-flex items-center gap-2 text-sm font-bold tap-scale"
    >
      <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg>
      เพิ่มงาน
    </button>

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
                  <button type="button" @click="closeModal" class="w-9 h-9 rounded-full flex items-center justify-center tap-scale" style="background: var(--bg-card); color: var(--text-muted);">✕</button>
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
                        class="px-2.5 py-1 rounded-lg transition-all tap-scale flex items-center gap-1"
                        :style="subjectMode === 'schedule'
                          ? { background: 'var(--bg-card)', color: 'var(--brand)', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }
                          : { color: 'var(--text-muted)' }"
                      >
                        <span>📚</span>
                        <span>จากตารางเรียน</span>
                      </button>
                      <button
                        type="button"
                        @click="subjectMode = 'custom'"
                        class="px-2.5 py-1 rounded-lg transition-all tap-scale flex items-center gap-1"
                        :style="subjectMode === 'custom'
                          ? { background: 'var(--bg-card)', color: 'var(--brand)', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }
                          : { color: 'var(--text-muted)' }"
                      >
                        <span>✍️</span>
                        <span>เขียนใหม่</span>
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
                  <span>🔥 งานด่วน</span>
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
import { computed, onMounted, reactive, ref } from 'vue'
import { getTodayTH } from '~/utils/date'

type BackendCourse = {
  id: string
  termId: string
  courseCode: string
  courseName: string
  room: string | null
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
type FilterType = 'all' | 'pending' | 'urgent' | 'completed'
const activeFilter = ref<FilterType>('all')
const searchQuery = ref('')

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

const isTaskUrgent = (task: AssignmentTask): boolean => {
  if (task.isCompleted) return false
  // กรณี 1: ผู้ใช้กำหนดเองว่าเป็นงานด่วน
  if (task.isUrgent) return true
  // กรณี 2: ระยะเวลา deadline เหลือน้อยมาก (<= 1 วัน หรือ 24 ชั่วโมง ก่อนส่ง หรือเกินกำหนดแล้ว)
  if (!task.deadline) return false
  try {
    const deadlineTime = new Date(task.deadline).getTime()
    if (Number.isNaN(deadlineTime)) return false
    const diffHours = (deadlineTime - Date.now()) / (1000 * 60 * 60)
    return diffHours <= 24
  } catch {
    return false
  }
}

const pendingTasks = computed(() => tasks.value.filter(t => !t.isCompleted))
const urgentTasks = computed(() => tasks.value.filter(isTaskUrgent))
const completedTasks = computed(() => tasks.value.filter(t => t.isCompleted))

const completionPercent = computed(() =>
  tasks.value.length ? Math.round((completedTasks.value.length / tasks.value.length) * 100) : 0,
)

const filterOptions = computed<{ label: string; value: FilterType; count: number }[]>(() => [
  { label: 'ทั้งหมด', value: 'all', count: tasks.value.length },
  { label: 'ยังไม่เสร็จ', value: 'pending', count: pendingTasks.value.length },
  { label: '🔥 งานด่วน', value: 'urgent', count: urgentTasks.value.length },
  { label: 'เสร็จแล้ว', value: 'completed', count: completedTasks.value.length },
])

const filteredTasks = computed(() => {
  let list = tasks.value

  if (activeFilter.value === 'pending') {
    list = list.filter(t => !t.isCompleted)
  } else if (activeFilter.value === 'urgent') {
    list = list.filter(isTaskUrgent)
  } else if (activeFilter.value === 'completed') {
    list = list.filter(t => t.isCompleted)
  }

  if (searchQuery.value.trim()) {
    const q = searchQuery.value.trim().toLowerCase()
    list = list.filter(t =>
      t.title.toLowerCase().includes(q) ||
      (t.subject && t.subject.toLowerCase().includes(q))
    )
  }

  return list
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

const formatDeadline = (dateStr: string | null) => {
  if (!dateStr) return 'ยังไม่มีกำหนดส่ง'
  try {
    // Keep the list and edit form on one Bangkok-local representation.
    const localValue = toBangkokDateTimeLocal(dateStr)
    const [datePart, timePart] = localValue.split('T')
    if (!datePart || !timePart) return dateStr

    const d = new Date(`${datePart}T00:00:00.000Z`)
    if (Number.isNaN(d.getTime())) return dateStr
    const thaiDate = d.toLocaleDateString('th-TH', {
      timeZone: 'UTC',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
    return `${thaiDate} ${timePart}`
  } catch {
    return dateStr
  }
}

const getDeadlineStyle = (item: AssignmentTask) => {
  if (item.isCompleted) return { color: 'var(--text-muted)' }
  if (!item.deadline) return { color: 'var(--text-muted)' }
  try {
    const d = new Date(item.deadline)
    const now = new Date()
    if (d < now) return { color: 'var(--ink-rose)', fontWeight: 'bold' } // Overdue
    const diffHours = (d.getTime() - now.getTime()) / (1000 * 60 * 60)
    if (diffHours <= 24) return { color: 'var(--ink-orange)', fontWeight: 'bold' } // Due soon
  } catch {}
  return { color: 'var(--text-secondary)' }
}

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

const toggleTaskComplete = async (item: AssignmentTask) => {
  const nextState = !item.isCompleted
  item.isCompleted = nextState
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
    toastSuccess(nextState ? 'ทำเสร็จเรียบร้อย! 🎉' : 'ทำรายการต่อ')
  } catch (error: any) {
    item.isCompleted = !nextState
    console.error('Toggle task complete error:', error)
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
})
</script>
