import { goto, expect, newUser, test } from './fixtures'

test.describe('Accueil', () => {
  test('affiche le titre, les deux actions et la démo sans libellés de démo', async ({ browser }) => {
    const { page, context } = await newUser(browser)
    await goto(page, '/')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Écoutez')
    const create = page.getByRole('button', { name: 'Créer une room' })
    await expect(create).toBeVisible()
    await expect(page.getByRole('button', { name: 'Rejoindre une room' })).toBeVisible()
    // Retours de la refonte : plus de flèche dans « Créer une room »,
    // plus de « Room de démo » / « Titres fictifs ».
    await expect(create.locator('.iconify, svg')).toHaveCount(0)
    await expect(page.getByText('Room de démo')).toHaveCount(0)
    await expect(page.getByText('Titres fictifs')).toHaveCount(0)
    await context.close()
  })

  test('premier passage : la modale « Nouveautés » s’affiche puis se ferme', async ({ browser }) => {
    const { page, context } = await newUser(browser, {}, { firstVisit: true })
    await goto(page, '/')
    const gotIt = page.getByRole('button', { name: 'Compris' })
    await expect(gotIt).toBeVisible()
    await gotIt.click()
    await expect(gotIt).toHaveCount(0)
    await page.getByRole('button', { name: 'Créer une room' }).click()
    await expect(page.getByRole('button', { name: /Chacun son ordi/ })).toBeVisible()
    // Vue pour cette version : ne revient pas au rechargement.
    await goto(page, '/')
    await expect(page.getByRole('button', { name: 'Créer une room' })).toBeVisible()
    await expect(gotIt).toHaveCount(0)
    await context.close()
  })

  test('la barre de progression de la démo avance en continu', async ({ browser }) => {
    const { page, context } = await newUser(browser)
    await goto(page, '/')
    const bar = page.locator('.demo-progress')
    await expect(bar).toHaveCount(1)
    await expect(bar).toHaveCSS('transition-timing-function', 'linear')
    await context.close()
  })

  test('en-tête et pied de page sur toute la largeur', async ({ browser }) => {
    const { page, context } = await newUser(browser, { viewport: { width: 1920, height: 1080 } })
    await goto(page, '/')
    for (const sel of ['body > div header', 'footer']) {
      const box = await page.locator(sel).first().boundingBox()
      expect(box!.width, sel).toBeGreaterThan(1900)
    }
    await context.close()
  })

  test('liens du pied de page et retour par le logo', async ({ browser }) => {
    const { page, context } = await newUser(browser)
    await goto(page, '/')
    const pages: [string, RegExp, RegExp][] = [
      ['Confidentialité', /\/confidentialite$/, /confidentialité/i],
      ['Conditions', /\/conditions$/, /conditions/i],
      ['Nouveautés', /\/nouveautes$/, /nouveautés/i]
    ]
    for (const [link, url, heading] of pages) {
      await page.locator('footer').getByRole('link', { name: link }).click()
      await expect(page).toHaveURL(url)
      await expect(page.getByRole('heading', { level: 1 })).toContainText(heading)
      await expect(page.locator('footer')).toBeVisible()
      await page.locator('header').getByRole('link', { name: 'Platine' }).click()
      await expect(page).toHaveURL(/\/$/)
    }
    await context.close()
  })

  test('bascule FR / EN', async ({ browser }) => {
    const { page, context } = await newUser(browser)
    await goto(page, '/')
    await page.getByRole('button', { name: 'Switch to English' }).click()
    await expect(page.getByRole('button', { name: 'Create a room' })).toBeVisible()
    await page.getByRole('button', { name: 'Passer en français' }).click()
    await expect(page.getByRole('button', { name: 'Créer une room' })).toBeVisible()
    await context.close()
  })

  test('rejoindre une room par son code', async ({ browser }) => {
    const { page, context } = await newUser(browser)
    await goto(page, '/')
    await page.getByRole('button', { name: 'Rejoindre une room' }).click()
    await page.getByPlaceholder('ex. AB23CD').fill('zz99zz')
    await page.getByRole('button', { name: 'Rejoindre', exact: true }).click()
    await expect(page).toHaveURL(/\/room\/ZZ99ZZ$/)
    await context.close()
  })
})
