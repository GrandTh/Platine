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
  <div class="relative grid min-h-dvh place-items-center overflow-hidden bg-[#070510] px-6 text-white">
    <!-- Sélecteur de langue -->
    <div class="absolute right-5 top-5 z-20 md:right-8 md:top-8">
      <LangSwitch />
    </div>

    <!-- Fond : blobs animés (glassmorphism / liquid feel) -->
    <div class="pointer-events-none absolute inset-0">
      <div class="blob blob-a" />
      <div class="blob blob-b" />
      <div class="blob blob-c" />
    </div>

    <!-- Contenu -->
    <main class="relative z-10 flex w-full max-w-2xl flex-col items-center text-center">
      <h1 class="bg-gradient-to-br from-white via-fuchsia-200 to-cyan-200 bg-clip-text pl-[0.15em] font-[Gyanko] text-7xl tracking-[0.1em] text-transparent sm:text-8xl">
        Platine
      </h1>
      <p class="mt-5 max-w-md text-lg text-white/60">
        {{ t('home.tagline') }}
      </p>

      <div class="mt-10 flex w-full flex-col gap-3 sm:w-auto">
        <div class="flex flex-col gap-3 sm:flex-row">
          <button
            class="group cursor-pointer rounded-2xl bg-gradient-to-r from-fuchsia-500 to-violet-500 px-8 py-4 text-base font-semibold text-white shadow-lg shadow-fuchsia-500/30 transition hover:scale-[1.03] hover:shadow-fuchsia-500/50"
            @click="openCreate"
          >
            {{ t('home.create') }}
          </button>
          <button
            class="cursor-pointer rounded-2xl border border-white/15 bg-white/10 px-8 py-4 text-base font-semibold text-white backdrop-blur-xl transition hover:bg-white/20"
            @click="showJoin = true"
          >
            {{ t('home.join') }}
          </button>
        </div>

        <!-- Reprendre la dernière room, si elle est encore en vie. Largeur alignée
             sur le bloc de boutons (stretch) → responsive à tous les breakpoints. -->
        <button
          v-if="lastRoom"
          class="group flex cursor-pointer flex-col gap-2.5 rounded-2xl border border-white/12 bg-white/[0.055] px-4 py-3.5 text-left backdrop-blur-xl transition hover:bg-white/10"
          @click="resumeRoom"
        >
          <div class="flex items-center gap-2.5">
            <span class="relative flex size-2.5 shrink-0">
              <span class="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400/40" />
              <span class="relative inline-flex size-2.5 rounded-full bg-emerald-400" />
            </span>
            <span class="truncate text-[15px] font-semibold">{{ t('home.resumeTitle') }}</span>
            <span class="ml-auto shrink-0 font-mono text-sm font-semibold tracking-[0.18em] text-white/80">{{ lastRoom.code }}</span>
            <UIcon
              name="i-lucide-chevron-right"
              class="size-4 shrink-0 text-white/40 transition group-hover:translate-x-0.5"
            />
          </div>
          <div class="flex flex-wrap gap-2">
            <span class="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-2.5 py-1 text-xs text-white/70">
              <UIcon
                name="i-lucide-music"
                class="size-3.5 text-white/50"
              />{{ lastRoom.trackCount }} {{ lastRoom.trackCount > 1 ? t('home.resumeTracks') : t('home.resumeTrack') }}
            </span>
            <span class="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-2.5 py-1 text-xs text-white/70">
              <UIcon
                name="i-lucide-users"
                class="size-3.5 text-white/50"
              />{{ lastRoom.memberCount }} {{ t('home.resumeOnline') }}
            </span>
            <span
              v-if="fmtQueueTime(lastRoom.totalDuration)"
              class="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-2.5 py-1 text-xs text-white/70"
            >
              <UIcon
                name="i-lucide-clock"
                class="size-3.5 text-white/50"
              />{{ fmtQueueTime(lastRoom.totalDuration) }}
            </span>
          </div>
        </button>
      </div>
    </main>

    <!-- Liens légaux + nouveautés + version, discrets en bas de page -->
    <footer class="absolute inset-x-0 bottom-0 z-20 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 p-4 text-xs text-white/35">
      <NuxtLink
        to="/confidentialite"
        class="transition hover:text-white/70"
      >
        {{ t('footer.privacy') }}
      </NuxtLink>
      <span class="text-white/20">·</span>
      <NuxtLink
        to="/conditions"
        class="transition hover:text-white/70"
      >
        {{ t('footer.terms') }}
      </NuxtLink>
      <span class="text-white/20">·</span>
      <NuxtLink
        to="/nouveautes"
        class="transition hover:text-white/70"
      >
        {{ t('footer.whatsNew') }}
      </NuxtLink>
      <span class="text-white/20">·</span>
      <a
        href="https://ko-fi.com/platine"
        target="_blank"
        rel="noopener"
        class="transition hover:text-white/70"
      >
        {{ t('footer.support') }}
      </a>
      <span class="text-white/20">·</span>
      <span class="text-white/30">v{{ APP_VERSION }}</span>
    </footer>

    <!-- ───────── Modal : Créer une room ───────── -->
    <div
      v-if="showCreate"
      class="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm"
      @click.self="showCreate = false"
    >
      <div class="w-full max-w-md rounded-3xl border border-white/15 bg-white/10 p-6 text-white shadow-2xl backdrop-blur-2xl">
        <h2 class="text-xl font-bold">
          {{ t('createModal.title') }}
        </h2>
        <p class="mt-1 text-sm text-white/55">
          {{ t('createModal.subtitle') }}
        </p>

        <div class="mt-5 grid grid-cols-2 gap-3">
          <!-- Même pièce -->
          <button
            class="group flex cursor-pointer flex-col items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 text-center transition hover:border-fuchsia-400/60 hover:bg-white/10"
            @click="createRoom('speaker')"
          >
            <span class="relative grid h-16 w-full place-items-center">
              <UIcon
                name="i-lucide-volume-2"
                class="size-8 text-fuchsia-300"
              />
              <span class="absolute -bottom-1 flex gap-0.5">
                <UIcon
                  name="i-lucide-user"
                  class="size-3.5 text-white/50"
                />
                <UIcon
                  name="i-lucide-user"
                  class="size-3.5 text-white/50"
                />
                <UIcon
                  name="i-lucide-user"
                  class="size-3.5 text-white/50"
                />
              </span>
            </span>
            <span>
              <span class="block text-sm font-semibold">{{ t('createModal.speakerTitle') }}</span>
              <span class="mt-0.5 block text-xs text-white/50">{{ t('createModal.speakerDesc') }}</span>
            </span>
          </button>

          <!-- Chacun son ordi -->
          <button
            class="group flex cursor-pointer flex-col items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 text-center transition hover:border-fuchsia-400/60 hover:bg-white/10"
            @click="createRoom('each')"
          >
            <span class="relative grid h-16 w-full place-items-center">
              <span class="flex gap-1.5">
                <UIcon
                  name="i-lucide-laptop"
                  class="size-6 text-cyan-300"
                />
                <UIcon
                  name="i-lucide-laptop"
                  class="size-6 text-cyan-300"
                />
              </span>
              <span class="absolute -bottom-1 flex gap-2">
                <UIcon
                  name="i-lucide-volume-1"
                  class="size-3.5 text-white/50"
                />
                <UIcon
                  name="i-lucide-volume-1"
                  class="size-3.5 text-white/50"
                />
              </span>
            </span>
            <span>
              <span class="block text-sm font-semibold">{{ t('createModal.eachTitle') }}</span>
              <span class="mt-0.5 block text-xs text-white/50">{{ t('createModal.eachDesc') }}</span>
            </span>
          </button>
        </div>
      </div>
    </div>

    <!-- ───────── Modal : Rejoindre une room ───────── -->
    <div
      v-if="showJoin"
      class="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm"
      @click.self="showJoin = false"
    >
      <div class="w-full max-w-md rounded-3xl border border-white/15 bg-white/10 p-6 text-white shadow-2xl backdrop-blur-2xl">
        <h2 class="text-xl font-bold">
          {{ t('joinModal.title') }}
        </h2>
        <p class="mt-1 text-sm text-white/55">
          {{ t('joinModal.subtitle') }}
        </p>

        <input
          v-model="joinCode"
          :placeholder="t('joinModal.placeholder')"
          maxlength="6"
          class="mt-5 w-full rounded-2xl border border-white/15 bg-white/5 px-4 py-3.5 text-center text-2xl font-bold tracking-[0.3em] uppercase outline-none placeholder:tracking-normal placeholder:text-white/30 focus:border-fuchsia-400/60"
          @keyup.enter="joinRoom"
        >

        <button
          class="mt-4 w-full rounded-2xl bg-gradient-to-r from-fuchsia-500 to-violet-500 px-6 py-3.5 font-semibold text-white transition enabled:hover:opacity-90 disabled:opacity-40"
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

<style scoped>
.blob {
  position: absolute;
  width: 42vw;
  height: 42vw;
  border-radius: 9999px;
  filter: blur(90px);
  opacity: 0.55;
  will-change: transform;
}
.blob-a {
  top: -8%;
  left: -6%;
  background: #d946ef;
  animation: float-a 16s ease-in-out infinite;
}
.blob-b {
  right: -10%;
  bottom: -12%;
  background: #6366f1;
  animation: float-b 20s ease-in-out infinite;
}
.blob-c {
  top: 30%;
  left: 40%;
  background: #06b6d4;
  opacity: 0.35;
  animation: float-c 24s ease-in-out infinite;
}
@keyframes float-a {
  0%, 100% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(8vw, 10vh) scale(1.15); }
}
@keyframes float-b {
  0%, 100% { transform: translate(0, 0) scale(1.1); }
  50% { transform: translate(-10vw, -8vh) scale(0.9); }
}
@keyframes float-c {
  0%, 100% { transform: translate(-50%, 0) scale(1); }
  50% { transform: translate(-40%, -12vh) scale(1.2); }
}
@media (prefers-reduced-motion: reduce) {
  .blob { animation: none; }
}
</style>
