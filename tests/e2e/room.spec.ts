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
