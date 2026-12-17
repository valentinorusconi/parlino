import { courseOf, quests, type CourseProgress, type Progress } from '../progress'

// Keep additions from either device and respect removals (favorites, corrected mistakes).
function ids(base: string[], local: string[], remote: string[]) {
  const before = new Set(base)
  const mine = new Set(local)
  return [...new Set([
    ...remote.filter(id => !before.has(id) || mine.has(id)),
    ...local.filter(id => !before.has(id)),
  ])]
}

function duplicate(base: string[], local: string[], remote: string[]) {
  const both = new Set(remote)
  for (const id of base) both.delete(id)
  return local.filter(id => both.has(id))
}

const total = (base: number, local: number, remote: number) => Math.max(0, remote + (local - base))
const edited = <T>(base: T, local: T, remote: T) => local === base ? remote : local

function mergeCourse(base: CourseProgress, local: CourseProgress, remote: CourseProgress): CourseProgress {
  const reviewed = Object.entries(local.review).filter(([id, entry]) =>
    base.review[id]?.level !== entry.level || base.review[id].due !== entry.due)
  return {
    review: { ...remote.review, ...Object.fromEntries(reviewed) },
    done: ids(base.done, local.done, remote.done),
    mastered: ids(base.mastered, local.mastered, remote.mastered),
    chests: ids(base.chests, local.chests, remote.chests),
    mistakes: ids(base.mistakes, local.mistakes, remote.mistakes),
    favorites: ids(base.favorites, local.favorites, remote.favorites),
  }
}

// Apply changes since the last acknowledged revision, not entire snapshots.
export function mergeProgress(base: Progress, local: Progress, remote: Progress): Progress {
  const days = { ...remote.days }
  const courses = [...new Set([...Object.keys(local.courses), ...Object.keys(remote.courses)])]
  // Chests and quests only pay once (see progress.ts).
  let paidTwice = 0
  let pathBonus = 0
  for (const id of courses) {
    const [b, l, r] = [courseOf(base, id), courseOf(local, id), courseOf(remote, id)]
    paidTwice += duplicate(b.chests, l.chests, r.chests).length * 25
    // Placement also unlocks done IDs, but doesn't award path gems.
    pathBonus += duplicate(b.done, l.done, r.done).length * 5
  }
  for (const [key, l] of Object.entries(local.days)) {
    const r = remote.days[key]
    if (!r) {
      days[key] = l
      continue
    }
    const b = base.days[key]
    const claimed = b?.claimed ?? []
    for (const id of duplicate(claimed, l.claimed, r.claimed)) {
      paidTwice += quests.find(q => q.id === id)?.reward ?? 0
    }
    days[key] = {
      xp: total(b?.xp ?? 0, l.xp, r.xp),
      correct: total(b?.correct ?? 0, l.correct, r.correct),
      lessons: total(b?.lessons ?? 0, l.lessons, r.lessons),
      perfect: total(b?.perfect ?? 0, l.perfect, r.perfect),
      seconds: total(b?.seconds ?? 0, l.seconds, r.seconds),
      claimed: ids(claimed, l.claimed, r.claimed),
    }
  }
  // Only subtract an overlapping path bonus up to the remaining gain on both devices.
  const commonGain = Math.min(local.gems, remote.gems) - base.gems - paidTwice
  paidTwice += Math.min(pathBonus, Math.max(0, commonGain))

  const settings = { ...remote.settings }
  for (const key of Object.keys(local.settings) as (keyof Progress['settings'])[]) {
    if (local.settings[key] !== base.settings[key]) Object.assign(settings, { [key]: local.settings[key] })
  }
  const hearts = Math.min(5, total(base.hearts, local.hearts, remote.hearts))
  const recharge = local.recharge && remote.recharge
    ? Math.min(local.recharge, remote.recharge) : local.recharge || remote.recharge
  const freezes = local.freezes + remote.freezes - base.freezes
    + duplicate(base.frozen, local.frozen, remote.frozen).length
  const frozen = ids(base.frozen, local.frozen, remote.frozen)
  const recent = (local.lastDay ?? '') > (remote.lastDay ?? '') ? local : remote
  // A run can span both devices. Step through calendar labels, not local instants.
  const protectedDays = new Set(frozen)
  let cursor = recent.lastDay
  let run = 0
  while (cursor && (days[cursor]?.lessons || protectedDays.has(cursor))) {
    if (days[cursor]?.lessons) run++
    cursor = new Date(Date.parse(cursor) - 86_400_000).toISOString().slice(0, 10)
  }
  const streak = Math.max(run, recent.streak, local.lastDay === remote.lastDay ? local.streak : 0)

  return {
    ...remote, days, settings, hearts,
    course: edited(base.course, local.course, remote.course),
    welcomed: local.welcomed || remote.welcomed,
    name: edited(base.name, local.name, remote.name),
    avatar: edited(base.avatar, local.avatar, remote.avatar),
    xp: total(base.xp, local.xp, remote.xp),
    gems: Math.max(0, total(base.gems, local.gems, remote.gems) - paidTwice),
    recharge: hearts === 5 ? 0 : recharge,
    boost: Math.max(local.boost, remote.boost),
    freezes: Math.max(0, Math.min(2, freezes)), frozen,
    lastDay: recent.lastDay, streak,
    best: Math.max(local.best, remote.best, streak),
    week: local.week > remote.week ? local.week : remote.week,
    league: local.week > remote.week ? local.league : remote.league,
    courses: Object.fromEntries(courses.map(id =>
      [id, mergeCourse(courseOf(base, id), courseOf(local, id), courseOf(remote, id))])),
    badges: ids(base.badges, local.badges, remote.badges),
  }
}
