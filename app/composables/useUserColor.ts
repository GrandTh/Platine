/**
 * Couleur déterministe à partir d'un identifiant anonyme.
 * Pas de stockage : la même uid donne toujours la même couleur, donc la
 * bordure d'un morceau reste cohérente même si l'auteur a quitté la room.
 */
// Palette des membres : la couleur d'un membre = palette[hash(uid)].
export const COLOR_PALETTE = [
  '#f43f5e', // rose
  '#fb923c', // orange
  '#facc15', // jaune
  '#4ade80', // vert
  '#2dd4bf', // teal
  '#38bdf8', // bleu clair
  '#818cf8', // indigo
  '#c084fc', // violet
  '#f472b6', // fuchsia
  '#a3e635', // lime
  '#ef4444', // rouge
  '#f97316', // orange foncé
  '#eab308', // or
  '#84cc16', // vert citron
  '#22c55e', // vert émeraude
  '#10b981', // émeraude
  '#14b8a6', // turquoise
  '#06b6d4', // cyan
  '#0ea5e9', // bleu ciel
  '#3b82f6', // bleu
  '#6366f1', // indigo vif
  '#8b5cf6', // violet vif
  '#a855f7', // pourpre
  '#d946ef', // magenta
  '#ec4899', // rose vif
  '#f59e0b', // ambre
  '#65a30d', // olive
  '#0891b2', // cyan foncé
  '#7c3aed', // violet profond
  '#e11d48' // framboise
]

export function userColor(uid: string): string {
  let hash = 0
  for (let i = 0; i < uid.length; i++) {
    hash = (hash * 31 + uid.charCodeAt(i)) | 0
  }
  return COLOR_PALETTE[Math.abs(hash) % COLOR_PALETTE.length]!
}

// Noms de repli : animal + adjectif, déduits de l'uid (comme la couleur) →
// le même membre garde le même nom partout, sans rien stocker. Paires FR/EN
// alignées : un même uid donne « Loutre cosmique » en FR, « Cosmic Otter » en
// EN. Adjectifs choisis invariables en genre (pas d'accord à gérer en FR).
const ANIMALS: ReadonlyArray<readonly [string, string]> = [
  ['Loutre', 'Otter'], ['Renard', 'Fox'], ['Panda', 'Panda'], ['Hibou', 'Owl'],
  ['Koala', 'Koala'], ['Lynx', 'Lynx'], ['Tigre', 'Tiger'], ['Pingouin', 'Penguin'],
  ['Dauphin', 'Dolphin'], ['Raton laveur', 'Raccoon'], ['Paresseux', 'Sloth'], ['Lama', 'Llama'],
  ['Flamant', 'Flamingo'], ['Hérisson', 'Hedgehog'], ['Castor', 'Beaver'], ['Phoque', 'Seal'],
  ['Faucon', 'Falcon'], ['Corbeau', 'Raven'], ['Loup', 'Wolf'], ['Ours', 'Bear'],
  ['Lapin', 'Rabbit'], ['Chat', 'Cat'], ['Gecko', 'Gecko'], ['Caméléon', 'Chameleon'],
  ['Poulpe', 'Octopus'], ['Requin', 'Shark'], ['Baleine', 'Whale'], ['Zèbre', 'Zebra'],
  ['Girafe', 'Giraffe'], ['Kangourou', 'Kangaroo'], ['Lémurien', 'Lemur'], ['Capybara', 'Capybara'],
  ['Axolotl', 'Axolotl'], ['Tatou', 'Armadillo'], ['Yack', 'Yak'], ['Morse', 'Walrus']
]
const ADJECTIVES: ReadonlyArray<readonly [string, string]> = [
  ['cosmique', 'Cosmic'], ['magique', 'Magic'], ['sauvage', 'Wild'], ['mystique', 'Mystic'],
  ['électrique', 'Electric'], ['timide', 'Shy'], ['rebelle', 'Rebel'], ['stellaire', 'Stellar'],
  ['funky', 'Funky'], ['punk', 'Punk'], ['rapide', 'Swift'], ['calme', 'Calm'],
  ['sage', 'Wise'], ['agile', 'Nimble'], ['féroce', 'Fierce'], ['solaire', 'Solar'],
  ['lunaire', 'Lunar'], ['atomique', 'Atomic'], ['héroïque', 'Heroic'], ['fantastique', 'Fantastic'],
  ['chic', 'Chic'], ['zen', 'Zen'], ['groovy', 'Groovy'], ['turbo', 'Turbo'],
  ['disco', 'Disco'], ['intrépide', 'Fearless'], ['galactique', 'Galactic'], ['légendaire', 'Legendary']
]

function hashOf(s: string, seed: number): number {
  let hash = seed
  for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) | 0
  return Math.abs(hash)
}

/** Nom de repli lisible quand le membre n'a pas choisi de pseudo :
 *  « Loutre cosmique » (fr) / « Cosmic Otter » (en), stable pour un uid. */
export function funName(uid: string, locale = 'fr'): string {
  const [animalFr, animalEn] = ANIMALS[hashOf(uid, 7) % ANIMALS.length]!
  const [adjFr, adjEn] = ADJECTIVES[hashOf(uid, 13) % ADJECTIVES.length]!
  return locale.startsWith('en') ? `${adjEn} ${animalEn}` : `${animalFr} ${adjFr}`
}
