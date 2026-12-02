import { MessageCircle, Plus, Send, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { htmlPreview } from '../app/environment'
import type { FormEvent } from 'react'
import { Heading, Issue } from '../app/ui'
import type { Update } from '../app/state'
import { newConversation, replyTo, suggestions } from './scripts'
import type { MentorContext, MentorHistory, Topic } from './scripts'
import { shortDate } from '../scenario'

interface Props {
  history: MentorHistory
  update: Update<'mentor'>
  selectedId?: string
  context?: MentorContext
  suggested?: Topic
  missingContext: boolean
  input: string
  changeInput: (text: string) => void
}

export default function Mentor({ history, update, selectedId, context, suggested, missingContext, input, changeInput }: Props) {
  const current = history.conversations.find(({ id }) => id === selectedId)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState<string>()
  const detail = current?.context ?? context
  const prompts = suggestions(current ?? { step: 0 }, suggested)
  const messages = current?.messages ?? []

  async function send(content: string) {
    if (!content.trim() || pending) return
    setPending(true)
    setError('')
    const origin = location.hash
    const seed = current ?? newConversation(context)
    try {
      await update((stored) => {
        const source = current ? stored.conversations.find(({ id }) => id === seed.id) : seed
        if (!source) throw new Error('The conversation was deleted.')
        const next = replyTo(source, content, Date.now())
        return { conversations: [next, ...stored.conversations.filter(({ id }) => id !== next.id)] }
      })
      changeInput('')
      if (!current && location.hash === origin) location.hash = '#/mentor/chat/' + seed.id
    } catch {
      setError('Your message could not be saved. Check conversation history or try sending it again.')
      changeInput(content)
    } finally {
      setPending(false)
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    void send(input)
  }

  async function remove(id: string) {
    setError('')
    try {
      await update((stored) => ({ conversations: stored.conversations.filter((item) => item.id !== id) }))
      setConfirmDelete(undefined)
      if (id === selectedId) location.hash = '#/mentor'
    } catch {
      setError('The conversation could not be deleted. Try again.')
    }
  }

  return <>
    <Heading title="Business Mentor — AI chat demo">
      Explore a decision about stock, selling price or marketing.
    </Heading>
    <div className="disclosure">
      <MessageCircle size={21} aria-hidden="true" />
      <div><strong>This demo uses scripted responses. No live AI is connected.</strong>
        <p>The intended mentor is an AI chatbot. These replies support learning. {htmlPreview
          ? 'Conversations are kept for this preview session.'
          : 'Your conversations stay in this browser on this device.'}</p></div>
    </div>
    <div className="mentor-grid">
      <section className="card chat" aria-labelledby="chat-title">
        <header className="section-heading">
          <h2 id="chat-title">Conversation</h2>
          <a className="button button-secondary" href="#/mentor" onClick={() => {
            setError('')
            changeInput('')
          }}><Plus size={17} aria-hidden="true" /> New Conversation</a>
        </header>
        {detail && <aside className="context">
          <strong>{detail.type === 'lesson' ? 'Lesson' : 'Simulation result'} · {detail.title}</strong>
          {detail.detail && <p>{detail.detail}</p>}
        </aside>}
        {missingContext && <Issue>The linked context is unavailable. You can still use any conversation starter.</Issue>}
        {selectedId && !current && <Issue>This saved conversation is unavailable. Start a new conversation below.</Issue>}
        {messages.length > 0 ? <ol className="chat-log" aria-label="Chat messages" aria-live="polite">
          {messages.map((message, index) => <li key={index} className={'message ' + message.role}>
            <strong>{message.role === 'mentor' ? 'Business Mentor' : 'You'}</strong>
            <p>{message.text}</p>
          </li>)}
        </ol> : <p className="chat-empty">Choose a conversation starter to see how the demo works.</p>}
        <ul className="prompts" aria-label={messages.length ? 'Suggested replies' : 'Conversation starters'}>
          {prompts.map((prompt) => <li key={prompt}>
            <button type="button" disabled={pending} onClick={() => void send(prompt)}>{prompt}</button>
          </li>)}
        </ul>
        {error && <Issue>{error}</Issue>}
        <form onSubmit={submit} className="composer">
          <label htmlFor="mentor-message">Your message</label>
          <div className="composer-field">
            <textarea id="mentor-message" value={input} rows={2} maxLength={1200} readOnly={pending}
              placeholder="Type a message…" onChange={(event) => changeInput(event.currentTarget.value)} />
            <button className="button button-primary" disabled={pending || !input.trim()}>Send <Send size={17} aria-hidden="true" /></button>
          </div>
          <span role="status" className="muted">{pending ? 'Saving conversation…' : ''}</span>
        </form>
      </section>
      <aside className="card mentor-history" aria-labelledby="conversations-title">
        <h2 id="conversations-title">Saved conversations</h2>
        {history.conversations.length === 0 ? <p className="muted">Your conversations will appear here after you send a message.</p> :
          <ul className="conversation-list">{history.conversations.map((item) => <li key={item.id}>
            <div className="conversation-row">
              <a href={'#/mentor/chat/' + item.id} aria-current={item.id === selectedId ? 'page' : undefined}>
                <strong>{item.title}</strong><small>{shortDate(item.updatedAt)}</small>
              </a>
              <button type="button" className="icon-button" aria-label={'Delete conversation ' + item.title}
                onClick={() => setConfirmDelete(item.id)}><Trash2 size={17} aria-hidden="true" /></button>
            </div>
            {confirmDelete === item.id && <div className="delete-confirm">
              <p>Delete this conversation?</p>
              <div className="button-row">
                <button type="button" className="quiet-button" onClick={() => setConfirmDelete(undefined)}>Cancel</button>
                <button type="button" className="button button-danger" onClick={() => void remove(item.id)}>Delete</button>
              </div>
            </div>}
          </li>)}</ul>}
      </aside>
    </div>
  </>
}
