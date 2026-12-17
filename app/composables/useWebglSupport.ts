/**
 * WebGL disponible sur cet appareil ? `null` tant que le composant n'est pas
 * monté (test fait côté client), puis true / false.
 *
 * Sans WebGL (accélération matérielle coupée, certains PC d'entreprise, vieux
 * téléphones), monter un <TresCanvas> lève « Error creating WebGL context » et
 * la page entière tombait en erreur 500. Les pages 3D testent donc d'abord et
 * affichent un repli 2D.
 */
export function useWebglSupport() {
  const supported = ref<boolean | null>(null)
  onMounted(() => {
    try {
      const canvas = document.createElement('canvas')
      const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl')
      supported.value = !!gl
      // Libère tout de suite ce contexte de test (le navigateur en limite le nombre).
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
    } catch {
      supported.value = false
    }
  })
  return supported
}
