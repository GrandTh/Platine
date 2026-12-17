<script setup lang="ts">
import { APP_VERSION } from '~/utils/changelog'

const { t } = useI18n()

// ── Entrée du site ──
// À la première arrivée de la visite : le bras du tourne-disque se pose, le
// disque démarre, et au contact de l'aiguille les lettres de « Platine »
// montent comme les barres d'un égaliseur (CSS dans main.css, sous html.intro).
// Le script tourne AVANT le premier affichage (sinon le texte apparaîtrait
// puis disparaîtrait) et seulement au chargement initial de la page : pas en
// navigation interne, pas deux fois par visite, pas si l'utilisateur a réduit
// les animations. Sans JavaScript, la classe n'est jamais posée → tout est
// visible.
const BRAND_LETTERS = [...'Platine']
useHead({
  script: [{
    key: 'platine-intro',
    tagPosition: 'head',
    innerHTML: `(function(){try{var d=document;if(d.readyState!=='loading')return;if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;if(sessionStorage.getItem('platine:intro'))return;sessionStorage.setItem('platine:intro','1');d.documentElement.classList.add('intro')}catch(e){}})()`
  }]
})
// En quittant l'accueil : l'entrée ne doit pas se rejouer au retour.
onBeforeUnmount(() => document.documentElement.classList.remove('intro'))

// Génère un code de room court, lisible (sans caractères ambigus).
function newRoomCode() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

// --- Flow "Créer une room" ---
// Une seule étape : le mode d'écoute. La source est YouTube (seule source).
type RoomMode = 'speaker' | 'each'
const showCreate = ref(false)

function openCreate() {
  showCreate.value = true
}

function createRoom(mode: RoomMode) {
  showCreate.value = false
  const code = newRoomCode()
  // L'intention de création (mode) passe par sessionStorage, pas par l'URL :
  // on garde une URL propre /room/CODE, partageable telle quelle.
  sessionStorage.setItem(`platine:create:${code}`, JSON.stringify({ mode }))
  navigateTo(`/room/${code}`)
}

// --- Flow "Rejoindre une room" ---
const showJoin = ref(false)
const joinCode = ref('')

function joinRoom() {
  const code = joinCode.value.trim().toUpperCase()
  if (code.length >= 4) {
    showJoin.value = false
    navigateTo(`/room/${code}`)
  }
}

// --- Reprendre la dernière room (si elle existe encore) ---
const { room: lastRoom } = useLastRoom()
function resumeRoom() {
  if (lastRoom.value) navigateTo(`/room/${lastRoom.value.code}`)
}
// Résumé de la room à reprendre : « Encore ouverte, 12 titres, 4 en ligne, 38 min ».
const resumeLine = computed(() => {
  const r = lastRoom.value
  if (!r) return ''
  const parts = [
    t('home.resumeOpen'),
    `${r.trackCount} ${r.trackCount > 1 ? t('home.resumeTracks') : t('home.resumeTrack')}`,
    `${r.memberCount} ${t('home.resumeOnline')}`
  ]
  const time = fmtQueueTime(r.totalDuration)
  if (time) parts.push(time)
  return parts.join(', ')
})
// Durée totale de la file en libellé court (« 38 min », « 1 h 05 »).
function fmtQueueTime(s: number) {
  if (!s) return ''
  const h = Math.floor(s / 3600)
  const m = Math.round((s % 3600) / 60)
  return h ? `${h} h ${m.toString().padStart(2, '0')}` : `${m} min`
}

// --- Modale « Nouveautés » ---
// Affichée une fois par version non encore vue, sauf si désactivée par l'user.
const WN_SEEN = 'platine:whatsnew:seen'
const WN_OFF = 'platine:whatsnew:off'
const showWhatsNew = ref(false)

onMounted(() => {
  const off = localStorage.getItem(WN_OFF) === '1'
  const seen = localStorage.getItem(WN_SEEN)
  if (!off && seen !== APP_VERSION) showWhatsNew.value = true
})

function closeWhatsNew(dontShowAgain: boolean) {
  showWhatsNew.value = false
  localStorage.setItem(WN_SEEN, APP_VERSION)
  if (dontShowAgain) localStorage.setItem(WN_OFF, '1')
}
</script>

<template>
  <div class="flex min-h-dvh flex-col bg-ground text-ink">
    <SiteHeader />

    <!-- Hero : promesse + actions à gauche, démo d'une room à droite -->
    <main class="mx-auto grid w-full max-w-[1920px] flex-1 grid-cols-1 items-center gap-12 px-6 py-10 md:px-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16 lg:py-6 xl:gap-24 xl:px-16">
      <div class="flex min-w-0 flex-col gap-7">
        <!-- Le nom en très grand, dans la police du logo d'origine (Gyanko), et la
             promesse en dessous : on sait tout de suite qu'on est sur Platine.
             Pas de phrase d'explication en plus : la démo à droite montre la
             file et les votes (montrer plutôt que décrire). -->
        <h1 class="flex min-w-0 flex-col gap-8 md:gap-10">
          <span class="sr-only">Platine</span>
          <span
            aria-hidden="true"
            class="whitespace-nowrap pl-[0.06em] font-brand text-[clamp(3.75rem,7vw,8.5rem)] leading-[0.95] tracking-[0.06em] text-ink"
          ><span
            v-for="(l, i) in BRAND_LETTERS"
            :key="i"
            class="intro-letter inline-block"
            :style="{ '--i': i }"
          >{{ l }}</span></span>
          <span class="sr-only"> : </span>
          <span
            class="intro-rise min-w-0 text-[clamp(2rem,3.4vw,3.75rem)] font-medium leading-none tracking-[-0.03em] wrap-break-word"
            style="--intro-d: calc(var(--intro-base) + 0.25s)"
          >{{ t('home.headline') }}</span>
        </h1>

        <div
          class="intro-rise flex flex-wrap gap-3"
          style="--intro-d: calc(var(--intro-base) + 0.35s)"
        >
          <button
            class="inline-flex h-[50px] cursor-pointer items-center gap-2.5 rounded-[10px] bg-ink px-[22px] font-medium text-ground transition-colors hover:opacity-90"
            @click="openCreate"
          >
            {{ t('home.create') }}
          </button>
          <button
            class="inline-flex h-[50px] cursor-pointer items-center rounded-[10px] border border-line-strong px-[22px] font-medium text-ink transition-colors hover:border-ink-3"
            @click="showJoin = true"
          >
            {{ t('home.join') }}
          </button>
        </div>

        <!-- Reprendre la dernière room, si elle est encore en vie -->
        <button
          v-if="lastRoom"
          style="--intro-d: calc(var(--intro-base) + 0.45s)"
          class="intro-rise group flex w-full max-w-[480px] cursor-pointer items-center gap-4 rounded-[10px] border border-line px-4 py-3.5 text-left transition-colors hover:border-line-strong hover:bg-surface"
          @click="resumeRoom"
        >
          <span class="flex min-w-0 flex-1 flex-col gap-0.5">
            <span class="text-[15px] font-medium">{{ t('home.resumeTitle') }}</span>
            <span class="truncate text-sm text-ink-3">{{ resumeLine }}</span>
          </span>
          <span class="shrink-0 font-mono text-sm">{{ lastRoom.code }}</span>
          <UIcon
            name="i-lucide-chevron-right"
            class="size-4 shrink-0 text-ink-3"
          />
        </button>
      </div>

      <HomeDemo class="w-full lg:max-w-[380px] lg:justify-self-end xl:max-w-[460px]" />
    </main>

    <SiteFooter />

    <!-- ───────── Modale : Créer une room ───────── -->
    <div
      v-if="showCreate"
      class="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4"
      @click.self="showCreate = false"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-title"
        class="w-full max-w-md rounded-2xl border border-line bg-surface-2 p-6 text-ink shadow-lift"
      >
        <h2
          id="create-title"
          class="min-w-0 text-2xl font-medium tracking-tight wrap-break-word"
        >
          {{ t('createModal.title') }}
        </h2>
        <p class="mt-1.5 text-sm leading-relaxed text-ink-2">
          {{ t('createModal.subtitle') }}
        </p>

        <div class="mt-5 grid grid-cols-2 gap-2.5">
          <button
            class="flex cursor-pointer flex-col gap-2 rounded-[10px] border border-line-strong p-4 text-left transition-colors hover:border-ink-3 hover:bg-surface-3"
            @click="createRoom('speaker')"
          >
            <UIcon
              name="i-lucide-volume-2"
              class="size-5"
            />
            <span class="text-[15px] font-medium">{{ t('createModal.speakerTitle') }}</span>
            <span class="text-sm leading-snug text-ink-2">{{ t('createModal.speakerDesc') }}</span>
          </button>
          <button
            class="flex cursor-pointer flex-col gap-2 rounded-[10px] border border-line-strong p-4 text-left transition-colors hover:border-ink-3 hover:bg-surface-3"
            @click="createRoom('each')"
          >
            <UIcon
              name="i-lucide-laptop"
              class="size-5"
            />
            <span class="text-[15px] font-medium">{{ t('createModal.eachTitle') }}</span>
            <span class="text-sm leading-snug text-ink-2">{{ t('createModal.eachDesc') }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- ───────── Modale : Rejoindre une room ───────── -->
    <div
      v-if="showJoin"
      class="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4"
      @click.self="showJoin = false"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="join-title"
        class="w-full max-w-md rounded-2xl border border-line bg-surface-2 p-6 text-ink shadow-lift"
      >
        <h2
          id="join-title"
          class="min-w-0 text-2xl font-medium tracking-tight wrap-break-word"
        >
          {{ t('joinModal.title') }}
        </h2>
        <p class="mt-1.5 text-sm text-ink-2">
          {{ t('joinModal.subtitle') }}
        </p>

        <label class="mt-5 flex flex-col gap-2 text-sm text-ink-2">
          {{ t('joinModal.label') }}
          <input
            v-model="joinCode"
            :placeholder="t('joinModal.placeholder')"
            maxlength="6"
            autocapitalize="characters"
            autocomplete="off"
            class="h-14 w-full rounded-[10px] border border-line-strong bg-ground px-4 text-center font-mono text-2xl text-ink outline-none placeholder:font-sans placeholder:text-base placeholder:text-ink-3 focus:border-ink-2"
            @keyup.enter="joinRoom"
          >
        </label>

        <button
          class="mt-3 h-[50px] w-full cursor-pointer rounded-[10px] bg-ink font-medium text-ground transition-colors enabled:hover:opacity-90 disabled:opacity-45"
          :disabled="joinCode.trim().length < 4"
          @click="joinRoom"
        >
          {{ t('joinModal.submit') }}
        </button>
      </div>
    </div>

    <!-- ───────── Modale : Nouveautés (à l'arrivée si nouvelle version) ───────── -->
    <WhatsNewModal
      :open="showWhatsNew"
      @close="closeWhatsNew"
    />
  </div>
</template>
