import { expect, test as base } from '@playwright/test'
import type { Page } from '@playwright/test'
import { serveBuild } from './serve'

const test = base.extend<{ preview: Awaited<ReturnType<typeof serveBuild>> }>({
  // eslint-disable-next-line no-empty-pattern -- Playwright fixtures declare dependencies through destructuring.
  preview: async ({}, use) => {
    const preview = await serveBuild()
    try { await use(preview) } finally { await preview.close() }
  },
})

async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
}

test('mobile navigation, learning completion and resume work in the browser', async ({ page, preview }, info) => {
  await page.goto(preview.url)
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
  await noOverflow(page)
  await page.screenshot({ path: info.outputPath('dashboard-desktop.png'), fullPage: true })

  await page.setViewportSize({ width: 360, height: 780 })
  await noOverflow(page)
  await page.screenshot({ path: info.outputPath('dashboard-phone.png'), fullPage: true })
  await page.getByRole('link', { name: 'Continue Learning' }).click()
  await expect(page.getByRole('heading', { name: 'Paying for stock' })).toBeVisible()
  await noOverflow(page)

  await page.getByRole('button', { name: 'Mark lesson complete' }).click()
  await expect(page.getByText('Lesson complete', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Next' }).click()
  const reflection = page.getByRole('textbox')
  await expect(page.getByRole('button', { name: 'Mark lesson complete' })).toBeDisabled()
  await reflection.fill('I would buy 20 and keep 20 credits to test demand.')
  await expect(page.getByText('Saved on this device')).toBeVisible()
  await page.reload()
  await expect(reflection).toHaveValue('I would buy 20 and keep 20 credits to test demand.')
  await page.getByRole('button', { name: 'Mark lesson complete' }).click()

  for (let step = 0; step < 4; step += 1) {
    await page.getByRole('link', { name: 'Next' }).click()
    await page.getByRole('textbox').fill('I would test one assumption at a time.')
    await expect(page.getByText('Saved on this device')).toBeVisible()
    await page.getByRole('button', { name: 'Mark lesson complete' }).click()
    await expect(page.getByText('Lesson complete', { exact: true })).toBeVisible()
  }
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Dashboard' }).click()
  await expect(page.getByText('6 of 6 lessons complete')).toBeVisible()
  await expect(page.getByText(/Run Your First T-Shirt Business completed/)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Continue Learning' })).toHaveAttribute('href', '#/learn/lesson/testing-marketing')

  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Business Mentor' }).click()
  await expect(page.getByRole('heading', { name: 'Business Mentor — AI chat demo' })).toBeVisible()
  await noOverflow(page)
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Simulate' }).click()
  await expect(page.getByRole('heading', { name: 'Your T-shirt business' })).toBeVisible()
  await noOverflow(page)
  await page.setViewportSize({ width: 740, height: 390 })
  await noOverflow(page)
})

test('saves business results once, opens mentor context and preserves learning and chats on restart', async ({ page, preview }) => {
  test.setTimeout(40_000)
  const time = Date.parse('2026-11-29T12:00:00Z')
  const external: string[] = []
  page.context().on('request', (request) => {
    if (!request.url().startsWith(preview.url + '/') || request.method() !== 'GET') external.push(request.url())
  })
  await page.clock.setFixedTime(time)
  await page.goto(preview.url + '/#/learn/lesson/paying-for-stock')
  await page.getByRole('button', { name: 'Mark lesson complete' }).click()
  await expect(page.getByText('Lesson complete', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Try it in Simulate' }).click()
  await page.getByRole('button', { name: 'Confirm purchase' }).click()
  await expect(page.getByText('Stock order placed.')).toBeVisible()
  await expect(page.getByText('30s remaining')).toBeVisible()

  await page.clock.setFixedTime(time + 31_000)
  await page.reload()
  await page.getByRole('link', { name: '20 shirts arrived' }).click()
  await expect(page.getByText('20 shirts arrived. You paid 80 credits when you placed the order.')).toBeVisible()
  await page.getByRole('link', { name: 'Simulate', exact: true }).last().click()
  await page.getByRole('spinbutton', { name: 'Shirts to offer' }).fill('20')
  await page.getByRole('spinbutton', { name: 'Price (credits)', exact: true }).fill('12')
  await page.getByRole('spinbutton', { name: 'Marketing (credits)' }).fill('4')
  await expect(page.getByText('16 sold · 124 credits profit').first()).toBeVisible()
  await page.getByRole('button', { name: 'Start sales session' }).click()
  await expect(page.getByText('Sales session started.')).toBeVisible()

  await page.clock.setFixedTime(time + 92_000)
  await page.reload()
  await page.getByRole('link', { name: '16 shirts sold · 124 credits profit' }).click()
  await expect(page.getByText('208 credits', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByText('208 credits', { exact: true })).toBeVisible()
  await expect(page.getByText('192 credits', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Discuss with Business Mentor' }).click()
  await expect(page.getByText('This demo uses scripted responses. No live AI is connected.')).toBeVisible()
  await expect(page.getByText('Simulation result · Sales session')).toBeVisible()
  await page.getByRole('button', { name: 'Was my marketing spend worthwhile?' }).click()
  await page.getByRole('button', { name: 'Compare with zero spend' }).click()
  await page.getByRole('textbox', { name: 'Your message' }).fill('Write my CV')
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByText(/This demo has a limited set of replies/)).toBeVisible()
  await page.reload()
  await expect(page.getByText('Write my CV')).toBeVisible()
  expect(external).toEqual([])

  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Simulate' }).click()
  await page.getByRole('button', { name: 'Restart business' }).click()
  await page.getByRole('button', { name: 'Confirm restart' }).click()
  await expect(page.getByText('Your new business is ready.')).toBeVisible()
  await expect(page.getByText('100 credits', { exact: true })).toBeVisible()
  await page.goto(preview.url + '/#/learn/lesson/paying-for-stock')
  await expect(page.getByText('Lesson complete', { exact: true })).toBeVisible()
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Business Mentor' }).click()
  await page.getByRole('link', { name: /Was my marketing spend worthwhile/ }).click()
  await expect(page.getByText('Write my CV')).toBeVisible()
  await page.getByRole('button', { name: /Delete conversation/ }).click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(page.getByText('Your conversations will appear here after you send a message.')).toBeVisible()
})

test('reports a failed save and retries the draft', async ({ page, preview }) => {
  await page.goto(preview.url + '/#/learn/lesson/keeping-cash-available')
  await expect(page.getByRole('textbox')).toBeVisible()
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (value, key) {
      if (this.name === 'learning' && value.lessons['keeping-cash-available']?.reflection) {
        IDBObjectStore.prototype.put = put
        throw new DOMException('Test quota failure', 'QuotaExceededError')
      }
      return put.call(this, value, key)
    }
  })
  await page.getByRole('textbox').fill('A local draft worth keeping.')
  await expect(page.getByText('Save failed', { exact: true })).toBeVisible()
  await expect(page.getByRole('textbox')).toHaveValue('A local draft worth keeping.')
  await page.getByRole('button', { name: 'Retry save' }).click()
  await expect(page.getByText('Saved on this device')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('textbox')).toHaveValue('A local draft worth keeping.')
})

test('downloads the production bundle, recovers from failure and preserves records on update', async ({ page, preview }) => {
  test.setTimeout(50_000)
  await page.clock.setFixedTime(Date.parse('2026-11-29T12:00:00Z'))
  await page.goto(preview.url + '/#/offline')
  const download = page.getByRole('button', { name: 'Download for offline use' })
  await expect(download).toBeEnabled()
  preview.setDownloadFailure(true)
  await download.click()
  await expect(page.getByText(/The offline download could not be verified/)).toBeVisible()
  preview.setDownloadFailure(false)
  await page.getByRole('button', { name: 'Retry download' }).click()
  await expect(page.getByText('Learn, Business Mentor and Simulate are available offline.')).toBeVisible()

  await page.context().setOffline(true)
  await page.goto(preview.url + '/#/learn/lesson/keeping-cash-available')
  await expect(page.getByRole('heading', { name: 'Keep enough cash available' })).toBeVisible()
  await page.getByRole('textbox').fill('Keep some cash to test a budget.')
  await expect(page.getByText('Saved on this device')).toBeVisible()
  await page.getByRole('link', { name: 'Discuss with Business Mentor' }).click()
  await expect(page.getByText('Lesson · Keep enough cash available')).toBeVisible()
  await page.getByRole('button', { name: 'Help me decide how much stock to buy.' }).click()
  await page.getByRole('button', { name: 'Keep some cash available' }).click()
  await expect(page.getByText(/Keeping cash gives you room to adapt/)).toBeVisible()

  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Simulate' }).click()
  await page.getByRole('button', { name: 'Confirm purchase' }).click()
  await expect(page.getByText('Stock order placed.')).toBeVisible()
  await page.clock.setFixedTime(Date.parse('2026-11-29T12:00:31Z'))
  await page.reload()
  await expect(page.getByRole('link', { name: '20 shirts arrived' })).toBeVisible()

  await page.context().setOffline(false)
  preview.releaseUpdate()
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(page.getByRole('button', { name: 'Save and reload' })).toBeVisible()
  await Promise.all([
    page.waitForEvent('load'),
    page.getByRole('button', { name: 'Save and reload' }).click(),
  ])
  await expect(page.getByRole('link', { name: '20 shirts arrived' })).toBeVisible()
  await page.context().setOffline(true)
  await page.goto(preview.url + '/#/learn/lesson/keeping-cash-available')
  await expect(page.getByRole('textbox')).toHaveValue('Keep some cash to test a budget.')
  await expect(page.getByText('You’re offline. The core experience is available.')).toBeVisible()
})

test('caches the app shell before the optional bundle is downloaded', async ({ page, preview }) => {
  await page.goto(preview.url + '/#/offline')
  await expect(page.getByRole('button', { name: 'Download for offline use' })).toBeEnabled()
  await page.context().setOffline(true)
  await page.goto(preview.url + '/#/')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  await expect(page.getByText('100 credits', { exact: true })).toBeVisible()
  await expect(page.getByText(/Download the core experience when you reconnect/)).toBeVisible()
})
