/**
 * Mémorise la dernière room où l'utilisateur est allé (code en localStorage) et,
 * sur la home, va lire côté Supabase si elle EXISTE ENCORE + ses stats (titres,
 * présents, durée en file) pour proposer d'y revenir.
 *
 * Lecture seule via le client anon (RLS lecture OK). Si la room a disparu (cron),
 * on nettoie le localStorage et on ne propose rien.
 */
const KEY = 'platine:lastRoom'
const ONLINE_MS = 60_000

export interface LastRoom {
  code: string
  trackCount: number
  memberCount: number
  /** Durée totale des morceaux en file (secondes) — approximation « temps restant ». */
  totalDuration: number
}

/** Enregistre la room courante comme « dernière room » (appelé depuis la room). */
export function rememberLastRoom(code: string) {
  if (import.meta.client && code) localStorage.setItem(KEY, code)
}

export function useLastRoom() {
  const supabase = useSupabaseClient()
  const room = ref<LastRoom | null>(null)

  async function load() {
    if (!import.meta.client) return
    const code = localStorage.getItem(KEY)?.trim()
    if (!code) return

    const [{ data: exists }, { data: tracks }, { data: members }] = await Promise.all([
      supabase.from('rooms').select('id').eq('id', code).maybeSingle(),
      supabase.from('tracks').select('duration').eq('room_id', code),
      supabase.from('members').select('last_seen').eq('room_id', code)
    ])

    // Room disparue → on oublie et on ne propose rien.
    if (!exists) {
      localStorage.removeItem(KEY)
      room.value = null
      return
    }

    const cutoff = Date.now() - ONLINE_MS
    room.value = {
      code,
      trackCount: (tracks ?? []).length,
      memberCount: (members ?? []).filter(m => new Date(m.last_seen).getTime() > cutoff).length,
      totalDuration: (tracks ?? []).reduce((acc, t) => acc + (t.duration ?? 0), 0)
    }
  }

  onMounted(load)
  return { room }
}
