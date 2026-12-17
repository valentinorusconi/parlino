import { useEffect, useState, useSyncExternalStore } from 'react'
import { createLearner } from './learner'

export { api } from './api'

export function useLearner() {
  const [store] = useState(createLearner)
  const learner = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
  useEffect(() => {
    const { retry } = store.getSnapshot()
    retry()
    const timer = setInterval(store.tick, 60_000)
    window.addEventListener('online', retry)
    window.addEventListener('focus', store.tick)
    return () => {
      clearInterval(timer)
      window.removeEventListener('online', retry)
      window.removeEventListener('focus', store.tick)
    }
  }, [store])
  return learner
}

export type Learner = ReturnType<typeof useLearner>
