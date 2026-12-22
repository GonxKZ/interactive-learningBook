/**
 * El nombre que quien escribe quería poner, cuando el que ha puesto no existe.
 */

/** Sin tildes, sin mayúsculas y con guiones: `Línea de caché` y `linea-de-cache` son el mismo nombre. */
function sinAdornos(nombre: string): string {
  return nombre
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[\s_]+/gu, '-');
}

/** Erratas que separan un nombre del otro: letras de más, de menos, cambiadas o con dos vecinas al revés. */
function distancia(uno: string, otro: string): number {
  let previa: readonly number[] = [];
  let anterior: readonly number[] = Array.from({ length: otro.length + 1 }, (_, columna) => columna);
  for (let fila = 1; fila <= uno.length; fila += 1) {
    const actual = [fila];
    for (let columna = 1; columna <= otro.length; columna += 1) {
      const [letra, esta] = [uno[fila - 1], otro[columna - 1]];
      const cambiar = (anterior[columna - 1] ?? 0) + (letra === esta ? 0 : 1);
      const quitar = (anterior[columna] ?? 0) + 1;
      const poner = (actual[columna - 1] ?? 0) + 1;
      const alReves =
        fila > 1 && columna > 1 && letra === otro[columna - 2] && esta === uno[fila - 2]
          ? (previa[columna - 2] ?? 0) + 1
          : Infinity;
      actual.push(Math.min(cambiar, quitar, poner, alReves));
    }
    [previa, anterior] = [anterior, actual];
  }
  return anterior[otro.length] ?? 0;
}

/** Se admite una letra mal por cada cuatro: en `tlb` ninguna confusión es segura, en `linea-de-cache` sí. */
const LETRAS_POR_ERRATA = 4;

/**
 * El candidato que más se parece a `nombre`, si se parece lo bastante como para proponerlo; `null` si no.
 * El que solo cambia en tildes, mayúsculas o espacios gana a cualquier otro. A igual parecido, el primero
 * por orden alfabético: el mismo error da siempre el mismo consejo.
 */
export function parecido(nombre: string, candidatos: Iterable<string>): string | null {
  const buscado = sinAdornos(nombre);
  let mejor: string | null = null;
  let menor = Infinity;
  for (const candidato of [...candidatos].sort()) {
    const suyo = sinAdornos(candidato);
    if (suyo === buscado) return candidato;
    const admitidas = Math.floor(Math.max(buscado.length, suyo.length) / LETRAS_POR_ERRATA);
    // Si la diferencia de largo ya pasa de lo admitido, no hace falta contar letra a letra.
    if (Math.abs(suyo.length - buscado.length) > admitidas) continue;
    const cuantas = distancia(buscado, suyo);
    if (cuantas <= admitidas && cuantas < menor) {
      mejor = candidato;
      menor = cuantas;
    }
  }
  return mejor;
}
