<script setup lang="ts">
/**
 * Modale « Nouveautés » : affichée à l'arrivée sur la home quand une nouvelle
 * version est dispo (logique de visibilité + localStorage gérés par index.vue).
 * Contient une case « ne plus afficher ». Le contenu = ChangelogList (partagé).
 */
import { APP_VERSION } from '~/utils/changelog'

const { t } = useI18n()
defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [dontShowAgain: boolean] }>()

const dontShow = ref(false)
</script>

<template>
  <div
    v-if="open"
    class="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4"
    @click.self="emit('close', dontShow)"
  >
    <div class="flex max-h-[85dvh] w-full max-w-lg flex-col rounded-2xl border border-line bg-surface-2 text-ink shadow-lift">
      <!-- En-tête -->
      <div class="flex items-start justify-between gap-3 border-b border-line p-5">
        <div>
          <h2 class="text-2xl font-medium tracking-tight">
            {{ t('whatsNew.title') }}
          </h2>
          <p class="mt-1 text-sm text-ink-2">
            {{ t('whatsNew.subtitle') }}
          </p>
        </div>
        <span class="shrink-0 text-sm tabular-nums text-ink-2">v{{ APP_VERSION }}</span>
      </div>

      <!-- Contenu défilable -->
      <div class="min-h-0 flex-1 overflow-y-auto p-5">
        <ChangelogList latest-only />
      </div>

      <!-- Pied : ne plus afficher + fermer -->
      <div class="flex items-center justify-between gap-3 border-t border-line p-4">
        <label class="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ink-2 select-none">
          <input
            v-model="dontShow"
            type="checkbox"
            class="size-4 cursor-pointer accent-ink"
          >
          {{ t('whatsNew.dontShow') }}
        </label>
        <button
          class="min-h-11 cursor-pointer rounded-xl bg-ink px-5 text-sm font-medium text-ground transition hover:opacity-90"
          @click="emit('close', dontShow)"
        >
          {{ t('whatsNew.gotIt') }}
        </button>
      </div>
    </div>
  </div>
</template>
