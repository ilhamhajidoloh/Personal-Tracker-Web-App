export type AppModuleId = 'cashflow' | 'study-schedule' | 'todos' | 'tasks' | 'events' | 'notes'

export type AppModuleMeta = {
  id: AppModuleId
  label: string
  shortLabel: string
  icon: string
  description: string
  path: string
  badgeColor: string
  defaultEnabled: boolean
}

export const ALL_APP_MODULES: AppModuleMeta[] = [
  {
    id: 'cashflow',
    label: 'การเงิน & รายรับ-รายจ่าย',
    shortLabel: 'การเงิน',
    icon: '💸',
    description: 'บันทึกรายรับ-รายจ่าย ติดตามกระแสเงินสด สรุปงบ และเตือนรายจ่ายประจำ',
    path: '/cashflow',
    badgeColor: 'emerald',
    defaultEnabled: true,
  },
  {
    id: 'study-schedule',
    label: 'ตารางเรียน & คาบเรียน',
    shortLabel: 'ตารางเรียน',
    icon: '📅',
    description: 'ตารางเรียนรายสัปดาห์ นับถอยหลังคาบเรียน และแจ้งเตือนห้องเรียน',
    path: '/study-schedule',
    badgeColor: 'blue',
    defaultEnabled: true,
  },
  {
    id: 'todos',
    label: 'To-do List',
    shortLabel: 'To-do List',
    icon: '✅',
    description: 'เช็คลิสต์สิ่งที่ต้องทำประจำวัน จัดลำดับความสำคัญ และติดตามงานที่เสร็จ',
    path: '/todos',
    badgeColor: 'amber',
    defaultEnabled: true,
  },
  {
    id: 'tasks',
    label: 'จัดการงาน & โปรเจกต์ (Tasks)',
    shortLabel: 'งาน',
    icon: '📋',
    description: 'กระดาน Kanban ติดตามสถานะงาน กำหนดส่ง และความคืบหน้าของงาน',
    path: '/tasks',
    badgeColor: 'purple',
    defaultEnabled: true,
  },
  {
    id: 'events',
    label: 'กิจกรรม & นัดหมาย (Events)',
    shortLabel: 'กิจกรรม',
    icon: '🎉',
    description: 'ปฏิทินกิจกรรม นัดหมายสำคัญ และนับถอยหลังสู่เหตุการณ์สำคัญ',
    path: '/events',
    badgeColor: 'rose',
    defaultEnabled: true,
  },
  {
    id: 'notes',
    label: 'Note & การแจ้งเตือน',
    shortLabel: 'Note',
    icon: '🔔',
    description: 'บันทึกช่วยจำแบบอิสระ พร้อมกำหนดวันและเวลาให้ระบบแจ้งเตือนได้',
    path: '/notes',
    badgeColor: 'sky',
    defaultEnabled: true,
  },
]

const DEFAULT_MODULE_IDS: AppModuleId[] = ALL_APP_MODULES.map((m) => m.id)

const enabledModulesState = ref<AppModuleId[]>([...DEFAULT_MODULE_IDS])
const isInitialized = ref(false)
const isSyncingWithDb = ref(false)
const activeUserId = ref<string | null>(null)
const syncedUserId = ref<string | null>(null)
let inFlightSyncPromise: Promise<void> | null = null
let watcherUserIdTracker: string | null | undefined = undefined

export const getStorageKey = (userId: string) => `mylife_enabled_modules_${userId}`

export const getValidModuleIds = (modules: unknown): AppModuleId[] => {
  if (!Array.isArray(modules)) return []
  return modules.filter((id): id is AppModuleId =>
    typeof id === 'string' && DEFAULT_MODULE_IDS.includes(id as AppModuleId)
  )
}

export const useUserModules = () => {
  const { currentUser } = useAuth()
  const { apiFetch } = useBackendApi()

  const syncFromBackend = async () => {
    const userId = currentUser.value?.userId ?? null
    const token = currentUser.value?.token
    if (!userId || !token) return
    if (inFlightSyncPromise) return inFlightSyncPromise

    inFlightSyncPromise = (async () => {
      try {
        isSyncingWithDb.value = true
        const res = await apiFetch<{ enabledModules?: string; modules?: AppModuleId[] }>('/api/Auth/modules')

        // Ignore response if user logged out or switched accounts while request was in flight
        if ((currentUser.value?.userId ?? null) !== userId) return

        let modules: AppModuleId[] = []
        if (Array.isArray(res?.modules) && res.modules.length > 0) {
          modules = getValidModuleIds(res.modules)
        } else if (typeof res?.enabledModules === 'string') {
          modules = getValidModuleIds(res.enabledModules.split(','))
        }

        syncedUserId.value = userId
        if (modules.length > 0) {
          enabledModulesState.value = modules
          activeUserId.value = userId
          isInitialized.value = true
          if (typeof window !== 'undefined') {
            localStorage.setItem(getStorageKey(userId), JSON.stringify(modules))
          }
        }
      } catch (e) {
        // Mark as attempted for this userId so failed/CORS requests do not retry in a loop
        syncedUserId.value = userId
        console.warn('[useUserModules] Background sync from DB skipped or failed:', e)
      } finally {
        isSyncingWithDb.value = false
        inFlightSyncPromise = null
      }
    })()

    return inFlightSyncPromise
  }

  const initModules = () => {
    if (typeof window === 'undefined') return
    const userId = currentUser.value?.userId ?? null

    // Module preferences belong to an authenticated account only. In particular,
    // do not use a shared fallback key: that would leak one account's choice to
    // the next account that signs in on the same browser.
    if (!userId) {
      if (activeUserId.value !== null || isInitialized.value) {
        activeUserId.value = null
        syncedUserId.value = null
        enabledModulesState.value = [...DEFAULT_MODULE_IDS]
        isInitialized.value = false
      }
      return
    }

    if (isInitialized.value && activeUserId.value === userId) {
      if (syncedUserId.value !== userId) {
        syncFromBackend()
      }
      return
    }

    try {
      const stored = localStorage.getItem(getStorageKey(userId))
      if (stored) {
        const modules = getValidModuleIds(JSON.parse(stored))
        if (modules.length > 0) {
          enabledModulesState.value = modules
          activeUserId.value = userId
          isInitialized.value = true
          if (syncedUserId.value !== userId) {
            syncFromBackend()
          }
          return
        }
      }
      enabledModulesState.value = [...DEFAULT_MODULE_IDS]
      activeUserId.value = userId
      isInitialized.value = true
      if (syncedUserId.value !== userId) {
        syncFromBackend()
      }
    } catch (e) {
      console.error('Failed to parse saved modules:', e)
      enabledModulesState.value = [...DEFAULT_MODULE_IDS]
      activeUserId.value = userId
      isInitialized.value = true
      if (syncedUserId.value !== userId) {
        syncFromBackend()
      }
    }
  }

  const saveModules = (modules: AppModuleId[]): boolean => {
    const userId = currentUser.value?.userId
    if (typeof window === 'undefined' || !userId) return false

    try {
      const validModules = getValidModuleIds(modules)
      if (validModules.length === 0) return false

      // 1. Immediately persist to localStorage for instant UI feedback
      localStorage.setItem(getStorageKey(userId), JSON.stringify(validModules))
      enabledModulesState.value = validModules
      activeUserId.value = userId
      isInitialized.value = true

      // 2. Persist directly to backend database (Oracle DB)
      apiFetch('/api/Auth/modules', {
        method: 'PUT',
        body: {
          modules: validModules,
          enabledModules: validModules.join(','),
        },
      }).catch((err) => {
        console.error('[useUserModules] Failed to persist modules to DB:', err)
      })

      return true
    } catch (e) {
      console.error('Failed to save modules to localStorage:', e)
      return false
    }
  }

  // Keep isModuleEnabled pure (no state mutations) because it is called inside
  // computed() and template expressions; mutating refs here causes render loops.
  const isModuleEnabled = (id: AppModuleId): boolean => {
    return enabledModulesState.value.includes(id)
  }

  const toggleModule = (id: AppModuleId): boolean => {
    const current = [...enabledModulesState.value]
    const idx = current.indexOf(id)
    if (idx >= 0) {
      // Must keep at least 1 module enabled
      if (current.length <= 1) {
        return false
      }
      current.splice(idx, 1)
    } else {
      current.push(id)
    }
    return saveModules(current)
  }

  const enableModule = (id: AppModuleId) => {
    if (!enabledModulesState.value.includes(id)) {
      return saveModules([...enabledModulesState.value, id])
    }
    return true
  }

  const disableModule = (id: AppModuleId): boolean => {
    if (enabledModulesState.value.length <= 1) {
      return false
    }
    return saveModules(enabledModulesState.value.filter((m) => m !== id))
  }

  const setModules = (modules: AppModuleId[]) => {
    if (modules.length === 0) {
      return saveModules([...DEFAULT_MODULE_IDS])
    } else {
      return saveModules(modules)
    }
  }

  const enableAllModules = () => {
    return saveModules([...DEFAULT_MODULE_IDS])
  }

  // Watch user change once to reload user-specific preferences
  if (typeof window !== 'undefined') {
    watch(
      () => currentUser.value?.userId ?? null,
      (newUserId) => {
        if (watcherUserIdTracker === newUserId && isInitialized.value) return
        watcherUserIdTracker = newUserId
        initModules()
      },
      { immediate: true }
    )
  }

  return {
    allModules: ALL_APP_MODULES,
    enabledModules: readonly(enabledModulesState),
    isSyncingWithDb: readonly(isSyncingWithDb),
    isModuleEnabled,
    toggleModule,
    enableModule,
    disableModule,
    setModules,
    enableAllModules,
    initModules,
    syncFromBackend,
  }
}
