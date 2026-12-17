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

  test('room vide : la barre d’emojis reste en bas, pas sur le disque', async ({ browser }) => {
    // Taille d'un iPhone 14 dans Safari (barres du navigateur déduites).
    const { page, context } = await newUser(browser, { viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true })
    await createRoom(page)
    const bar = page.getByRole('button', { name: 'Plus d\'emojis' }).locator('..')

    // Sans morceau, pas de lecteur en haut : la barre descend sous le disque
    // (dernier quart de l'écran, au-dessus du panneau du bas).
    const empty = (await bar.boundingBox())!
    expect(empty.y).toBeGreaterThan(664 * 0.7)
    expect(empty.y + empty.height).toBeLessThan(664 - 100)

    // Avec un morceau, elle remonte sous le lecteur vidéo.
    await addTrack(page, 'Sable chaud')
    await expect(nowPlayingRow(page)).toContainText('Sable chaud')
    await expect.poll(async () => (await bar.boundingBox())!.y).toBeLessThan(664 * 0.6)
    await context.close()
  })
})
