import type { Page } from '@playwright/test'
import { goto, queuePanel, addTrack, createRoom, expect, FAKE_TRACKS, newUser, nowPlayingRow, test, upNextTitles } from './fixtures'

const [A, B, C, D] = FAKE_TRACKS.map(t => t.title) as [string, string, string, string]

test.describe('Room en direct', () => {
  test('création, file d’attente, couleurs des membres et onglets', async ({ browser }) => {
    const host = await newUser(browser)
    const code = await createRoom(host.page)

    // En-tête : code de la room, onglets écrits.
    await expect(host.page.getByText(code, { exact: true })).toBeVisible()
    for (const tab of ['Playlist', 'Recherche', 'Membres', 'Historique']) {
      await expect(host.page.getByRole('tab', { name: new RegExp(tab) })).toBeVisible()
    }

    await addTrack(host.page, A)
    await addTrack(host.page, B)
    await addTrack(host.page, C)

    // Le premier ajouté est en lecture, les suivants en FIFO (1 vote chacun).
    await expect(nowPlayingRow(host.page)).toContainText(A)
    await expect.poll(() => upNextTitles(host.page)).toEqual([B, C])
    await expect(host.page.getByRole('tab', { name: /Playlist/ })).toContainText('3')

    // Fondu de la couleur du membre, de gauche à droite, sur chaque ligne.
    for (const row of await queuePanel(host.page).locator('li.group').all()) {
      await expect(row).toHaveCSS('background-image', /linear-gradient\(to right/)
    }

    // Onglet Membres : l'hôte seul.
    await host.page.getByRole('tab', { name: /Membres/ }).click()
    await expect(host.page.getByRole('tab', { name: /Membres/ })).toContainText('1')
    await host.page.getByRole('tab', { name: /Playlist/ }).click()

    await host.context.close()
  })

  test('un invité rejoint, vote, et l’ordre se met à jour chez tout le monde', async ({ browser }) => {
    const host = await newUser(browser)
    const code = await createRoom(host.page)
    await addTrack(host.page, A)
    await addTrack(host.page, B)
    await addTrack(host.page, C)

    const guest = await newUser(browser)
    await goto(guest.page, `/room/${code}`)
    await expect(nowPlayingRow(guest.page)).toContainText(A)
    await expect.poll(() => upNextTitles(guest.page)).toEqual([B, C])

    // Deux membres visibles des deux côtés.
    await expect(host.page.getByRole('tab', { name: /Membres/ })).toContainText('2')
    await expect(guest.page.getByRole('tab', { name: /Membres/ })).toContainText('2')

    // L'invité vote pour C → C (2 votes) passe devant B (1 vote), en direct chez l'hôte.
    const rowC = queuePanel(guest.page).locator('li.group', { hasText: C })
    await rowC.getByRole('button', { pressed: false }).click()
    await expect(rowC.getByRole('button', { pressed: true })).toContainText('2')
    await expect.poll(() => upNextTitles(guest.page)).toEqual([C, B])
    await expect.poll(() => upNextTitles(host.page)).toEqual([C, B])

    // Couleur fixe par personne : même couleur pour un même auteur des deux côtés.
    const fade = (p: typeof host.page) => queuePanel(p).locator('li.group', { hasText: B }).evaluate(el => getComputedStyle(el).backgroundImage)
    expect(await fade(guest.page)).toBe(await fade(host.page))

    // Retirer son vote → retour à l'ordre FIFO.
    await rowC.getByRole('button', { pressed: true }).click()
    await expect.poll(() => upNextTitles(host.page)).toEqual([B, C])

    // Un ajout de l'invité arrive chez l'hôte.
    await addTrack(guest.page, D)
    await expect(queuePanel(host.page).locator('li.group', { hasText: D }).first()).toBeVisible()

    await guest.context.close()
    await host.context.close()
  })

  test('fil d’activité : arrivée, vote et ajout d’un invité chez l’hôte', async ({ browser }) => {
    const host = await newUser(browser)
    const code = await createRoom(host.page)
    await addTrack(host.page, A)
    await addTrack(host.page, B)
    const feed = host.page.locator('ul[aria-live="polite"]')

    const guest = await newUser(browser)
    await goto(guest.page, `/room/${code}`)
    await expect(nowPlayingRow(guest.page)).toContainText(A)
    await expect(feed).toContainText('a rejoint la room')

    const rowB = queuePanel(guest.page).locator('li.group', { hasText: B })
    await rowB.getByRole('button', { pressed: false }).click()
    await expect(feed).toContainText(`a voté pour « ${B} »`)

    // L'ajout ne compte pas en plus le vote automatique de l'ajouteur.
    await addTrack(guest.page, C)
    await expect(feed).toContainText(`a ajouté « ${C} »`)
    await expect(feed).not.toContainText(`a voté pour « ${C} »`)

    // Le nom affiché est un nom d'animal, plus « User-XXXX ».
    await expect(feed).not.toContainText('User-')
    // Ses propres actions ne s'affichent pas chez soi.
    await expect(guest.page.locator('ul[aria-live="polite"]')).not.toContainText(`« ${C} »`)

    await guest.context.close()
    await host.context.close()
  })

  test('clics rapides sur le vote : affichage immédiat, un seul appel serveur', async ({ browser }) => {
    const host = await newUser(browser)
    const code = await createRoom(host.page)
    await addTrack(host.page, A)
    await addTrack(host.page, B)
    await addTrack(host.page, C)

    const guest = await newUser(browser)
    await goto(guest.page, `/room/${code}`)
    await expect.poll(() => upNextTitles(guest.page)).toEqual([B, C])

    const calls: string[] = []
    guest.page.on('request', (r) => {
      if (r.url().includes('/api/vote')) calls.push(r.postData() ?? '')
    })
    const vote = queuePanel(guest.page).locator('li.group', { hasText: C }).locator('button[aria-pressed]')

    // 5 clics en rafale (vote, dévote, vote, dévote, vote) : l'état bascule à
    // chaque clic côté client, sans attendre le serveur.
    for (let i = 0; i < 5; i++) {
      await vote.click()
      await expect(vote).toHaveAttribute('aria-pressed', i % 2 === 0 ? 'true' : 'false', { timeout: 300 })
    }
    expect(calls).toHaveLength(0) // rien n'est encore parti

    // Une fois la rafale finie : UN appel, avec l'état final voulu.
    await expect.poll(() => calls.length).toBe(1)
    expect(JSON.parse(calls[0]!)).toMatchObject({ voted: true })
    await expect.poll(() => upNextTitles(host.page)).toEqual([C, B])

    // Nombre pair de clics : retour à l'état de départ, aucun appel.
    await vote.click()
    await vote.click()
    await guest.page.waitForTimeout(1200)
    expect(calls).toHaveLength(1)
    await expect(vote).toHaveAttribute('aria-pressed', 'true')

    // Rechargement : le vote est bien enregistré côté serveur.
    await guest.page.reload()
    await expect(queuePanel(guest.page).locator('li.group', { hasText: C }).locator('button[aria-pressed]')).toHaveAttribute('aria-pressed', 'true')

    await guest.context.close()
    await host.context.close()
  })

  test('vote pour passer : à 2 membres, un vote suffit', async ({ browser }) => {
    const host = await newUser(browser)
    const code = await createRoom(host.page)
    await addTrack(host.page, A)
    await addTrack(host.page, B)

    const guest = await newUser(browser)
    await goto(guest.page, `/room/${code}`)
    await expect(nowPlayingRow(guest.page)).toContainText(A)
    await expect(host.page.getByRole('tab', { name: /Membres/ })).toContainText('2')

    await guest.page.getByRole('button', { name: 'Voter pour passer' }).click()
    await expect(nowPlayingRow(host.page)).toContainText(B)
    await expect(nowPlayingRow(guest.page)).toContainText(B)

    await guest.context.close()
    await host.context.close()
  })

  test('l’hôte passe le morceau, l’historique le garde', async ({ browser }) => {
    const host = await newUser(browser)
    await createRoom(host.page)
    await addTrack(host.page, A)
    await addTrack(host.page, B)

    await host.page.getByRole('button', { name: 'Morceau suivant' }).click()
    await host.page.getByRole('button', { name: 'Passer la musique' }).click()
    await expect(nowPlayingRow(host.page)).toContainText(B)

    await host.page.getByRole('tab', { name: /Historique/ }).click()
    await expect(queuePanel(host.page).locator('li', { hasText: A }).filter({ visible: true }).first()).toBeVisible()

    await host.context.close()
  })

  test('mode TV, repli du panneau, progression et rechargement', async ({ browser }) => {
    const host = await newUser(browser)
    const code = await createRoom(host.page)
    await addTrack(host.page, A)

    // Barre de progression : transform (jamais width) → animable sans à-coups.
    const fill = host.page.locator('.overflow-hidden.rounded-full > [style*="translateX"]').first()
    await expect(fill).toHaveAttribute('style', /translateX\(/)

    // Mode TV puis sortie.
    await host.page.getByRole('button', { name: 'Mode TV' }).click()
    const exitTv = host.page.getByRole('button', { name: 'Quitter le mode TV' })
    await expect(exitTv).toBeVisible()
    await exitTv.click()
    await expect(exitTv).toHaveCount(0)

    // Panneau : repli puis réouverture.
    await host.page.getByRole('button', { name: 'Réduire le panneau' }).click()
    await expect(host.page.getByRole('button', { name: 'Afficher le panneau' })).toBeVisible()
    await host.page.getByRole('button', { name: 'Afficher le panneau' }).click()
    await expect(host.page.getByRole('tab', { name: /Playlist/ })).toBeInViewport()

    // Rechargement : toujours hôte, file intacte.
    await host.page.reload()
    await expect(host.page.getByText('Vous êtes l\'hôte de cette room.')).toBeVisible({ timeout: 30_000 })
    await expect(nowPlayingRow(host.page)).toContainText(A)

    // L'accueil propose de revenir dans la room.
    await goto(host.page, '/')
    await expect(host.page.getByRole('button', { name: /Revenir dans votre room/ })).toContainText(code)

    await host.context.close()
  })

  test('panneau en tiroir sur grand écran, décalage sur écran plus étroit', async ({ browser }) => {
    // Centre horizontal de la barre de progression, une fois la transition finie.
    const center = async (page: Page) => {
      await page.waitForTimeout(500)
      return page.locator('.max-w-md').first().evaluate((el) => {
        const r = el.getBoundingClientRect()
        return Math.round(r.left + r.width / 2)
      })
    }
    const toggle = async (page: Page) => {
      const collapse = page.getByRole('button', { name: 'Réduire le panneau' })
      if (await collapse.isVisible()) await collapse.click()
      else await page.getByRole('button', { name: 'Afficher le panneau' }).click()
    }

    // 1920×1000 : la scène tient à gauche du panneau → rien ne bouge.
    const wide = await newUser(browser, { viewport: { width: 1920, height: 1000 } })
    await createRoom(wide.page)
    await addTrack(wide.page, A)
    const open = await center(wide.page)
    expect(open).toBe(960)
    await toggle(wide.page)
    expect(await center(wide.page)).toBe(open)
    await wide.context.close()

    // 1280×800 : pas la place → la scène se recentre à gauche du panneau.
    const narrow = await newUser(browser, { viewport: { width: 1280, height: 800 } })
    await createRoom(narrow.page)
    await addTrack(narrow.page, A)
    expect(await center(narrow.page)).toBe(440)
    await toggle(narrow.page)
    expect(await center(narrow.page)).toBe(640)
    await narrow.context.close()
  })

  test('sans WebGL : la room fonctionne avec le disque 2D (pas d’erreur 500)', async ({ browser }) => {
    // Le projet desktop tourne avec --disable-webgl (cf. playwright.config).
    const host = await newUser(browser)
    const code = await createRoom(host.page)
    await addTrack(host.page, A)

    // Lien direct vers la room (le cas qui plantait) pour un second appareil.
    const guest = await newUser(browser)
    await goto(guest.page, `/room/${code}`)
    await expect(nowPlayingRow(guest.page)).toContainText(A)
    await expect(guest.page.locator('.vinyl-fallback img')).toHaveAttribute('src', /sample-cover\.svg/)
    await expect(guest.page.locator('canvas')).toHaveCount(0)
    await expect(guest.page.getByText('Internal Server Error')).toHaveCount(0)

    await guest.context.close()
    await host.context.close()
  })

  test('room inexistante : message et retour à l’accueil', async ({ browser }) => {
    const user = await newUser(browser)
    await goto(user.page, '/room/NOPE00')
    await expect(user.page.getByText(/n'existe pas|a été fermée/)).toBeVisible({ timeout: 30_000 })
    await user.context.close()
  })
})
