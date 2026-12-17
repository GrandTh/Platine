import type { Ref } from 'vue'
import type { Member } from '~/composables/useMembers'
import type { QueueTrack } from '~/composables/useQueue'

/**
 * Fil d'activité de la room : « Sam a voté pour X », « Léa a ajouté Y »,
 * « Tom a rejoint la room ».
 *
 * Aucun nouvel échange réseau : on compare l'état temps réel déjà reçu (file,
 * votes, membres) avec l'état précédent, et chaque différence devient une
 * ligne. Ses propres actions ne s'affichent pas (on sait ce qu'on a fait).
 *
 * - Ajout : le vote automatique de l'ajouteur n'est jamais annoncé (même
 *   s'il arrive après le morceau, dans une synchro suivante).
 *   Plusieurs ajouts d'un coup (import de playlist) → une seule ligne.
 * - Les lignes s'effacent seules après LIFETIME_MS ; MAX_ITEMS au plus.
 * - Rien n'est émis pendant le chargement initial (ARM_DELAY_MS) : sinon
 *   tout l'état de la room arriverait comme des nouveautés.
 */

export type ActivityKind = 'voted' | 'added' | 'addedMany' | 'joined'

export interface ActivityItem {
  id: number
  uid: string
  kind: ActivityKind
  title?: string
  count?: number
}

const LIFETIME_MS = 5000
const MAX_ITEMS = 5
const ARM_DELAY_MS = 2500

export function useActivity(
  tracks: Ref<QueueTrack[]>,
  members: Ref<Member[]>,
  selfUid: string
) {
  const items = ref<ActivityItem[]>([])
  let nextId = 1
  let armed = false
  const timers = new Map<number, ReturnType<typeof setTimeout>>()

  function remove(id: number) {
    items.value = items.value.filter(i => i.id !== id)
    clearTimeout(timers.get(id))
    timers.delete(id)
  }

  /** Ajoute une ligne (utilisé aussi par les boutons de debug). */
  function push(item: Omit<ActivityItem, 'id'>) {
    const id = nextId++
    const next = [...items.value, { ...item, id }]
    // Trop de lignes : la plus ancienne part la première.
    while (next.length > MAX_ITEMS) {
      const old = next.shift()!
      clearTimeout(timers.get(old.id))
      timers.delete(old.id)
    }
    items.value = next
    timers.set(id, setTimeout(() => remove(id), LIFETIME_MS))
  }

  // ── File et votes ──
  let prevTracks = new Map<string, Set<string>>()
  watch(tracks, (list) => {
    const current = new Map(list.map(t => [t.id, new Set(t.voters)]))
    if (armed) {
      const addedBy = new Map<string, QueueTrack[]>()
      for (const t of list) {
        const before = prevTracks.get(t.id)
        if (!before) {
          if (t.addedBy !== selfUid) addedBy.set(t.addedBy, [...(addedBy.get(t.addedBy) ?? []), t])
          for (const v of t.voters) {
            if (v !== selfUid && v !== t.addedBy) push({ uid: v, kind: 'voted', title: t.title })
          }
          continue
        }
        // Le vote de l'ajouteur sur son propre morceau arrive souvent APRÈS le
        // morceau (synchro suivante) : on ne l'annonce jamais, sinon « X a
        // ajouté Y » était suivi de « X a voté pour Y ».
        for (const v of t.voters) {
          if (!before.has(v) && v !== selfUid && v !== t.addedBy) push({ uid: v, kind: 'voted', title: t.title })
        }
      }
      for (const [uid, added] of addedBy) {
        push(added.length === 1
          ? { uid, kind: 'added', title: added[0]!.title }
          : { uid, kind: 'addedMany', count: added.length })
      }
    }
    prevTracks = current
  }, { immediate: true })

  // ── Arrivées ──
  let prevMembers = new Set<string>()
  watch(members, (list) => {
    const current = new Set(list.map(m => m.uid))
    if (armed) {
      for (const uid of current) {
        if (!prevMembers.has(uid) && uid !== selfUid) push({ uid, kind: 'joined' })
      }
    }
    prevMembers = current
  }, { immediate: true })

  onMounted(() => {
    setTimeout(() => {
      armed = true
    }, ARM_DELAY_MS)
  })
  onBeforeUnmount(() => {
    for (const t of timers.values()) clearTimeout(t)
    timers.clear()
  })

  return { items, push, remove }
}
