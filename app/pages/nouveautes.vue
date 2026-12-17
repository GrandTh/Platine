<script setup lang="ts">
const { t, locale } = useI18n()
const isFr = computed(() => locale.value === 'fr')

useSeoMeta({
  title: () => (isFr.value ? 'Nouveautés | Platine' : 'What\'s new | Platine'),
  robots: 'index, follow'
})
</script>

<template>
  <div class="flex min-h-dvh flex-col bg-ground text-ink">
    <SiteHeader />
    <!-- Colonne de lecture étroite (~65 caractères) : texte long, lisible ;
         l'en-tête et le pied de page, eux, prennent toute la largeur. -->
    <div class="mx-auto w-full max-w-2xl flex-1 px-6 py-12 md:py-16">
      <header class="mb-8">
        <h1 class="min-w-0 text-4xl font-medium tracking-[-0.03em] wrap-break-word md:text-5xl">
          {{ t('whatsNew.pageTitle') }}
        </h1>
        <p class="mt-2 text-sm text-ink-3">
          {{ t('whatsNew.subtitle') }}
        </p>
      </header>

      <ChangelogList />
    </div>
    <SiteFooter />
  </div>
</template>
