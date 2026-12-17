<script setup lang="ts">
import { APP_VERSION } from '~/utils/changelog'

const { t } = useI18n()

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
    <!-- En-tête : logo + langue -->
    <header class="mx-auto flex w-full max-w-[1120px] items-center justify-between px-6 pt-6 md:px-10 md:pt-8">
      <NuxtLink
        to="/"
        class="flex items-center gap-2.5 text-lg font-semibold"
      >
        <PlatineMark class="size-[22px]" />
        Platine
      </NuxtLink>
      <LangSwitch />
    </header>

    <!-- Hero : promesse + actions à gauche, démo d'une room à droite -->
    <main class="mx-auto grid w-full max-w-[1120px] flex-1 grid-cols-1 items-center gap-12 px-6 py-10 md:px-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16 lg:py-6">
      <div class="flex min-w-0 flex-col gap-7">
        <h1 class="min-w-0 text-[clamp(3.5rem,9vw,7rem)] font-medium leading-[0.92] tracking-[-0.045em] wrap-break-word">
          {{ t('home.headline') }}
        </h1>
        <p class="max-w-[440px] text-lg leading-relaxed text-ink-2 md:text-[19px]">
          {{ t('home.tagline') }}
        </p>

        <div class="flex flex-wrap gap-3">
          <button
            class="inline-flex h-[50px] cursor-pointer items-center gap-2.5 rounded-[10px] bg-ink px-[22px] font-medium text-ground transition-colors hover:opacity-90"
            @click="openCreate"
          >
            {{ t('home.create') }}
            <UIcon
              name="i-lucide-arrow-right"
              class="size-4"
            />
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
          class="group flex w-full max-w-[440px] cursor-pointer items-center gap-4 rounded-[10px] border border-line px-4 py-3.5 text-left transition-colors hover:border-line-strong hover:bg-surface"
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

      <HomeDemo />
    </main>

    <!-- Pied de page : liens légaux, nouveautés, soutien, version -->
    <footer class="mx-auto flex w-full max-w-[1120px] flex-wrap items-center justify-between gap-4 border-t border-surface-2 px-6 pb-7 pt-5 text-sm md:px-10">
      <nav class="flex flex-wrap gap-x-6 gap-y-2">
        <NuxtLink
          to="/confidentialite"
          class="text-ink-2 transition-colors hover:text-ink"
        >
          {{ t('footer.privacy') }}
        </NuxtLink>
        <NuxtLink
          to="/conditions"
          class="text-ink-2 transition-colors hover:text-ink"
        >
          {{ t('footer.terms') }}
        </NuxtLink>
        <NuxtLink
          to="/nouveautes"
          class="text-ink-2 transition-colors hover:text-ink"
        >
          {{ t('footer.whatsNew') }}
        </NuxtLink>
        <a
          href="https://ko-fi.com/platine"
          target="_blank"
          rel="noopener"
          class="text-ink-2 transition-colors hover:text-ink"
        >
          {{ t('footer.support') }}
        </a>
      </nav>
      <span class="text-sm tabular-nums text-ink-3">v{{ APP_VERSION }}</span>
    </footer>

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
