/**
 * R-USR-37: el login con Google vincula la cuenta existente solo si Google
 * entrega el email como verificado. Better Auth vincula sin comprobarlo si el
 * proveedor esta en `trustedProviders`, por eso no se usa esa lista.
 */
export const accountLinking = { enabled: true } as const;
