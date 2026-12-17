export interface Line {
  it: string
  de: string
}

export interface Reply extends Line {
  id: string
  next: string | Line
  variants: string[]
}

export interface Turn extends Line {
  task: string
  hint: string
  options: (Reply | (Line & { id: 'retry'; reason: string }))[]
}

export interface Scenario {
  id: 'cafe' | 'market' | 'station' | 'hotel' | 'directions' | 'plans'
  title: string
  goal: string
  length: number
  turns: Record<string, Turn>
}

export interface Session {
  scenario: Scenario
  // A turn ID expects an answer. A final line from Pino closes the conversation.
  step: string | Line
  history: { step: string; said: string; reply: Reply; firstTry: boolean }[]
  mistake?: { id?: string; reason: string; submitted: string }
}

export function begin(scenario: Scenario): Session {
  return { scenario, step: 'start', history: [] }
}

// Accept a missing accent, keyboard punctuation and optional polite endings.
// Match the whole sentence: "non vorrei un caffè" is not a coffee order.
function normalize(text: string) {
  const sentence = text.toLowerCase()
    .normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/['’‘`´]/g, '')
    .replace(/[.,!?;:…"“”«»]/g, ' ')
    .trim().replace(/\s+/g, ' ')
    .replace(/^(?:buongiorno|buonasera|salve|ciao) /, '')
  if (sentence === 'mille grazie') return 'grazie mille'
  return sentence.replace(/ (?:per favore|per piacere|grazie(?: mille)?)$/, '')
}

export function answer(session: Session, text: string): Session {
  const { scenario, step, history } = session
  if (typeof step !== 'string') return session
  const turn = scenario.turns[step]
  const input = normalize(text)
  const reply = turn.options.find(option =>
    normalize(option.it) === input ||
    ('variants' in option && option.variants.some(variant => normalize(variant) === input))
  )
  if (!reply || 'reason' in reply) {
    const reason = reply?.reason ?? 'Diesen Satz kenne ich hier noch nicht.'
    return { ...session, mistake: { id: reply?.id, reason, submitted: text } }
  }
  return {
    scenario,
    step: reply.next,
    history: [...history, { step, said: text.trim(), reply, firstTry: !session.mistake }],
  }
}

export function score({ history }: Session) {
  return { correct: history.filter(item => item.firstTry).length, total: history.length }
}
