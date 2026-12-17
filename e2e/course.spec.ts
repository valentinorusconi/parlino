import { test, expect } from '@playwright/test'
import { click, courseIds, loadCourse, seed, solve, t } from './helpers'

// Use each course as its own answer key. Unlock each lesson by playing through
// the previous one; never inject a completed profile or edit the DOM.
for (const id of courseIds) {
  test(`${id}: the whole course can be finished on a phone without a microphone`, async ({ page }) => {
    test.setTimeout(300_000)
    const course = await loadCourse(id)
    const m = t(id)
    // Includes content security policy violations and missing files such as speech packs.
    const errors: string[] = []
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
    page.on('pageerror', error => errors.push(error.message))
    await seed(page, id, p => ({ ...p, settings: { ...p.settings, autoSpeak: false } }))
    await page.setViewportSize({ width: 360, height: 740 })
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('lang', course.from)
    for (const unit of course.units) {
      await test.step(unit.title, async () => {
        for (const lesson of unit.lessons) {
          const node = page.getByRole('button', { name: `${m.path.state.start}: ${lesson.title}`, exact: true })
          await expect(node).toBeInViewport()
          await node.click()
          for (const task of lesson.exercises) await solve(page, task, m)
          await expect(page.getByRole('heading', { name: m.results.done })).toBeVisible()
          await expect(page.getByText(m.common.percent(100))).toBeVisible()
          await page.getByRole('button', { name: m.common.next, exact: true }).click()
          // The first lesson of the day also celebrates the streak.
          if (await page.getByRole('heading', { name: m.results.streakStart }).isVisible()) {
            await page.getByRole('button', { name: m.common.next, exact: true }).click()
          }
        }
      })
    }
    await page.reload()
    await expect(page.getByText(m.path.complete)).toBeVisible()
    const lessons = course.units.flatMap(unit => unit.lessons).length
    await expect(page.getByRole('button', { name: new RegExp(`^${m.path.state.done}:`) })).toHaveCount(lessons)
    expect(errors).toEqual([])
  })
}

test('the welcome screen sets up a course in its own interface language', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Welcome to Parlino!' })).toBeVisible()
  for (const id of courseIds) {
    const m = t(id)
    await expect(page.getByRole('button', { name: new RegExp(`${m.names[id.slice(3) as 'de']}.*${m.course.audience}`) })).toBeVisible()
  }
  const id = courseIds.find(c => c.startsWith('en-')) ?? 'de-it'
  const m = t(id)
  const course = await loadCourse(id)
  await page.getByRole('button', { name: new RegExp(`${m.names[course.to]}.*${m.course.audience}`) }).click()
  await page.getByRole('button', { name: new RegExp(m.goal.levels[2]) }).click()
  await click(page, m.common.next)
  await page.getByRole('button', { name: new RegExp(m.welcome.beginner) }).click()
  await click(page, m.common.next)
  await page.getByRole('switch').uncheck()
  await click(page, m.welcome.start)
  await expect(page.getByRole('heading', { name: m.exercise.heading.choice() })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', course.from)
  await click(page, m.lesson.exit)
  await click(page, m.lesson.quit)
  await expect(page).toHaveTitle(m.course.title(course.to))
  await click(page, m.nav.quests)
  await expect(page.getByText(`0 / 50 XP`)).toBeVisible()
})

test('a learner who knows some Italian starts with a placement test and can switch courses', async ({ page }) => {
  const m = t('de-it')
  await page.addInitScript(() => Object.defineProperty(navigator, 'languages', { get: () => ['de-DE', 'de'] }))
  await page.goto('/')
  await expect(page.getByRole('heading', { name: m.welcome.title })).toBeVisible()
  await page.getByRole('button', { name: /Italienisch/ }).click()
  await click(page, m.common.next)
  await page.getByRole('button', { name: new RegExp(m.welcome.some) }).click()
  await click(page, m.common.next)
  await page.getByRole('switch').uncheck()
  await click(page, m.welcome.start)
  await expect(page.getByText(/^Einstufungstest · 1 \/ 10/)).toBeVisible()
  await click(page, m.lesson.exit)
  await click(page, m.lesson.quit)
  // A course for speakers of another language, so the interface language changes too.
  const other = courseIds.find(id => !id.startsWith('de-'))
  test.skip(!other, 'Only courses for German speakers are available.')
  const n = t(other!)
  const course = await loadCourse(other!)
  await page.getByRole('button', { name: m.names.it, exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: new RegExp(n.names[course.to]) }).click()
  await expect(page.locator('.toast')).toHaveText(n.course.switched(course.to))
  await expect(page.locator('html')).toHaveAttribute('lang', course.from)
  await expect(page.getByRole('button', { name: `${n.path.state.start}: ${course.units[0].lessons[0].title}` })).toBeVisible()
  await page.reload()
  await expect(page).toHaveTitle(n.course.title(course.to))
})

test('placement unlocks the next unit, with a claimable mission and chest', async ({ page }) => {
  const course = await loadCourse('de-it')
  const m = t('de-it')
  await seed(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Italienisch' }).click()
  await page.getByRole('button', { name: 'Hier einsteigen' }).first().click()
  const tasks = course.units[0].lessons.flatMap(lesson => lesson.exercises)
  for (let i = 0; i < 10; i++) {
    const prompt = await page.locator('.prompt span').innerText()
    const task = tasks.find(e => e.kind === 'choice' ? e.phrase === prompt :
      e.kind === 'gap' ? e.prompt === prompt : (e.kind === 'bank' || e.kind === 'type') && e.meaning === prompt)
    expect(task, prompt).toBeDefined()
    await solve(page, task!, m)
  }
  await expect(page.getByText('Test bestanden!')).toBeVisible()
  await page.getByRole('button', { name: 'Weiter' }).click()
  if (await page.getByRole('heading', { name: m.results.streakStart }).isVisible()) await click(page, 'Weiter')
  await expect(page.getByRole('button', { name: `Start: ${course.units[1].lessons[0].title}` })).toBeInViewport()
  await page.getByRole('region', { name: /^Einheit 1:/ }).getByRole('button', { name: 'Schatztruhe' }).click()
  await page.getByRole('button', { name: 'Öffnen', exact: true }).click()
  await expect(page.getByRole('dialog').getByRole('status')).toHaveText('+25 Edelsteine')
  await page.getByRole('button', { name: 'Einsammeln', exact: true }).click()
  await page.getByRole('button', { name: /Sammle 30 XP/ }).click()
  await expect(page.getByRole('button', { name: '185 Edelsteine' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Schatztruhe geöffnet' })).toHaveCount(1)
})

test('progress naming a course this version lacks opens a similar course and keeps the choice', async ({ page }) => {
  // e.g. synced from a newer version with a course for German speakers learning French.
  await seed(page, 'de-fr')
  await page.goto('/')
  const id = courseIds.find(c => c.startsWith('de-'))!
  const course = await loadCourse(id)
  const m = t(id)
  await expect(page.getByRole('button', { name: `${m.path.state.start}: ${course.units[0].lessons[0].title}` })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'de')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('parlino:guest:v2')!).course)).toBe('de-fr')
})
