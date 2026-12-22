/**
 * Cuánto papel piden unas lengüetas para caber en un renglón. Si no lo hay, la hoja de estilos las pone una debajo de
 * otra en el canto, como las de un índice: partidas en dos filas, la de arriba parecería pegada a la de abajo.
 *
 * Se calcula con las letras que llevan, por lo alto, y no midiendo: vale igual al construir el sitio y no hay que
 * recolocar nada al cargar.
 */
import { analizarMarcado } from '#dominio/texto/marcado.ts';

/** En `rem`. Hay una regla para cada uno en `papel.css`. */
export const ANCHOS_DE_LENGUETAS = [12, 16, 20, 24, 28, 34, 42] as const;

/** Lo que ocupa una letra, y lo que ocupa una lengüeta sin contar las suyas. */
const LETRA = 0.5;
const LETRA_DE_CODIGO = 0.65;
const MINIMO = 2.75;
const MARGENES = 1.625;
/** Del borde del papel a la primera, y de la última al otro borde. */
const ORILLAS = 1;

function anchoDe(rotulo: string): number {
  const letras = analizarMarcado(rotulo).fragmentos.reduce(
    (suma, { clase, texto }) => suma + (texto?.length ?? 0) * (clase === 'codigo' ? LETRA_DE_CODIGO : LETRA),
    0,
  );
  return Math.max(MINIMO, MARGENES + letras);
}

/** El primer ancho de la lista en el que caben, o `nunca` si piden más que ninguno. */
export function anchoQuePiden(rotulos: readonly string[]): string {
  const piden = ORILLAS + rotulos.reduce((suma, rotulo) => suma + anchoDe(rotulo), 0);
  return String(ANCHOS_DE_LENGUETAS.find((ancho) => piden <= ancho) ?? 'nunca');
}
