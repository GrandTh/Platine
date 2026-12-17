<script setup lang="ts">
import { APP_VERSION } from '~/utils/changelog'

const { t } = useI18n()
</script>

<!-- Pied de page du site : liens légaux, nouveautés, soutien, version.
     Pleine largeur, mêmes marges latérales que l'en-tête. -->
<template>
  <footer class="flex w-full flex-wrap items-center justify-between gap-4 border-t border-surface-2 px-6 pb-7 pt-5 text-sm md:px-10 xl:px-16">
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
</template>
