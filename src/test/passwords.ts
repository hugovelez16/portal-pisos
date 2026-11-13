import { randomUUID } from "node:crypto";
import { PASSWORD_MIN_LENGTH } from "../domain/password";

/** Contrasena de prueba aleatoria y valida (R-USR-38). Nunca escribas una contrasena literal en un test. */
export function testPassword(): string {
  return `${randomUUID()}-${randomUUID()}`.slice(0, Math.max(PASSWORD_MIN_LENGTH, 24));
}
