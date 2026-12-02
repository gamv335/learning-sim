import { describe, expect, it } from 'vitest'
import { completeLesson, getProgress, newLearning, saveReflection, visitLesson } from '../src/learn/progress'
import { courses, lessons } from '../src/learn/content'

describe('learning records', () => {
  it('gates completion on a required reflection and keeps the first timestamp', () => {
    const lesson = lessons.find((item) => item.activity.required)!
    const visited = visitLesson(newLearning(), lesson.id)
    expect(visited.lastLesson).toBe(lesson.id)
    expect(() => completeLesson(visited, lesson.id, 100)).toThrow(/response/i)
    const drafted = saveReflection(visited, lesson.id, '   ')
    expect(() => completeLesson(drafted, lesson.id, 100)).toThrow(/response/i)
    const answered = saveReflection(drafted, lesson.id, 'I would keep some cash for marketing.')
    const complete = completeLesson(answered, lesson.id, 100)
    expect(completeLesson(complete, lesson.id, 200)).toBe(complete)
    expect(complete.lessons[lesson.id]).toMatchObject({ completedAt: 100 })
    expect(getProgress(complete, lessons)).toEqual({ count: 1, total: 6, completedAt: undefined })
  })

  it('derives course and path dates from the final required lesson', () => {
    let learning = newLearning()
    for (const [index, lesson] of lessons.entries()) {
      learning = saveReflection(learning, lesson.id, 'My decision and reasoning')
      learning = completeLesson(learning, lesson.id, index + 1)
    }
    expect(getProgress(learning, courses[0].lessons)).toEqual({ count: 2, total: 2, completedAt: 2 })
    expect(getProgress(learning, lessons)).toEqual({ count: 6, total: 6, completedAt: 6 })
  })
})
