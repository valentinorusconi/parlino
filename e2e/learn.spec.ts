import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test, expect, type Browser } from '@playwright/test'
import { createParlinoServer } from '../server/index.mjs'
import { click, loadCourse, seed, select, solve, t } from './helpers'

const m = t('de-it')

test('a learner corrects a mistake, earns a reward and can return offline', async ({ page, context }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await seed(page)
  await page.goto('/')
  await page.getByRole('region', { name: 'Einheit 1: Begrüße andere' }).getByRole('button', { name: 'Leitfaden' }).click()
  await expect(page.getByRole('dialog')).toContainText('Hallo und tschüss')
  await page.keyboard.press('Escape')
  await click(page, 'Start: Sag Hallo')
  await expect(page.getByRole('button', { name: 'Prüfen' })).toBeDisabled()
  await select(page, 'Danke!')
  await page.keyboard.press('Enter')
  const feedback = page.getByRole('main').getByRole('status')
  await expect(feedback).toContainText('Hallo!')
  await expect(page.locator('.prompt img')).toHaveAttribute('src', '/pino-oops.webp')
  await click(page, 'Antwort erklären')
  await expect(feedback).toContainText('tschao')
  await page.keyboard.press('Enter')
  await expect(feedback).not.toContainText('tschao')
  await click(page, 'Weiter')
  for (const word of ['Danke!', 'Guten Tag!', 'Auf Wiedersehen!']) {
    await select(page, word)
    await click(page, 'Prüfen')
    await expect(feedback).toContainText('Sehr gut!')
    await click(page, 'Weiter')
  }
  for (const pair of [['Ciao!', 'Hallo!'], ['Buongiorno!', 'Guten Tag!'], ['Grazie!', 'Danke!'], ['Arrivederci!', 'Auf Wiedersehen!']]) {
    for (const word of pair) await click(page, word)
  }
  await click(page, 'Weiter')
  await click(page, 'Ciao')
  await click(page, 'Pino')
  await click(page, 'Prüfen')
  await click(page, 'Weiter')
  await expect(page.getByText('Noch einmal')).toBeVisible()
  await select(page, 'Hallo!')
  await click(page, 'Prüfen')
  await click(page, 'Weiter')
  await expect(page.getByRole('heading', { name: 'Lektion geschafft!' })).toBeVisible()
  await expect(page.getByText('86 %')).toBeVisible()
  await click(page, 'Weiter')
  await expect(page.getByRole('heading', { name: 'Dein Streak beginnt!' })).toBeVisible()
  await click(page, 'Weiter')
  await expect(page.getByRole('button', { name: '155 Edelsteine' })).toBeVisible()
  await expect(page.getByRole('button', { name: '4 Herzen' })).toBeVisible()
  await click(page, 'Üben')
  await expect(page.getByText('Fehler verbessern')).toBeVisible()
  await click(page, 'Shop')
  await click(page, '30')
  await expect(page.getByRole('button', { name: '125 Edelsteine' })).toBeVisible()
  await click(page, 'Lernen')
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('button', { name: '5 Herzen' })).toBeVisible()
  await click(page, 'Start: Stell dich vor')
  await expect(page.getByText('Come ti chiami?')).toBeVisible()
  expect(errors).toEqual([])
})

test('a typed slip is accepted without losing a heart and a problem can be reported', async ({ page }) => {
  const course = await loadCourse('de-it')
  const [first, ...rest] = course.units[0].lessons
  const last = rest.at(-1)!
  await seed(page, 'de-it', p => ({ ...p, courses: { 'de-it': {
    done: [first, ...rest.slice(0, -1)].map(l => l.id), mastered: [], chests: [], mistakes: [], favorites: [], review: {},
  } } }))
  await page.goto('/')
  await click(page, `Start: ${last.title}`)
  for (const task of last.exercises) {
    if (task.kind !== 'type') {
      await solve(page, task, m)
      continue
    }
    const [word, ...others] = task.phrase.split(' ')
    const long = word.length >= 5 ? 0 : 1
    const words = [word, ...others]
    words[long] = words[long].slice(0, 1) + words[long][2] + words[long][1] + words[long].slice(3)
    await page.getByRole('textbox').fill(words.join(' '))
    await page.keyboard.press('Enter')
    await expect(page.getByRole('main').getByRole('status')).toContainText(m.exercise.typo)
    await expect(page.locator('.lesson-top .hearts')).toContainText('5')
    await click(page, m.exercise.report)
    await page.getByLabel(m.report.reasons.translation).check()
    await page.getByLabel(m.report.comment).fill('Test report from the e2e suite')
    await click(page, m.common.send)
    await expect(page.locator('.toast')).toHaveText(m.report.thanks)
    await click(page, m.common.next)
    break
  }
})

test('phone navigation, word practice, dark mode and exiting a lesson', async ({ page }) => {
  await seed(page)
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.setViewportSize({ width: 375, height: 730 })
  await page.goto('/')
  const background = () => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)
  await expect.poll(background).toBe('rgb(19, 31, 36)')
  await click(page, 'Gesperrt: Stell dich vor')
  await expect(page.getByRole('dialog')).toContainText('Schließe zuerst')
  await click(page, 'Schließen')
  await click(page, 'Üben')
  await click(page, /Wortschatz/)
  await page.getByRole('searchbox').fill('Ciao')
  await click(page, 'Favorit: Ciao!')
  await click(page, 'Favoriten')
  await click(page, 'Karteikarten')
  await expect(page.getByText('Hallo!', { exact: true })).toBeVisible()
  await click(page, 'Lernen')
  await click(page, 'Start: Sag Hallo')
  await click(page, 'Lektion verlassen')
  await click(page, 'Lektion beenden')
  await expect(page.getByRole('button', { name: 'Start: Sag Hallo' })).toBeVisible()
  await click(page, 'Mehr')
  await click(page, 'Einstellungen')
  await page.getByLabel('Anzeigename').fill('Lina')
  await page.getByText('Hell', { exact: true }).click()
  await expect.poll(background).toBe('rgb(255, 255, 255)')
  await click(page, 'Speichern')
  await click(page, 'Profil')
  await expect(page.getByRole('heading', { name: 'Lina' })).toBeVisible()
  await page.reload()
  await expect.poll(background).toBe('rgb(255, 255, 255)')
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(375)
})

async function register(browser: Browser, name: string, setup?: (page: import('@playwright/test').Page) => Promise<void>) {
  const page = await browser.newPage()
  await seed(page)
  await page.goto('/#profil')
  await setup?.(page)
  await click(page, 'Konto erstellen oder anmelden')
  await page.getByLabel('Nutzername').fill(name)
  await page.getByLabel('Passwort').fill('e2e-example-password')
  await click(page, 'Konto erstellen')
  await expect(page.getByText('Synchronisiert')).toBeVisible()
  return page
}

test('accounts preserve guest progress and support a shared ranking across browsers', async ({ browser }) => {
  const id = Date.now().toString(36)
  const a = await register(browser, 'Anna' + id, async page => {
    await click(page, 'Shop')
    await click(page, '50')
    await click(page, 'Profil')
  })
  const b = await register(browser, 'Leo' + id)
  await click(a, 'Ranglisten')
  await click(a, `Leo${id} folgen`)
  await expect(a.getByRole('button', { name: `Leo${id} entfolgen` })).toBeVisible()
  await click(a, `Leo${id} anfeuern`)
  await expect(a.getByRole('button', { name: `Leo${id} anfeuern` })).toBeDisabled()
  await click(a, 'Einladen')
  const invite = await a.getByLabel('Einladungslink').inputValue()
  await click(a, 'Schließen')
  await click(b, 'Ranglisten')
  await expect(b.getByText(/1 Follower · Angefeuert von Anna/)).toBeVisible()
  await b.goto(invite)
  await expect(b.getByRole('searchbox')).toHaveValue('Anna' + id)
  await click(b, `Anna${id} folgen`)
  await expect(b.getByText(new RegExp(`Du und @Anna${id}`))).toBeVisible()
  const other = await browser.newPage()
  await seed(other)
  await other.goto(invite)
  await expect(other.getByText(`Melde dich an, um @Anna${id} zu finden.`)).toBeVisible()
  await click(other, 'Profil')
  await click(other, 'Konto erstellen oder anmelden')
  await click(other, 'Ich habe schon ein Konto')
  await other.getByLabel('Nutzername').fill('Anna' + id)
  await other.getByLabel('Passwort').fill('e2e-example-password')
  await click(other, 'Anmelden')
  await expect(other.getByText('Synchronisiert')).toBeVisible()
  await expect(other.getByRole('button', { name: '100 Edelsteine' })).toBeVisible()
  await other.context().setOffline(true)
  await click(other, 'Bearbeiten')
  await other.getByLabel('Anzeigename').fill('Annalisa')
  await click(other, 'Speichern')
  await click(other, 'Profil')
  await expect(other.getByText(/Synchronisierung ausstehend/)).toBeVisible()
  await other.context().setOffline(false)
  await expect(other.getByText('Synchronisiert')).toBeVisible()
  await click(a, 'Profil')
  await click(a, 'Synchronisieren')
  await expect(a.getByRole('heading', { name: 'Annalisa' })).toBeVisible()
  await other.close()
  await a.close()
  await b.close()
})

test('a learner changes the password, then deletes the account and keeps learning as a guest', async ({ browser }) => {
  const name = 'Mia' + Date.now().toString(36)
  const page = await register(browser, name, async p => {
    await click(p, 'Shop')
    await click(p, '50')
    await click(p, 'Profil')
  })
  await page.getByRole('navigation').getByRole('button', { name: 'Einstellungen' }).click()
  await click(page, m.settings.password)
  await page.getByLabel(m.settings.current).fill('e2e-example-password')
  await page.getByLabel(m.settings.newPassword).fill('a-new-e2e-password')
  await page.getByRole('dialog').getByRole('button', { name: m.common.save }).click()
  await expect(page.locator('.toast')).toHaveText(m.settings.passwordSaved)
  await click(page, m.settings.delete)
  await page.getByLabel(m.settings.confirm).fill('e2e-example-password')
  await click(page, m.settings.deleteNow)
  await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible()
  await page.getByLabel(m.settings.confirm).fill('a-new-e2e-password')
  await click(page, m.settings.deleteNow)
  await expect(page.locator('.toast')).toHaveText(m.settings.deleted)
  await expect(page.getByText(m.profile.local)).toBeVisible()
  await expect(page.getByRole('button', { name: '100 Edelsteine' })).toBeVisible()
  await click(page, 'Konto erstellen oder anmelden')
  await click(page, 'Ich habe schon ein Konto')
  await page.getByLabel('Nutzername').fill(name)
  await page.getByLabel('Passwort').fill('a-new-e2e-password')
  await click(page, 'Anmelden')
  await expect(page.getByRole('alert')).toBeVisible()
  await page.close()
})

test('a learner orders coffee, fixes a mistake and earns practice XP', async ({ page }) => {
  await seed(page)
  await page.setViewportSize({ width: 390, height: 760 })
  await page.goto('/#ueben')
  await click(page, /Dialoge/)
  await click(page, /Im Café/)
  await click(page, 'Übersetzung')
  await expect(page.getByText('Guten Tag! Was nehmen Sie?')).toBeVisible()
  await select(page, 'Il conto, per favore.')
  await expect(page.getByRole('alert')).toContainText('Bestell zuerst dein Getränk')
  await select(page, 'Vorrei un caffè.')
  await click(page, 'Selbst schreiben')
  await page.getByRole('textbox').fill('Senza zucchero')
  await click(page, 'Senden')
  await expect(page.getByText('Va bene, senza zucchero. Come paga?')).toBeVisible()
  await click(page, 'Auswählen')
  await select(page, 'Con la carta, grazie.')
  await expect(page.getByText('2 von 3')).toBeVisible()
  await click(page, 'Fertig')
  await expect(page.getByText('10 XP', { exact: true })).toBeVisible()
  await click(page, 'Weiter')
  await click(page, 'Weiter')
  await click(page, 'Missionen')
  await expect(page.getByText('10 / 30 XP')).toBeVisible()
})

test('timed practice ends after 90 seconds without deducting a heart', async ({ page }) => {
  await seed(page)
  await page.clock.install()
  await page.goto('/#ueben')
  await click(page, /Paare auf Zeit/)
  await click(page, 'Zeitspiel starten')
  await expect(page.getByRole('heading', { name: 'Finde die passenden Paare' })).toBeVisible()
  await page.clock.fastForward('01:31')
  await expect(page.getByText('Fast geschafft!')).toBeVisible()
  await expect(page.getByText('0 XP')).toBeVisible()
  await click(page, 'Weiter')
  await expect(page.getByRole('button', { name: '5 Herzen' })).toBeVisible()
})

test('offline listening plays a real Italian clip at both speeds without a system voice', async ({ page, context }) => {
  await seed(page)
  await page.goto('/')
  await click(page, 'Über Parlino')
  await expect(page.getByRole('dialog')).toContainText('Offline bereit', { timeout: 30_000 })
  await context.setOffline(true)
  await page.reload()
  await page.evaluate(() => {
    Object.defineProperty(window, 'speechSynthesis', { value: undefined })
    // Observe real decoding and playback; keep the browser's native play().
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      this.addEventListener('ended', () => {
        if (this.currentTime > 0 && this.src.startsWith('blob:')) {
          document.body.dataset.finishedRate = String(this.playbackRate)
        }
      }, { once: true })
      return play.call(this)
    }
  })
  await click(page, 'Üben')
  await click(page, /^Hören /)
  await expect(page.locator('body')).toHaveAttribute('data-finished-rate', '1')
  await click(page, 'Langsam anhören')
  await expect(page.locator('body')).toHaveAttribute('data-finished-rate', '0.7')
  await click(page, 'Ich kann gerade nicht hören')
  await expect(page.locator('.challenge p[lang=it]')).toBeVisible()
  await page.goto('/licenses.txt')
  await expect(page.getByText(/SIL OPEN FONT LICENSE/)).toBeVisible()
})

test('an installed app offers a new version and a reminder notification in its language', async ({ browser }) => {
  // A separate copy of the build, so a new version can be deployed mid-test.
  const dist = mkdtempSync(join(tmpdir(), 'parlino-update-'))
  cpSync('dist', dist, { recursive: true })
  const server = createParlinoServer({ distDir: dist, dbPath: ':memory:' }).listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  const origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`
  const context = await browser.newContext({ baseURL: origin })
  try {
    await context.grantPermissions(['notifications'], { origin })
    const page = await context.newPage()
    await seed(page)
    await page.goto('/')
    await page.evaluate(async () => { await navigator.serviceWorker.ready })
    await expect(page.getByRole('button', { name: 'Start: Sag Hallo' })).toBeVisible()
    // The service worker shows the reminder text the app saved for it.
    const cdp = await context.newCDPSession(page)
    await cdp.send('ServiceWorker.enable')
    const registration = await new Promise<string>(resolve => cdp.on('ServiceWorker.workerRegistrationUpdated', e => {
      const found = e.registrations.find(r => r.scopeURL.startsWith(origin))
      if (found) resolve(found.registrationId)
    }))
    await expect.poll(() => page.evaluate(async () => !!await caches.open('parlino-prefs').then(c => c.match('/__prefs')))).toBe(true)
    // Record what the worker shows: headless browsers on Linux don't display notifications.
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker')
    await worker.evaluate(() => {
      const scope = self as any
      const show = scope.registration.showNotification.bind(scope.registration)
      scope.shown = []
      scope.registration.showNotification = (title: string, options: object) => {
        scope.shown.push(title)
        return show(title, options).catch(() => {})
      }
    })
    await cdp.send('ServiceWorker.deliverPushMessage', { origin, registrationId: registration, data: '' })
    await expect.poll(() => worker.evaluate(() => (self as any).shown)).toEqual([m.reminder.title('it')])
    // Deploy a new version.
    writeFileSync(join(dist, 'sw.js'), readFileSync(join(dist, 'sw.js'), 'utf8') + '\n// next version\n')
    await page.evaluate(async () => { await (await navigator.serviceWorker.ready).update() })
    await expect(page.getByRole('status').filter({ hasText: m.update.text })).toBeVisible()
    const reloaded = page.waitForEvent('load')
    await click(page, m.update.reload)
    await reloaded
    await expect(page.getByRole('button', { name: 'Start: Sag Hallo' })).toBeVisible()
    expect(await page.evaluate(async () => (await fetch('/sw.js')).text())).toContain('next version')
    await expect(page.getByText(m.update.text)).toHaveCount(0)
  } finally {
    await context.close()
    await new Promise(resolve => server.close(resolve))
    rmSync(dist, { recursive: true, force: true })
  }
})
