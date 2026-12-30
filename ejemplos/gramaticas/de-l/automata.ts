import type { Expresion, Rango } from './expresion.ts';

// region: afn
/** Un autómata no determinista. Los estados son números. */
export interface Afn {
  gratis: number[][]; // adónde se va desde cada estado sin leer nada
  leyendo: { rangos: Rango[]; a: number }[][]; // y leyendo una letra
  principio: number;
  finales: Map<number, string>; // con el nombre de lo que reconocen
}
// endregion

/** Un trozo con una entrada y una salida para cada parte del árbol. */
export function thompson(reglas: [string, Expresion][]): Afn {
  const gratis: number[][] = [];
  const leyendo: Afn['leyendo'] = [];
  const estado = (): number => {
    leyendo.push([]);
    return gratis.push([]) - 1;
  };
  const une = (de: number, a: number) => gratis[de]?.push(a);

  // region: thompson
  function trozo(e: Expresion): { entra: number; sale: number } {
    if (e.clase === 'seguidas') {
      const [a, b] = [trozo(e.a), trozo(e.b)];
      une(a.sale, b.entra);
      return { entra: a.entra, sale: b.sale };
    }
    const [entra, sale] = [estado(), estado()];
    if (e.clase === 'vacia') une(entra, sale);
    else if (e.clase === 'letra')
      leyendo[entra]?.push({ rangos: e.rangos, a: sale });
    else if (e.clase === 'una-u-otra')
      for (const parte of [trozo(e.a), trozo(e.b)]) {
        une(entra, parte.entra);
        une(parte.sale, sale);
      }
    else {
      const dentro = trozo(e.a);
      une(entra, dentro.entra);
      une(entra, sale); // ninguna vez
      une(dentro.sale, dentro.entra); // otra vez
      une(dentro.sale, sale);
    }
    return { entra, sale };
  }
  // endregion

  const principio = estado();
  const finales = new Map<number, string>();
  for (const [nombre, expresion] of reglas) {
    const { entra, sale } = trozo(expresion);
    une(principio, entra);
    finales.set(sale, nombre);
  }
  return { gratis, leyendo, principio, finales };
}

const cabe = (rangos: Rango[], letra: number): boolean =>
  rangos.some(([desde, hasta]) => desde <= letra && letra <= hasta);

// region: a-la-vez
/** Añade los estados a los que se llega sin leer nada. */
export function alcanza(afn: Afn, desde: number[]): number[] {
  const vistos = new Set(desde);
  for (const e of vistos)
    for (const otro of afn.gratis[e] ?? []) vistos.add(otro);
  return [...vistos].sort((a, b) => a - b);
}

/** De una lista de estados a la siguiente, leyendo una letra. */
export function avanza(
  afn: Afn,
  estados: number[],
  letra: number,
): number[] {
  const nuevos = estados.flatMap((e) =>
    (afn.leyendo[e] ?? [])
      .filter(({ rangos }) => cabe(rangos, letra))
      .map(({ a }) => a),
  );
  return alcanza(afn, nuevos);
}

export function reconoce(afn: Afn, texto: string): boolean {
  let estados = alcanza(afn, [afn.principio]);
  for (const letra of texto)
    estados = avanza(afn, estados, letra.codePointAt(0) ?? 0);
  return estados.some((e) => afn.finales.has(e));
}
// endregion

/** Un autómata determinista. De cada estado y clase de letras, a uno. */
export interface Afd {
  clases: Rango[];
  tabla: (number | null)[][];
  finales: (string | null)[]; // qué reconoce cada estado
}

/** Trozos del alfabeto que ninguna regla distingue por dentro. */
function clasesDe(afn: Afn): Rango[] {
  const cortes = new Set([0, 0x110000]);
  for (const { rangos } of afn.leyendo.flat())
    for (const [desde, hasta] of rangos) cortes.add(desde).add(hasta + 1);
  const orden = [...cortes].sort((a, b) => a - b);
  return orden
    .slice(0, -1)
    .map((desde, i) => [desde, (orden[i + 1] ?? 0) - 1]);
}

// region: subconjuntos
/** Cada estado nuevo es un conjunto de estados viejos. */
export function determiniza(afn: Afn): Afd {
  const clases = clasesDe(afn);
  const primero = alcanza(afn, [afn.principio]);
  const conjuntos = [primero];
  const lugar = new Map([[String(primero), 0]]);
  const tabla: Afd['tabla'] = [];
  for (const conjunto of conjuntos)
    tabla.push(
      clases.map(([letra]) => {
        const otro = avanza(afn, conjunto, letra);
        if (otro.length === 0) return null;
        const cual = lugar.get(String(otro)) ?? conjuntos.push(otro) - 1;
        lugar.set(String(otro), cual);
        return cual;
      }),
    );
  return { clases, tabla, finales: conjuntos.map((c) => gana(afn, c)) };
}
// endregion

// region: gana
/** Si en un conjunto acaban varias reglas, gana la que está antes. */
function gana(afn: Afn, conjunto: number[]): string | null {
  for (const [estado, regla] of afn.finales)
    if (conjunto.includes(estado)) return regla;
  return null;
}
// endregion

// region: minimiza
/** Junta los estados que no se pueden distinguir leyendo nada. */
export function minimiza(afd: Afd): Afd {
  let grupo = afd.finales.map(String); // al principio, por lo que acaban
  for (;;) {
    const firmas = afd.tabla.map((fila, estado) =>
      [grupo[estado], ...fila.map((a) => grupo[a ?? -1] ?? '-')].join(' '),
    );
    const distintas = [...new Set(firmas)];
    if (distintas.length === new Set(grupo).size) return junta(afd, grupo);
    grupo = firmas.map((firma) => String(distintas.indexOf(firma)));
  }
}
// endregion

/** Se queda con un estado de cada grupo. */
function junta(afd: Afd, grupo: string[]): Afd {
  const nombres = [...new Set(grupo)];
  const uno = nombres.map((nombre) => grupo.indexOf(nombre));
  return {
    clases: afd.clases,
    tabla: uno.map((e) =>
      (afd.tabla[e] ?? []).map((a) =>
        a === null ? null : nombres.indexOf(grupo[a] ?? ''),
      ),
    ),
    finales: uno.map((e) => afd.finales[e] ?? null),
  };
}

export function claseDe(afd: Afd, letra: string): number {
  const punto = letra.codePointAt(0) ?? 0;
  return afd.clases.findIndex(([a, b]) => a <= punto && punto <= b);
}
