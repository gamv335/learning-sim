import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronRight, Clock3, FlaskConical, MessageCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { htmlPreview } from '../app/environment'
import { ActionLink, Heading, Issue, ProgressBar, Reflection } from '../app/ui'
import type { Drafts, Update } from '../app/state'
import { shortDate } from '../scenario'
import { courses, lessons, pathTitle } from './content'
import type { Lesson } from './content'
import { completeLesson, getProgress, saveReflection, visitLesson } from './progress'
import type { Learning } from './progress'

function LessonList({ items, learning }: { items: Lesson[]; learning: Learning }) {
  return <ul className="lesson-list">
    {items.map((lesson) => {
      const done = learning.lessons[lesson.id]?.completedAt !== undefined
      return <li key={lesson.id}>
        <a href={'#/learn/lesson/' + lesson.id}>
          <span className="tile-icon">{done ? <Check size={18} aria-hidden="true" /> : <BookOpen size={18} aria-hidden="true" />}</span>
          <span><strong>{lesson.title}</strong><small>{done ? 'Completed' : lesson.minutes + ' min'}</small></span>
          <ChevronRight size={19} aria-hidden="true" className="row-end" />
        </a>
      </li>
    })}
  </ul>
}

function LessonPage({ lesson, learning, update, drafts }: {
  lesson: Lesson; learning: Learning; update: Update<'learning'>; drafts: Drafts
}) {
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const record = learning.lessons[lesson.id]
  const draftKey = 'lesson/' + lesson.id
  const draft = drafts.get(draftKey, record?.reflection)
  const lessonIndex = lessons.findIndex((item) => item.id === lesson.id)
  const previous = lessons[lessonIndex - 1]
  const next = lessons[lessonIndex + 1]
  const course = courses.find((course) => course.lessons.includes(lesson))!
  const done = record?.completedAt !== undefined

  useEffect(() => {
    void update((state) => visitLesson(state, lesson.id)).catch(() => {
      setError('Your resume position could not be saved. You can still read this lesson.')
    })
  }, [lesson.id, update])

  async function complete() {
    setSaving(true)
    setError('')
    try {
      await update((state) => completeLesson(state, lesson.id, Date.now()))
    } catch (cause) {
      setError(cause instanceof Error && cause.message === 'Write a response to complete this lesson.'
        ? cause.message : 'The completion could not be saved. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return <div className="reading-column">
    <a className="back-link" href={'#/learn/course/' + course.id}><ArrowLeft size={17} aria-hidden="true" />{course.title}</a>
    <Heading title={lesson.title}>
      <Clock3 size={17} aria-hidden="true" /> {lesson.minutes} min{done && ' · Completed ' + shortDate(record.completedAt!)}
    </Heading>
    <article className="card lesson-body">
      {lesson.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      <aside className="example">
        <h2><FlaskConical size={19} aria-hidden="true" /> Worked example</h2>
        <p>{lesson.example}</p>
        <small>Illustrative figures for practice. Your simulated business keeps its own balances.</small>
      </aside>
      <h2>{lesson.activity.required ? 'Required reflection' : 'Optional reflection'}</h2>
      <Reflection id={'reflection-' + lesson.id} label={lesson.activity.label} draft={draft}
        onChange={(text) => {
          void drafts.save(draftKey, text, () => update((state) => saveReflection(state, lesson.id, text)))
        }} />
      {error && <Issue>{error}</Issue>}
      {done ? <p className="status-line success"><Check size={19} aria-hidden="true" /> Lesson complete</p>
        : <button type="button" className="button button-primary" onClick={() => void complete()}
          disabled={saving || draft.status === 'Saving…' || Boolean(draft.retry) || (lesson.activity.required && !draft.value.trim())}>
          <Check size={18} aria-hidden="true" /> Mark lesson complete
        </button>}
    </article>
    <div className="lesson-connections">
      <a className="button button-secondary" href="#/simulate"><FlaskConical size={17} aria-hidden="true" /> Try it in Simulate</a>
      <a className="button button-secondary" href={'#/mentor/lesson/' + lesson.id}>
        <MessageCircle size={17} aria-hidden="true" /> Discuss with Business Mentor
      </a>
    </div>
    <nav className="lesson-pagination" aria-label="Lesson sequence">
      {previous ? <a className="button button-secondary" href={'#/learn/lesson/' + previous.id}><ArrowLeft size={17} aria-hidden="true" /> Previous</a>
        : <span />}
      <a className="button button-secondary" href={next ? '#/learn/lesson/' + next.id : '#/learn'}>
        {next ? 'Next' : 'Back to learning path'} <ArrowRight size={17} aria-hidden="true" />
      </a>
    </nav>
  </div>
}

export default function Learn({ segments, learning, update, drafts, offlineReady }: {
  segments: string[]; learning: Learning; update: Update<'learning'>; drafts: Drafts; offlineReady: boolean
}) {
  const [view, id] = segments
  const lesson = view === 'lesson' ? lessons.find((item) => item.id === id) : undefined
  const course = view === 'course' ? courses.find((item) => item.id === id) : undefined
  if (lesson) return <LessonPage key={lesson.id} {...{ lesson, learning, update, drafts }} />

  if (course) {
    const progress = getProgress(learning, course.lessons)
    return <div className="reading-column">
      <a className="back-link" href="#/learn"><ArrowLeft size={17} aria-hidden="true" /> Learning path</a>
      <Heading title={course.title}>{course.summary}</Heading>
      <section className="card info-card" aria-label="Course progress">
        <p>{progress.completedAt !== undefined ? 'Completed ' + shortDate(progress.completedAt) : progress.count + ' of ' + progress.total + ' lessons complete'}</p>
        <ProgressBar {...progress} label="Course progress" />
      </section>
      <LessonList items={course.lessons} learning={learning} />
    </div>
  }

  const progress = getProgress(learning, lessons)
  return <>
    <Heading eyebrow="Learn" title={pathTitle}>Three short courses to help you make your first business decisions.</Heading>
    {view && <Issue>This lesson or course is unavailable. Choose a course below.</Issue>}
    <section className="card info-card" aria-label="Learning path progress">
      <div className="info-heading">
        <strong>{progress.count} of {progress.total} lessons complete</strong>
        {!htmlPreview && <a href="#/offline" className="text-action">{offlineReady ? 'Available offline' : 'Offline availability'} <ArrowRight size={16} aria-hidden="true" /></a>}
      </div>
      <ProgressBar {...progress} label="Learning path progress" />
    </section>
    <div className="path-list">
      {courses.map((item) => <section key={item.id} className="card path-course">
        <div className="section-heading">
          <h2><a href={'#/learn/course/' + item.id}>{item.title}</a></h2>
          <ActionLink href={'#/learn/course/' + item.id} secondary>View course</ActionLink>
        </div>
        <p>{item.summary}</p>
        <LessonList items={item.lessons} learning={learning} />
      </section>)}
    </div>
  </>
}
