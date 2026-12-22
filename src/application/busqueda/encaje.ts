/**
 * Cómo encaja una consulta en un nombre: qué palabras del nombre son las que se buscan, cuánto se parecen y
 * qué parte del nombre cubren.
 *
 * En cada pulsación se comparan miles de nombres, así que el resultado se escribe siempre en el mismo sitio,
 * por filas (una por cada nombre de la misma entrada), y no se crea nada por el camino.
 */
import type { ConsultaLeida } from './consulta.ts';
import type { Nombres } from './nombres.ts';
import { PARECIDO } from './vocabulario.ts';

export interface Encajador {
  /**
   * Compara un texto con la consulta y apunta el resultado en `fila`. Dice si coincide alguna palabra,
   * aunque sea de las que pueden faltar.
   */
  readonly encajar: (texto: number, fila: number) => boolean;
  /** Parecido de la mejor coincidencia de una palabra buscada; 0 si no está. */
  readonly parecido: (fila: number, buscada: number) => number;
  /** Dónde empieza esa coincidencia en el texto; -1 si no está. */
  readonly posicion: (fila: number, buscada: number) => number;
  /** Parte de las palabras con significado del texto que cubre la consulta. 1 es entero. */
  readonly cobertura: (fila: number) => number;
  /** Las posiciones del texto que coinciden con algo, para resaltarlas. */
  readonly cubiertas: (fila: number) => ReadonlySet<number>;
}

/** `filas` es cuántos textos de una misma entrada se comparan a la vez, como mucho. */
export function crearEncajador(
  { buscadas, juntas }: ConsultaLeida,
  { formas, vacias, palabras, partes }: Nombres,
  filas: number,
): Encajador {
  const cuantas = buscadas.length;
  const parecidos = new Float64Array(filas * cuantas);
  const posiciones = new Int32Array(filas * cuantas);
  const hastas = new Int32Array(filas * cuantas);
  const coberturas = new Float64Array(filas);

  /** Por cada palabra buscada, lo que se le parece cada forma del vocabulario. */
  const parecidoDe = new Float64Array(cuantas * formas.length);
  buscadas.forEach(({ candidatas }, cual) => {
    for (const [forma, parecido] of candidatas) parecidoDe[cual * formas.length + forma] = parecido;
  });
  const conVarias = buscadas.flatMap(({ partidas, abreviaturas }, cual) =>
    partidas.length > 0 || abreviaturas.length > 0 ? [{ cual, partidas, abreviaturas }] : [],
  );

  // A igual parecido gana lo que cubre más palabras: «vtable» es «virtual table» entero antes que «table»
  // con una errata.
  function mejorar(casilla: number, parecido: number, desde: number, hasta: number): void {
    const antes = parecidos[casilla] ?? 0;
    const ancho = (hastas[casilla] ?? 0) - (posiciones[casilla] ?? 0);
    if (parecido < antes || (parecido === antes && hasta - desde <= ancho)) return;
    parecidos[casilla] = parecido;
    posiciones[casilla] = desde;
    hastas[casilla] = hasta;
  }

  /** Si las palabras desde `desde` empiezan, una a una, por las letras de `iniciales`: «virtual» y «v». */
  function empiezanComo(desde: number, iniciales: string): boolean {
    return Array.from(iniciales).every((inicial, salto) =>
      (formas[palabras.valores[desde + salto] ?? -1] ?? '').startsWith(inicial),
    );
  }

  function mirarPalabra(primera: number, donde: number, final: number, base: number): void {
    const forma = palabras.valores[donde] ?? 0;
    const posicion = donde - primera;
    for (let cual = 0; cual < cuantas; cual += 1) {
      const parecido = parecidoDe[cual * formas.length + forma] ?? 0;
      if (parecido > 0) mejorar(base + cual, parecido, posicion, posicion);
    }
    for (const { cual, partidas, abreviaturas } of conVarias) {
      for (const [una, otra] of partidas) {
        if (forma === una && donde + 1 < final && palabras.valores[donde + 1] === otra)
          mejorar(base + cual, PARECIDO.junta, posicion, posicion + 1);
      }
      for (const { iniciales, resto } of abreviaturas) {
        const desde = posicion - iniciales.length;
        if (desde >= 0 && resto.has(forma) && empiezanComo(primera + desde, iniciales))
          mejorar(base + cual, PARECIDO.abreviada, desde, posicion);
      }
    }
    for (const { primera: cual, candidatas } of juntas) {
      const parecido = Math.min(candidatas.get(forma) ?? 0, PARECIDO.junta);
      if (parecido === 0) continue;
      mejorar(base + cual, parecido, posicion, posicion);
      mejorar(base + cual + 1, parecido, posicion, posicion);
    }
  }

  function mirarPartes(trozos: readonly number[], posicion: number, base: number): void {
    for (const trozo of trozos) {
      for (let cual = 0; cual < cuantas; cual += 1) {
        const parecido = Math.min(parecidoDe[cual * formas.length + trozo] ?? 0, PARECIDO.parte);
        if (parecido > 0) mejorar(base + cual, parecido, posicion, posicion);
      }
    }
  }

  /** Si una palabra de las que hacen falta cubre esa posición. */
  function estaCubierta(posicion: number, base: number): boolean {
    for (let cual = 0; cual < cuantas; cual += 1) {
      const casilla = base + cual;
      if (
        buscadas[cual]?.requerida === true &&
        (parecidos[casilla] ?? 0) > 0 &&
        (posiciones[casilla] ?? 0) <= posicion &&
        posicion <= (hastas[casilla] ?? 0)
      )
        return true;
    }
    return false;
  }

  /** Las palabras vacías no cuentan, salvo que el texto no tenga otras. */
  function coberturaDe(primera: number, final: number, base: number): number {
    let cuentan = 0;
    let cubiertas = 0;
    let vaciasCubiertas = 0;
    for (let donde = primera; donde < final; donde += 1) {
      const vacia = vacias[palabras.valores[donde] ?? 0] === 1;
      const cubierta = estaCubierta(donde - primera, base);
      if (!vacia) cuentan += 1;
      if (cubierta && vacia) vaciasCubiertas += 1;
      else if (cubierta) cubiertas += 1;
    }
    return cuentan === 0 ? vaciasCubiertas / (final - primera) : cubiertas / cuentan;
  }

  return {
    encajar(texto, fila) {
      const base = fila * cuantas;
      parecidos.fill(0, base, base + cuantas);
      posiciones.fill(-1, base, base + cuantas);
      hastas.fill(-1, base, base + cuantas);
      const primera = palabras.inicios[texto] ?? 0;
      const final = palabras.inicios[texto + 1] ?? 0;
      for (let donde = primera; donde < final; donde += 1) mirarPalabra(primera, donde, final, base);
      // Los trozos valen menos que cualquier palabra entera, así que van después.
      for (let donde = primera; donde < final; donde += 1) {
        const trozos = partes.get(donde);
        if (trozos !== undefined) mirarPartes(trozos, donde - primera, base);
      }
      coberturas[fila] = coberturaDe(primera, final, base);
      for (let cual = 0; cual < cuantas; cual += 1) if ((parecidos[base + cual] ?? 0) > 0) return true;
      return false;
    },
    parecido: (fila, buscada) => parecidos[fila * cuantas + buscada] ?? 0,
    posicion: (fila, buscada) => posiciones[fila * cuantas + buscada] ?? -1,
    cobertura: (fila) => coberturas[fila] ?? 0,
    cubiertas: (fila) =>
      new Set(
        buscadas.flatMap((_, cual) => {
          const casilla = fila * cuantas + cual;
          const desde = posiciones[casilla] ?? -1;
          return desde < 0
            ? []
            : Array.from({ length: (hastas[casilla] ?? desde) - desde + 1 }, (__, salto) => desde + salto);
        }),
      ),
  };
}
