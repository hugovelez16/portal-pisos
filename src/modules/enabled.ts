/**
 * R-MOD-19: solo decide que se muestra (menu, botones, ajustes). No es una barrera de seguridad:
 * la barrera es `requireModule` en el servidor (R-MOD-17).
 */
export function isModuleEnabled(enabledCodes: readonly string[], code: string): boolean {
  return enabledCodes.includes(code);
}
