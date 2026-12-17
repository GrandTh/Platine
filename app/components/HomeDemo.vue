<script setup lang="ts">
/**
 * Démo de l'accueil : une room fictive qui vit toute seule.
 * La file se remplit, les votes réordonnent, le plus voté passe en lecture et
 * la couleur de la « pochette » change à chaque morceau (comme dans une vraie
 * room). Titres et artistes inventés.
 * Si l'utilisateur coupe les animations (prefers-reduced-motion), la démo reste
 * figée en milieu de morceau, file déjà remplie.
 */
const { t } = useI18n()

interface DemoTrack { title: string, artist: string, color: string }
interface QueueItem { tid: number, by: number, votes: number, key: number }

const TRACKS: DemoTrack[] = [
  { title: 'Néons', artist: 'Les Ondes', color: '#c27a3e' },
  { title: 'Minuit pile', artist: 'Clara Soleil', color: '#4f7fbf' },
  { title: 'Sable chaud', artist: 'Duo Polaire', color: '#c9a23e' },
  { title: 'Papier peint', artist: 'Moquette', color: '#b8406f' },
  { title: 'Grand large', artist: 'Kilomètre Zéro', color: '#4f9a6a' },
  { title: 'Ligne de fuite', artist: 'Les Trams', color: '#8a6fc0' }
]
// Index 3 = l'utilisateur lui-même (« Vous »).
const YOU = 3
const PEOPLE = [
  { name: 'Léa', color: '#d6a85f' },
  { name: 'Sam', color: '#7fa6d9' },
  { name: 'Nico', color: '#c98bb0' },
  { name: '', color: '#7fbf9a' }
]
const SONG = 60 // ticks de 200 ms → 12 s par morceau
const MAX_QUEUE = 3

type DemoEvent = { kind: 'added' | 'voted', who: number, tid: number } | { kind: 'next', tid: number }

const now = ref(0)
const tick = ref(23)
const next = ref(3)
const seq = ref(3)
const fresh = ref(-1)
const queue = ref<QueueItem[]>([
  { tid: 1, by: 1, votes: 2, key: 1 },
  { tid: 2, by: 2, votes: 1, key: 2 }
])
const event = ref<DemoEvent>({ kind: 'voted', who: 1, tid: 1 })

function pickTrack() {
  for (let i = 0; i < TRACKS.length; i++) {
    const c = (next.value + i) % TRACKS.length
    if (c !== now.value && !queue.value.some(q => q.tid === c)) return c
  }
  return next.value
}

function step() {
  const tk = tick.value + 1
  const person = (tk + seq.value) % PEOPLE.length
  if (tk >= SONG) {
    tick.value = 0
    const [head, ...rest] = queue.value
    if (!head) return
    now.value = head.tid
    queue.value = rest
    fresh.value = -1
    event.value = { kind: 'next', tid: head.tid }
    return
  }
  tick.value = tk
  if ((tk === 8 || tk === 22 || tk === 46) && queue.value.length < MAX_QUEUE) {
    const tid = pickTrack()
    seq.value += 1
    next.value = (tid + 1) % TRACKS.length
    fresh.value = seq.value
    queue.value = [...queue.value, { tid, by: person, votes: 0, key: seq.value }]
    event.value = { kind: 'added', who: person, tid }
    return
  }
  if ((tk === 32 || tk === 54) && queue.value.length > 1) {
    const target = queue.value[queue.value.length - 1]!
    queue.value = queue.value
      .map(q => (q.key === target.key ? { ...q, votes: q.votes + 2 } : q))
      .sort((a, b) => b.votes - a.votes)
    fresh.value = -1
    event.value = { kind: 'voted', who: person, tid: target.tid }
  }
}

let timer: ReturnType<typeof setInterval> | null = null
let mq: MediaQueryList | null = null
function start() {
  if (!timer) timer = setInterval(step, 200)
}
function stop() {
  if (timer) clearInterval(timer)
  timer = null
}
function onMotionPref() {
  if (mq?.matches) stop()
  else start()
}
onMounted(() => {
  mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  mq.addEventListener('change', onMotionPref)
  onMotionPref()
})
onBeforeUnmount(() => {
  stop()
  mq?.removeEventListener('change', onMotionPref)
})

const playing = computed(() => TRACKS[now.value]!)
const glow = computed(() => {
  const hx = playing.value.color.slice(1)
  const rgb = [0, 2, 4].map(i => parseInt(hx.slice(i, i + 2), 16)).join(',')
  return `radial-gradient(closest-side, rgba(${rgb}, 0.28), transparent)`
})
const items = computed(() => queue.value.map(q => ({
  ...q,
  track: TRACKS[q.tid]!,
  person: PEOPLE[q.by]!,
  isYou: q.by === YOU
})))
const personName = (i: number) => (i === YOU ? t('home.demo.you') : PEOPLE[i]!.name)
const eventLine = computed(() => {
  const e = event.value
  const title = TRACKS[e.tid]!.title
  if (e.kind === 'next') return { name: '', color: '', text: t('home.demo.next', { title }) }
  const you = e.who === YOU
  const key = e.kind === 'added' ? (you ? 'home.demo.addedYou' : 'home.demo.added') : (you ? 'home.demo.votedYou' : 'home.demo.voted')
  return { name: personName(e.who), color: PEOPLE[e.who]!.color, text: t(key, { title }) }
})
</script>

<template>
  <div
    class="intro-rise relative flex min-w-0 flex-col items-center"
    style="--intro-d: 0s"
    :aria-label="t('home.demo.aria')"
    role="img"
  >
    <!-- Lueur teintée par la pochette en lecture -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute left-1/2 top-[130px] h-[400px] w-[min(480px,100%)] xl:top-[165px] xl:h-[500px] xl:w-[min(600px,100%)] -translate-x-1/2 -translate-y-1/2 transition-[background] duration-1000"
      :style="{ background: glow }"
    />

    <svg
      viewBox="0 0 400 330"
      class="relative block w-full max-w-[330px] overflow-visible xl:max-w-[420px]"
      aria-hidden="true"
    >
      <!-- intro-disc : démarrage progressif à l'arrivée sur le site (main.css) -->
      <g class="demo-spin intro-disc">
        <circle
          cx="170"
          cy="170"
          r="150"
          fill="var(--color-surface)"
          stroke="var(--color-line-strong)"
        />
        <circle
          v-for="r in [132, 114, 96, 78]"
          :key="r"
          cx="170"
          cy="170"
          :r="r"
          fill="none"
          stroke="var(--color-surface-3)"
        />
        <circle
          cx="170"
          cy="170"
          r="48"
          :fill="playing.color"
          class="transition-[fill] duration-1000"
        />
        <rect
          x="150"
          y="150"
          width="8"
          height="3"
          rx="1.5"
          fill="var(--color-ground)"
          opacity=".5"
        />
        <circle
          cx="170"
          cy="170"
          r="4"
          fill="var(--color-ground)"
        />
      </g>
      <!-- Bras de lecture : pivote autour de son axe (352, 40) pour se poser
           sur le disque à l'arrivée sur le site (intro-arm, main.css). -->
      <g class="intro-arm">
        <circle
          cx="352"
          cy="40"
          r="16"
          fill="none"
          stroke="var(--color-ink-3)"
          stroke-width="1.5"
        />
        <circle
          cx="352"
          cy="40"
          r="5"
          fill="var(--color-ink)"
        />
        <path
          d="M352 40 L360 200 L298 280"
          fill="none"
          stroke="var(--color-ink)"
          stroke-width="2.2"
          stroke-linecap="round"
        />
        <rect
          x="286"
          y="272"
          width="18"
          height="30"
          rx="3"
          transform="rotate(35 295 287)"
          fill="var(--color-ink)"
        />
      </g>
    </svg>

    <div class="relative -mt-7 flex w-full max-w-[380px] flex-col xl:max-w-[460px] gap-2.5 rounded-xl border border-line bg-surface px-4 py-3.5 shadow-lift">
      <div class="flex items-center gap-3">
        <UIcon
          name="i-lucide-audio-lines"
          class="size-4 shrink-0"
          :style="{ color: playing.color }"
        />
        <div class="flex min-w-0 flex-1 flex-col">
          <span class="truncate text-[15px] font-medium">{{ playing.title }}</span>
          <span class="truncate text-sm text-ink-2">{{ playing.artist }}</span>
        </div>
        <span class="shrink-0 text-sm text-ink-2">{{ t('home.demo.nowPlaying') }}</span>
      </div>
      <div class="relative h-[3px] overflow-hidden rounded-full bg-line">
        <div
          class="absolute inset-0 origin-left rounded-full"
          :class="tick > 0 && 'demo-progress'"
          :style="{ background: playing.color, transform: `scaleX(${tick / SONG})` }"
        />
      </div>
      <ol class="mt-0.5 flex min-h-[132px] flex-col">
        <li
          v-for="item in items"
          :key="item.key"
          class="flex h-11 items-center gap-2.5 border-t border-surface-3"
          :class="{ 'demo-enter': item.key === fresh }"
        >
          <span
            class="h-[26px] w-[3px] shrink-0 rounded-full"
            :style="{ background: item.person.color }"
          />
          <div class="flex min-w-0 flex-1 flex-col">
            <span class="truncate text-sm">{{ item.track.title }}</span>
            <span class="truncate text-xs text-ink-2">{{ item.track.artist }}</span>
          </div>
          <span class="flex h-[26px] min-w-10 items-center justify-center gap-0.5 rounded-full border border-line font-mono text-xs tabular-nums text-ink-2">
            <UIcon
              name="i-lucide-arrow-up"
              class="size-3"
            />{{ item.votes }}
          </span>
        </li>
      </ol>
      <p class="min-h-[18px] text-sm text-ink-2">
        <span
          v-if="eventLine.name"
          :style="{ color: eventLine.color }"
        >{{ eventLine.name }}</span>{{ eventLine.name ? ` ${eventLine.text}` : eventLine.text }}
      </p>
    </div>
  </div>
</template>

<style scoped>
/* La démo avance par pas de 200 ms : une transition linéaire de la même durée
   rend l'avancée continue. Coupée au retour à zéro (nouveau morceau) pour ne
   pas voir la barre repartir en arrière. */
.demo-progress {
  transition: transform 200ms linear;
}
@media (prefers-reduced-motion: reduce) {
  .demo-progress { transition: none; }
}

.demo-spin {
  transform-origin: 170px 170px;
  animation: demo-spin 4s linear infinite;
}
@keyframes demo-spin {
  to {
    transform: rotate(360deg);
  }
}
.demo-enter {
  animation: demo-enter 0.5s ease-out;
}
@keyframes demo-enter {
  from {
    opacity: 0;
    transform: translateY(-6px);
  }
}
@media (prefers-reduced-motion: reduce) {
  .demo-spin,
  .demo-enter {
    animation: none;
  }
}
</style>
