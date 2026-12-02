import { credits, example, scenario } from '../scenario'

export const topics = ['stock', 'price', 'marketing'] as const
export type Topic = typeof topics[number]

export interface MentorContext {
  type: 'lesson' | 'result'
  title: string
  detail?: string
}

interface Message {
  role: 'learner' | 'mentor'
  text: string
}

export interface Conversation {
  id: string
  title: string
  updatedAt: number
  context?: MentorContext
  topic?: Topic
  step: number
  messages: Message[]
}

export interface MentorHistory {
  conversations: Conversation[]
}

export const scripts = {
  stock: {
    starter: 'Help me decide how much stock to buy.',
    opening: 'Each shirt costs ' + credits(scenario.unitCost) + '. A larger order gives you more shirts to sell, and it leaves less cash for your next decision. Which matters more to you right now?',
    options: ['Keep some cash available', 'Have more shirts to sell'],
    followUps: [
      'Keeping cash gives you room to adapt. What is one cost you want to be able to cover after placing the order?',
      'More stock gives you room to meet demand. What makes you think customers will buy the extra shirts?',
    ],
    next: ['Compare two order sizes', 'Look for evidence of demand'],
    close: 'Write down one assumption before your next order. Then compare the results of your decision with that assumption.',
  },
  price: {
    starter: 'Help me think about my selling price.',
    opening: 'At ' + credits(scenario.referencePrice) + ' and zero marketing, the model’s potential demand is ' + scenario.referenceDemand + ' shirts. How would you like to use that reference point?',
    options: ['Try a lower price', 'Try a higher price'],
    followUps: [
      'A lower price can attract more buyers while reducing the margin per shirt. How could you check whether the extra sales cover that difference?',
      'A higher price can improve your margin on each shirt sold. How could you test what happens if fewer people buy?',
    ],
    next: ['Compare profit at two prices', 'Keep stock and marketing fixed'],
    close: 'Use the pricing comparison with the same stock and budget. Choose the outcome you want to measure before you test a different price.',
  },
  marketing: {
    starter: 'Was my marketing spend worthwhile?',
    opening: 'Extra sales need to earn enough margin to cover the budget. In the example, ' + credits(example.marketing) + ' buys extra potential demand. What would you compare first?',
    options: ['Compare with zero spend', 'Check whether I sold out'],
    followUps: [
      'A zero-spend session gives you a comparison. If you hold price and stock steady, which figure would tell you whether spending helped?',
      'If you sell out at both budgets, extra demand cannot turn into extra sales. What would you measure in a session with more stock or less spend?',
    ],
    next: ['Compare session profit', 'Test a smaller marketing budget'],
    close: 'Try one small budget change while holding price and stock steady. After the session, compare the profit and note what you would test with real customers.',
  },
}

export function newConversation(context?: MentorContext): Conversation {
  return {
    id: crypto.randomUUID(),
    title: context?.title ?? 'New conversation',
    context,
    step: 0,
    messages: [],
    updatedAt: Date.now(),
  }
}

function normalise(input: string) {
  return input.trim().toLowerCase().replace(/[?.!]$/, '').replace(/\s+/g, ' ')
}

export function replyTo(conversation: Conversation, input: string, now: number): Conversation {
  const message = input.trim()
  if (!message) return conversation
  const typed = normalise(message)
  const topic = topics.find((key) => normalise(scripts[key].starter) === typed)
  let reply = 'This demo has a limited set of replies. Choose a stock, selling price or marketing starter, or use one of the follow-up prompts.'
  let activeTopic = conversation.topic
  let step = conversation.step
  let title = conversation.title

  if (topic) {
    activeTopic = topic
    title = scripts[topic].starter
    step = 1
    reply = scripts[topic].opening
  } else if (activeTopic) {
    const script = scripts[activeTopic]
    const option = script.options.findIndex((item) => normalise(item) === typed)
    if (step === 1 && option >= 0) {
      reply = script.followUps[option]
      step = 2
    } else if (step === 2 && script.next.some((item) => normalise(item) === typed)) {
      reply = script.close
      step = 3
    }
  }

  return {
    ...conversation, title, topic: activeTopic, step, updatedAt: now,
    messages: [...conversation.messages, { role: 'learner', text: message }, { role: 'mentor', text: reply }],
  }
}

export function suggestions(conversation: Pick<Conversation, 'topic' | 'step'>, suggested?: Topic) {
  const script = conversation.topic ? scripts[conversation.topic] : undefined
  if (script && conversation.step === 1) return script.options
  if (script && conversation.step === 2) return script.next
  const starters = topics.map((topic) => scripts[topic].starter)
  return suggested
    ? [scripts[suggested].starter, ...starters.filter((starter) => starter !== scripts[suggested].starter)]
    : starters
}
