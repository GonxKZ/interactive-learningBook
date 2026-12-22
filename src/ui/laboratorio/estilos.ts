/**
 * La hoja de estilos de cada vista, como texto. La página la lleva dentro solo si enseña esa simulación:
 * importada desde `Vista.tsx` acabaría en todos los capítulos, porque todos comparten los componentes.
 */
import type { IdMotor } from '#dominio/compartido/identificadores.ts';
import { carpetasDe } from './vistas.ts';

const HOJAS = import.meta.glob<string>(
  [
    '/src/ui/instrumentos/*/vista.css',
    '/src/ui/laboratorios/*/*/vista.css',
    '/src/ui/laboratorio/_muestra/*/vista.css',
  ],
  { query: '?inline', import: 'default' },
);

/** La hoja de una mesa, o `null` si no tiene. */
export async function hojaDe(id: IdMotor): Promise<string | null> {
  const cargar = carpetasDe(id)
    .map((carpeta) => HOJAS[`${carpeta}/vista.css`])
    .find((una) => una !== undefined);
  return cargar === undefined ? null : cargar();
}
