import { test, expect, type Page } from '@playwright/test'
import { course } from '../src/course'
import type { Exercise } from '../src/course/types'

// Use the authored content as an answer key. Unlock each lesson by playing
// through the previous one; never inject a completed profile or edit the DOM.
async function solve(page: Page, exercise: Exercise) {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const { kind, it, de } = exercise
  switch (kind) {
    case 'match':
      for (const pair of exercise.pairs!) {
        await button(pair.it).click()
        await button(pair.de).click()
      }
      break
    case 'speak':
    case 'type':
    case 'listen':
    case 'bank':
      if (kind === 'speak') await button('Ich kann gerade nicht sprechen').click()
      if (kind === 'listen' || kind === 'bank') await button('Tastatur verwenden').click()
      await page.getByRole('textbox').fill(it)
      await page.keyboard.press('Enter')
      break
    default:
      await page.getByText(kind === 'choice' ? de : exercise.answer!, { exact: true }).click()
      await button('Prüfen').click()
  }
  await expect(page.getByRole('main').getByRole('status')).toContainText('Sehr gut!')
  await button('Weiter').click()
}

test('the full course can be finished on a phone without a microphone', async ({ page }) => {
  test.setTimeout(240_000)
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/')
  for (const unit of course.units) {
    await test.step(unit.title, async () => {
      for (const lesson of unit.lessons) {
        const node = page.getByRole('button', { name: `Start: ${lesson.title}`, exact: true })
        await expect(node).toBeInViewport()
        await node.click()
        for (const task of lesson.exercises) await solve(page, task)
        await expect(page.getByRole('heading', { name: 'Lektion geschafft!' })).toBeVisible()
        await expect(page.getByText('100 %')).toBeVisible()
        await page.getByRole('button', { name: 'Weiter', exact: true }).click()
      }
    })
  }
  await page.reload()
  await expect(page.getByText('Bravissimo!')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Wiederholen:/ })).toHaveCount(48)
})

test('placement unlocks the next unit, with a claimable mission and chest', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Italienisch' }).click()
  await page.getByRole('button', { name: 'Hier einsteigen' }).first().click()
  const tasks = course.units[0].lessons.flatMap(lesson => lesson.exercises)
  for (let i = 0; i < 10; i++) {
    const prompt = await page.locator('.prompt span').innerText()
    const task = tasks.find(e => e.kind === 'choice' ? e.it === prompt :
      e.kind === 'gap' ? e.prompt === prompt : (e.kind === 'bank' || e.kind === 'type') && e.de === prompt)
    expect(task, prompt).toBeDefined()
    await solve(page, task!)
  }
  await expect(page.getByText('Test bestanden!')).toBeVisible()
  await page.getByRole('button', { name: 'Weiter' }).click()
  await expect(page.getByRole('button', { name: 'Start: Erkenne die Getränke' })).toBeInViewport()
  await page.getByRole('region', { name: /^Einheit 1:/ }).getByRole('button', { name: 'Schatztruhe' }).click()
  await page.getByRole('button', { name: 'Öffnen', exact: true }).click()
  await page.getByRole('button', { name: /Sammle 30 XP/ }).click()
  await expect(page.getByRole('button', { name: '185 Edelsteine' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Schatztruhe geöffnet' })).toHaveCount(1)
})
