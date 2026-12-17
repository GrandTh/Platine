import { goto, addTrack, createRoom, expect, newUser, nowPlayingRow, test } from './fixtures'

const noHorizontalScroll = () => document.documentElement.scrollWidth <= window.innerWidth + 1

test.describe('Mobile', () => {
  test('accueil et pages sans défilement horizontal', async ({ browser }) => {
    const { page, context } = await newUser(browser, { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true })
    for (const url of ['/', '/conditions', '/confidentialite', '/nouveautes']) {
      await goto(page, url)
      await expect(page.locator('footer')).toBeAttached()
      expect(await page.evaluate(noHorizontalScroll), url).toBe(true)
    }
    await context.close()
  })

  test('room : code visible dans l’en-tête et panneau en tiroir', async ({ browser }) => {
    const { page, context } = await newUser(browser, { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true })
    const code = await createRoom(page)
    await expect(page.getByText(code, { exact: true })).toBeInViewport()

    // Le projet mobile garde WebGL : la scène 3D est bien montée.
    await expect(page.locator('canvas').first()).toBeAttached()
    await addTrack(page, 'Sable chaud')
    await expect(nowPlayingRow(page)).toContainText('Sable chaud')

    // Le code de la room n'est pas recouvert par le lecteur.
    const chip = await page.getByText(code, { exact: true }).boundingBox()
    const hit = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.textContent ?? '', { x: chip!.x + chip!.width / 2, y: chip!.y + chip!.height / 2 })
    expect(hit).toContain(code)
    expect(await page.evaluate(noHorizontalScroll)).toBe(true)
    await context.close()
  })
})
