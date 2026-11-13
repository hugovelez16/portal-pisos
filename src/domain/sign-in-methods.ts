/** R-USR-60: las formas de entrada de una cuenta, a partir de los proveedores vinculados. */
export type SignInMethods = { password: boolean; google: boolean };

export function signInMethodsFrom(providerIds: readonly string[]): SignInMethods {
  return { password: providerIds.includes("credential"), google: providerIds.includes("google") };
}
