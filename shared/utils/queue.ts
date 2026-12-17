/**
 * Helpers de file PARTAGÉS client ↔ serveur (auto-importés dans `app/` et
 * `server/` par Nuxt). Le tri de la file est reproduit à deux endroits (client
 * `useQueue` pour l'affichage, serveur `admin/room/skip` pour le skip admin) :
 * ces briques DOIVENT être identiques des deux côtés, d'où la source unique ici.
 */

/**
 * Rang pseudo-aléatoire déterministe (FNV-1a) à partir d'un id + graine partagée.
 * Même graine → même ordre pour tous les clients ET côté serveur. Utilisé pour
 * mélanger les morceaux à 0 vote de façon reproductible.
 */
export function seededRank(id: string, seed: string): number {
  let h = 2166136261
  const s = id + seed
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** Ce dont le tri a besoin pour un morceau : id, nb de votes, date d'ajout (ms). */
export interface QueueSortKey {
  id: string
  votes: number
  createdAt: number
}

/**
 * Ordre de la file, identique client et serveur : plus de votes d'abord. À
 * égalité de votes :
 *  - morceaux à 0 vote + shuffle actif (seed) → ordre pseudo-aléatoire partagé
 *  - sinon → le plus ancien d'abord (FIFO).
 * Les morceaux votés gardent donc toujours la priorité sur les 0-vote.
 */
export function compareQueue(a: QueueSortKey, b: QueueSortKey, seed?: string | null): number {
  if (b.votes !== a.votes) return b.votes - a.votes
  if (seed && a.votes === 0) return seededRank(a.id, seed) - seededRank(b.id, seed)
  return a.createdAt - b.createdAt
}

/**
 * Quorum du vote pour passer : 50 % de toute la room (hôte inclus dans le
 * total), arrondi au supérieur, minimum 1. Ex. 3 membres → 2 votes.
 */
export function skipQuorum(memberCount: number): number {
  return Math.max(1, Math.ceil(memberCount / 2))
}

/**
 * Votants affichés = votants connus du serveur, corrigés par l'intention
 * locale de l'utilisateur (vote en attente d'envoi). `want` indéfini : aucune
 * intention en attente → l'état serveur tel quel.
 */
export function withVoteIntent(voters: string[], uid: string, want: boolean | undefined): string[] {
  if (want === undefined) return voters
  const has = voters.includes(uid)
  if (want && !has) return [...voters, uid]
  if (!want && has) return voters.filter(v => v !== uid)
  return voters
}
