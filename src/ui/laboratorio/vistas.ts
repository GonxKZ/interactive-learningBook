/**
 * Dónde está el dibujo de cada mesa y de cada instrumento, por la convención de carpetas. Cada uno se pide
 * cuando hace falta: una página carga el motor y el dibujo de lo que enseña, y nada de lo demás.
 */
import type { IdMotor } from '#dominio/compartido/identificadores.ts';
import type { VistaRegistrada } from './vista.ts';

const VISTAS = import.meta.glob<{ readonly default: VistaRegistrada }>([
  '/src/ui/instrumentos/*/Vista.tsx',
  '/src/ui/laboratorios/*/*/Vista.tsx',
]);

/** El instrumento de la galería, que no es de ningún capítulo. */
const MUESTRA = import.meta.glob<{ readonly default: VistaRegistrada }>('./_muestra/*/Vista.tsx');

/** Las carpetas en las que se busca, en orden. */
const candidatas = (id: string): readonly string[] => [
  `/src/ui/instrumentos/${id}/Vista.tsx`,
  `/src/ui/laboratorios/${id}/Vista.tsx`,
  `./_muestra/${id}/Vista.tsx`,
];

/** La vista de una mesa, o `null` si todavía no tiene. */
export async function cargarVista(id: IdMotor): Promise<VistaRegistrada | null> {
  for (const ruta of candidatas(id)) {
    const cargar = VISTAS[ruta] ?? MUESTRA[ruta];
    if (cargar === undefined) continue;
    const { default: registrada } = await cargar();
    if (registrada.ficha.id !== id) {
      throw new Error(`La vista de la carpeta «${id}» dibuja la mesa «${registrada.ficha.id}»`);
    }
    return registrada;
  }
  return null;
}
