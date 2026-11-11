/** R-USR-38: 10 caracteres como minimo, sin reglas de composicion. */
export const PASSWORD_MIN_LENGTH = 10;

export function isValidPassword(password: string): boolean {
  return password.length >= PASSWORD_MIN_LENGTH;
}
