import { findLesson } from './content'
import type { Lesson } from './content'

interface LessonRecord {
  reflection?: string
  completedAt?: number
}

export interface Learning {
  lastLesson?: string
  visited: string[]
  lessons: Record<string, LessonRecord>
}

export function newLearning(): Learning {
  return { visited: [], lessons: {} }
}

export function visitLesson(state: Learning, id: string): Learning {
  if (!findLesson(id) || state.lastLesson === id) return state
  const visited = state.visited.includes(id) ? state.visited : [...state.visited, id]
  return { ...state, lastLesson: id, visited }
}

export function saveReflection(state: Learning, id: string, reflection: string): Learning {
  return { ...state, lessons: { ...state.lessons, [id]: { ...state.lessons[id], reflection } } }
}

export function completeLesson(state: Learning, id: string, now: number): Learning {
  const lesson = findLesson(id)
  const record = state.lessons[id]
  if (!lesson || record?.completedAt !== undefined) return state
  if (lesson.activity.required && !record?.reflection?.trim()) {
    throw new Error('Write a response to complete this lesson.')
  }
  return { ...state, lessons: { ...state.lessons, [id]: { ...record, completedAt: now } } }
}

export function getProgress(state: Learning, required: Lesson[]) {
  const timestamps = required
    .map(({ id }) => state.lessons[id]?.completedAt)
    .filter((time): time is number => time !== undefined)

  return {
    count: timestamps.length,
    total: required.length,
    completedAt: timestamps.length === required.length && timestamps.length
      ? Math.max(...timestamps) : undefined,
  }
}
