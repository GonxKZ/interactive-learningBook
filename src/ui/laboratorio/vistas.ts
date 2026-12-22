/**
 * Dónde está el dibujo de cada mesa y de cada instrumento, por la convención de carpetas. Cada uno se pide
 * cuando hace falta: una página carga el motor y el dibujo de lo que enseña, y nada de lo demás.
 */
import type { IdMotor } from '#dominio/compartido/identificadores.ts';
import type { VistaRegistrada } from './vista.ts';

/** Las rutas van enteras y a la vista: Vite las lee al construir y no admite que se calculen. */
const VISTAS = import.meta.glob<{ readonly default: VistaRegistrada }>([
  '/src/ui/instrumentos/*/Vista.tsx',
  '/src/ui/laboratorios/*/*/Vista.tsx',
  '/src/ui/laboratorio/_muestra/*/Vista.tsx',
]);

/** Las carpetas en las que puede estar lo de una mesa. La última es la del instrumento de la galería. */
export const carpetasDe = (id: IdMotor): readonly string[] =>
  ['instrumentos', 'laboratorios', 'laboratorio/_muestra'].map((lugar) => `/src/ui/${lugar}/${id}`);

/** Todas las que ya tienen dibujo. Las carga enteras: es para las pruebas que recorren las láminas. */
export const cargarTodas = (): Promise<readonly VistaRegistrada[]> =>
  Promise.all(Object.values(VISTAS).map(async (cargar) => (await cargar()).default));

/** La vista de una mesa, o `null` si todavía no tiene. */
export async function cargarVista(id: IdMotor): Promise<VistaRegistrada | null> {
  const cargar = carpetasDe(id)
    .map((carpeta) => VISTAS[`${carpeta}/Vista.tsx`])
    .find((una) => una !== undefined);
  if (cargar === undefined) return null;
  const { default: registrada } = await cargar();
  if (registrada.ficha.id !== id) {
    throw new Error(`La vista de la carpeta «${id}» dibuja la mesa «${registrada.ficha.id}»`);
  }
  return registrada;
}
