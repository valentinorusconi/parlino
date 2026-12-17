import { useState } from 'react'
import { Flag } from 'lucide-react'
import { repository } from './config'
import { errorText } from './i18n'
import { cleanReport, reasons, sendReport, type Reason } from './outbox'
import { answer, type Task } from './study'
import { Dialog, useApp } from './ui'

export function Report({ task, answer: given }: { task: Task; answer: string }) {
  const { open, toast, course, t } = useApp()
  const [reason, setReason] = useState<Reason>(given ? 'accept' : 'translation')
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const prompt = task.kind === 'gap' ? task.prompt ?? '' : ['bank', 'type', 'image'].includes(task.kind) ? task.meaning : task.phrase
  const entry = cleanReport({
    course: course.id, exercise: task.key, reason, prompt, expected: answer(task), answer: given, comment,
  })
  const issue = repository && `${repository}/issues/new?${new URLSearchParams({
    title: `[${course.id}] ${task.key}: ${t.report.reasons[reason]}`,
    body: `Course: ${entry.course}\nExercise: ${entry.exercise}\nPrompt: ${entry.prompt}\nExpected: ${entry.expected}\nAnswer: ${entry.answer}\n\n${entry.comment}`,
  })}`
  return <Dialog title={t.report.title} close={() => open(null)}>
    <form className="group" onSubmit={async e => {
      e.preventDefault()
      setBusy(true)
      setError('')
      try {
        toast(await sendReport(entry) ? t.report.thanks : t.report.queued)
        open(null)
      } catch (error) {
        // The server refused this report; sending it again wouldn't help.
        setError(errorText(t, error))
        setBusy(false)
      }
    }}>
      <fieldset className="group report-reasons">
        <legend>{t.report.question}</legend>
        {reasons.map(id => <label key={id} className="answer-option">
          <input type="radio" name="reason" value={id} checked={reason === id} onChange={() => setReason(id)}/>
          {t.report.reasons[id]}
        </label>)}
      </fieldset>
      <label className="field">{t.report.comment}
        <textarea className="writing" rows={3} maxLength={1000} value={comment} onChange={e => setComment(e.target.value)}/>
      </label>
      {error && <p role="alert" className="alert">{error}</p>}
      <button className="primary" disabled={busy}><Flag size={18}/>{t.common.send}</button>
      {issue && <a className="link center" href={issue} target="_blank" rel="noopener">{t.report.github}</a>}
    </form>
  </Dialog>
}
