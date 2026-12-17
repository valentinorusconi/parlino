import type { Language, UiLanguage } from '../lang'
import type { Course } from './types'

// Every directory named `<from>-<to>` with an index.ts is a course.
const modules = import.meta.glob<{ course: Course }>('./*-*/index.ts')

export const courseIds = Object.keys(modules).map(path => path.split('/')[1]).sort()

export function languages(id: string) {
  const [from, to] = id.split('-') as [UiLanguage, Language]
  return { from, to }
}

const loading = new Map<string, Promise<Course>>()
export function loadCourse(id: string): Promise<Course> {
  const load = modules[`./${id}/index.ts`]
  if (!load) return Promise.reject(new Error(`Unknown course ${id}`))
  let course = loading.get(id)
  if (!course) {
    const request = load().then(module => module.course)
    loading.set(id, course = request)
    // React's `use` reads a settled promise synchronously from these fields.
    request.then(value => Object.assign(request, { status: 'fulfilled', value }), () => {
      // Allow a retry after an offline or interrupted chunk download.
      loading.delete(id)
    })
  }
  return course
}
