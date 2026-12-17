<!-- En-tête du site (accueil, pages légales, nouveautés) : pleine largeur,
     mêmes marges latérales que le pied de page (gutter du site). -->
<template>
  <header class="flex w-full items-center justify-between px-6 pt-6 md:px-10 md:pt-8 xl:px-16">
    <NuxtLink
      to="/"
      class="flex items-center gap-2.5 text-lg font-semibold"
    >
      <PlatineMark class="size-[22px]" />
      Platine
    </NuxtLink>
    <LangSwitch />
  </header>
</template>
