/**
 * Admin : passe le morceau en cours d'une room (skip). Réservé aux admins.
 * Reproduit la logique de `advance()` côté client : on retire le morceau courant
 * et on désigne le suivant selon le MÊME tri (votes desc → 0-vote mélangé par la
 * graine → FIFO). Service role.
 */
import { serverSupabaseServiceRole } from '#supabase/server'
import type { Database } from '~/types/database.types'
// Tri partagé client/serveur (compareQueue) → shared/utils/queue.ts (auto-importé).

export default defineEventHandler(async (event): Promise<{ ok: true, next: string | null }> => {
  await requireAdmin(event)
  const body = await readBody(event)
  const roomId = (body?.roomId as string | undefined)?.trim()
  if (!roomId) throw createError({ statusCode: 400, statusMessage: 'roomId requis' })

  const supabase = serverSupabaseServiceRole<Database>(event)
  const { data: room } = await supabase
    .from('rooms').select('current_track_id, shuffle_seed').eq('id', roomId).maybeSingle()
  if (!room) throw createError({ statusCode: 404, statusMessage: 'Room introuvable' })

  const { data: tracks } = await supabase
    .from('tracks').select('id, created_at').eq('room_id', roomId)
  const list = tracks ?? []

  // Votes par morceau.
  const ids = list.map(t => t.id)
  const votes = new Map<string, number>()
  if (ids.length) {
    const { data: v } = await supabase.from('votes').select('track_id').in('track_id', ids)
    for (const row of v ?? []) votes.set(row.track_id, (votes.get(row.track_id) ?? 0) + 1)
  }

  const seed = room.shuffle_seed
  const key = (t: { id: string, created_at: string }) => ({ id: t.id, votes: votes.get(t.id) ?? 0, createdAt: new Date(t.created_at).getTime() })
  const sorted = [...list].sort((a, b) => compareQueue(key(a), key(b), seed))

  const current = room.current_track_id
  const next = sorted.find(t => t.id !== current)?.id ?? null

  await supabase.from('rooms').update({ current_track_id: next }).eq('id', roomId)
  if (current) {
    // Historique avant suppression du morceau passé.
    const { data: cur } = await supabase
      .from('tracks').select(HISTORY_SELECT).eq('id', current).maybeSingle()
    if (cur) await recordHistory(supabase, [cur])
    await supabase.from('tracks').delete().eq('id', current)
  }

  return { ok: true, next }
})
