import { describe, expect, it } from 'vitest'
import { newConversation, replyTo, scripts, suggestions, topics } from '../src/mentor/scripts'

describe('scripted mentor', () => {
  it.each(topics)('supports a full %s conversation and keeps the supplied context', (topic) => {
    const context = { type: 'lesson' as const, title: 'Worked example' }
    const starter = replyTo(newConversation(context), scripts[topic].starter, 1)
    expect(starter.topic).toBe(topic)
    expect(starter.context).toEqual(context)
    const followed = replyTo(starter, suggestions(starter)[0], 2)
    expect(followed.messages.at(-1)?.text).toBe(scripts[topic].followUps[0])
    const finished = replyTo(followed, suggestions(followed)[0], 3)
    expect(finished.messages.at(-1)?.text).toBe(scripts[topic].close)
    expect(finished.messages).toHaveLength(6)
  })

  it('explains the fallback and retains the supported follow-ups', () => {
    const started = replyTo(newConversation(), scripts.stock.starter, 1)
    const fallback = replyTo(started, 'Can you do my tax return?', 2)
    expect(fallback.messages.at(-1)?.text).toContain('limited set of replies')
    expect(suggestions(fallback)).toEqual(scripts.stock.options)
  })
})
