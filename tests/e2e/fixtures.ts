import { randomUUID } from 'node:crypto'
import { test as base, expect, type Browser, type BrowserContext, type Page } from '@playwright/test'

/** Résultats de recherche simulés (aucun appel à l'API YouTube). */
export const FAKE_TRACKS = [
  { videoId: 'e2eAAAAAAA1', title: 'Néons de minuit', channel: 'Les Ondes', duration: 201 },
  { videoId: 'e2eBBBBBBB2', title: 'Sable chaud', channel: 'Duo Polaire', duration: 187 },
  { videoId: 'e2eCCCCCCC3', title: 'Papier peint', channel: 'Moquette', duration: 242 },
  { videoId: 'e2eDDDDDDD4', title: 'Grand large', channel: 'Kilomètre Zéro', duration: 175 }
].map(t => ({ ...t, thumbnail: '/sample-cover.svg' }))

/**
 * Nouvel utilisateur = nouveau contexte navigateur : localStorage propre donc
 * uid anonyme propre, et une IP fictive à lui (x-vercel-forwarded-for, que le
 * serveur préfère pour le rate limit et que Vercel écrase en production).
 */
export async function newUser(
  browser: Browser,
  opts: Parameters<Browser['newContext']>[0] = {},
  { firstVisit = false } = {}
) {
  const context = await browser.newContext({
    locale: 'fr-FR',
    ...opts,
    extraHTTPHeaders: { 'x-vercel-forwarded-for': `10.${rnd()}.${rnd()}.${rnd()}` }
  })
  // Un nouveau contexte = un premier visiteur : l'accueil ouvrirait la modale
  // « Nouveautés » par-dessus tout. On la marque comme vue, sauf pour le test
  // qui vérifie justement son affichage (firstVisit).
  if (!firstVisit) {
    await context.addInitScript(() => localStorage.setItem('platine:whatsnew:off', '1'))
  }
  await stubExternal(context)
  const page = await context.newPage()
  return { context, page }
}

const rnd = () => Math.floor(Math.random() * 254) + 1

/** Bloque YouTube (lecteur, vignettes) et simule /api/search. */
export async function stubExternal(context: BrowserContext) {
  await context.route(/(youtube\.com|youtube-nocookie\.com|ytimg\.com|googlevideo\.com|ggpht\.com)/, route => route.abort())
  await context.route('**/api/search?**', (route) => {
    const q = new URL(route.request().url()).searchParams.get('q')?.toLowerCase() ?? ''
    const hits = FAKE_TRACKS.filter(t => t.title.toLowerCase().includes(q) || q === '*')
    return route.fulfill({ json: hits.length ? hits : FAKE_TRACKS })
  })
}

/**
 * Navigue puis attend la fin de l'hydratation Nuxt : l'accueil est pré-rendu,
 * donc ses boutons sont visibles avant d'être actifs (un clic trop tôt est perdu).
 */
export async function goto(page: Page, url: string) {
  await page.goto(url)
  await page.waitForFunction(() => {
    const app = (document.querySelector('#__nuxt') as { __vue_app__?: { config: { globalProperties: { $nuxt?: { isHydrating?: boolean } } } } } | null)?.__vue_app__
    return !!app && app.config.globalProperties.$nuxt?.isHydrating === false
  })
}

/** Crée une room depuis l'accueil (mode « Chacun son ordi ») et renvoie son code. */
export async function createRoom(page: Page): Promise<string> {
  await goto(page, '/')
  await page.getByRole('button', { name: 'Créer une room' }).click()
  await page.getByRole('button', { name: /Chacun son ordi/ }).click()
  await page.waitForURL(/\/room\/[A-Z0-9]{6}$/, { timeout: 30_000 })
  const code = page.url().split('/').pop()!
  await expect(page.getByText('Vous êtes l\'hôte de cette room.')).toBeVisible({ timeout: 30_000 })
  return code
}

/** Ajoute un morceau via l'onglet Recherche (résultats simulés). */
export async function addTrack(page: Page, title: string) {
  await page.getByRole('tab', { name: /Recherche/ }).click()
  const input = page.getByPlaceholder(/Rechercher sur YouTube/)
  await input.fill(title)
  await input.press('Enter')
  await page.getByRole('button', { name: new RegExp(title) }).first().click()
  await page.getByRole('tab', { name: /Playlist/ }).click()
  await expect(queuePanel(page).locator('li.group', { hasText: title }).first()).toBeVisible()
}

/** Le panneau de la file. Par son rôle : exclut l'autre <aside>, caché (mode TV). */
export const queuePanel = (page: Page) => page.getByRole('complementary')

/** Ligne « En lecture » du panneau. */
export const nowPlayingRow = (page: Page) => queuePanel(page).locator('li.now-playing')

/** Titres de la file à venir, dans l'ordre affiché (hors morceau en lecture). */
export async function upNextTitles(page: Page): Promise<string[]> {
  return queuePanel(page).locator('li.group:not(.now-playing) .marquee').allInnerTexts()
}

export const test = base
export { expect, randomUUID }
