// One source of truth for course colours, shared by the dashboard and the study-schedule page.
// Users can pick a colour per course (stored in Course.ColorHex on the backend);
// courses without one get an automatic, collision-free colour.

export const COURSE_COLOR_CHOICES = [
  { name: 'น้ำเงิน', hex: '#3b82f6' },
  { name: 'เขียว', hex: '#10b981' },
  { name: 'เหลือง', hex: '#f59e0b' },
  { name: 'ม่วง', hex: '#8b5cf6' },
  { name: 'แดง', hex: '#ef4444' },
  { name: 'เขียวน้ำทะเล', hex: '#14b8a6' },
  { name: 'ชมพู', hex: '#ec4899' },
  { name: 'เทา', hex: '#64748b' },
] as const

const AUTO_PALETTE = [
  'var(--brand)',
  'var(--ink-emerald)',
  'var(--ink-amber)',
  'var(--brand-2)',
  'var(--ink-rose)',
  'var(--ink-teal)',
]

const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/

export const isValidCourseHex = (value?: string | null): value is string =>
  typeof value === 'string' && HEX_PATTERN.test(value)

type CourseColorSource = { courseName: string; colorHex?: string | null }

/**
 * Builds a resolver: course name -> CSS colour.
 * Explicit colours win; the rest are spread over the palette in name order so
 * two different courses only share a colour once the palette is used up.
 */
export const createCourseColorResolver = (courses: CourseColorSource[]) => {
  const explicit = new Map<string, string>()
  const names = new Set<string>()

  for (const course of courses) {
    const key = course.courseName.trim()
    names.add(key)
    if (isValidCourseHex(course.colorHex) && !explicit.has(key)) {
      explicit.set(key, course.colorHex)
    }
  }

  const auto = new Map<string, string>()
  ;[...names]
    .sort((a, b) => a.localeCompare(b, 'th'))
    .forEach((name, index) => auto.set(name, AUTO_PALETTE[index % AUTO_PALETTE.length]!))

  const resolve = (name: string) => {
    const key = name.trim()
    return explicit.get(key) ?? auto.get(key) ?? AUTO_PALETTE[0]!
  }

  // The colour the user explicitly saved for this course, if any (used to preselect the picker).
  const explicitColor = (name: string) => explicit.get(name.trim()) ?? null

  return Object.assign(resolve, { explicitColor })
}
