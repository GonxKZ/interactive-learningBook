import { errors } from '@playwright/test';

const PLAZO = 30_000;
const INTENTOS = 3;

/**
 * Saca una foto y espera por ella lo justo. Una de cada muchas miles, Chrome no la entrega ni dice nada, y la prueba se
 * quedaba parada diez minutos hasta caducar. Pedirla otra vez no cambia lo que se ve, así que no tapa ningún defecto.
 */
export async function fotografiar(
  sacar: (opciones: { readonly timeout: number }) => Promise<Buffer>,
): Promise<Buffer> {
  for (let intento = 1; ; intento += 1) {
    try {
      return await sacar({ timeout: PLAZO });
    } catch (error) {
      if (intento === INTENTOS || !(error instanceof errors.TimeoutError)) throw error;
    }
  }
}
