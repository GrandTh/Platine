<script setup lang="ts">
// Bascule de langue FR / EN. La locale est mémorisée par le module i18n (cookie).
const { locale, setLocale } = useI18n()

const next = computed(() => (locale.value === 'fr' ? 'en' : 'fr'))
function toggle() {
  setLocale(next.value as 'fr' | 'en')
}
</script>

<template>
  <button
    class="pointer-events-auto flex min-h-11 cursor-pointer items-center gap-1 rounded-full px-2 text-sm transition hover:text-ink"
    :aria-label="next === 'en' ? 'Switch to English' : 'Passer en français'"
    @click="toggle"
  >
    <span :class="locale === 'fr' ? 'text-ink' : 'text-ink-3'">FR</span>
    <span
      class="text-ink-3"
      aria-hidden="true"
    >/</span>
    <span :class="locale === 'en' ? 'text-ink' : 'text-ink-3'">EN</span>
  </button>
</template>
