/**
 * Lo que pone en cada paso, contra lo que escriben los programas del capítulo y contra la distancia calculada aparte, y los
 * números de los relatos que salen de contar caminos o de comparar otras palabras.
 */
import { readFileSync } from 'node:fs';
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-dag-de-subproblemas/lamina.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-dag-de-subproblemas/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-dag-de-subproblemas/montaje.ts';
import { RELATOS } from '#contenido/laminas/lam-dag-de-subproblemas/relatos.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';

const DE = 'maceta';
const A = 'carpeta';
type Casilla = readonly [fila: number, columna: number];

/** Lo que se cobra por cambiar una letra y por dejarla como está. Quitar y poner valen siempre 1. */
interface Precios {
  readonly cambiar: number;
  readonly dejar: number;
}
const LOS_DE_SIEMPRE: Precios = { cambiar: 1, dejar: 0 };

/** La distancia, haciendo la cuenta por el final, como el primer programa del capítulo. */
function distancia(de: string, a: string, { cambiar, dejar }: Precios = LOS_DE_SIEMPRE): number {
  const sabidas = new Map<string, number>();
  const hasta = (i: number, j: number): number => {
    if (i === 0 || j === 0) return i + j;
    const clave = `${String(i)} ${String(j)}`;
    const cual =
      sabidas.get(clave) ??
      Math.min(
        hasta(i - 1, j) + 1,
        hasta(i, j - 1) + 1,
        hasta(i - 1, j - 1) + (de[i - 1] === a[j - 1] ? dejar : cambiar),
      );
    sabidas.set(clave, cual);
    return cual;
  };
  return hasta(de.length, a.length);
}

/** Las palabras a las que se llega con esos cambios o menos, hechos en cualquier sitio y en cualquier orden. */
function aLoSumo(cambios: number, desde: string, letras: readonly string[]): ReadonlySet<string> {
  const vistas = new Set([desde]);
  let ultimas: readonly string[] = [desde];
  for (let van = 0; van < cambios; van += 1) {
    const nuevas = new Set<string>();
    for (const una of ultimas)
      for (let sitio = 0; sitio <= una.length; sitio += 1) {
        const [antes, despues] = [una.slice(0, sitio), una.slice(sitio)];
        nuevas.add(antes + despues.slice(1));
        for (const letra of letras) nuevas.add(antes + letra + despues).add(antes + letra + despues.slice(1));
      }
    ultimas = [...nuevas].filter((una) => !vistas.has(una));
    for (const una of ultimas) vistas.add(una);
  }
  return vistas;
}

/** Los cambios que hay entre dos palabras, probándolos todos. Se busca desde las dos a la vez, y así no son tantos. */
function probandoTodos(de: string, a: string): number {
  const letras = [...new Set(de + a)];
  for (let cambios = 0; ; cambios += 1) {
    const deVuelta = aLoSumo(Math.floor(cambios / 2), a, letras);
    if ([...aLoSumo(Math.ceil(cambios / 2), de, letras)].some((una) => deVuelta.has(una))) return cambios;
  }
}

interface EnUna {
  readonly casilla: Casilla;
  /** El número que tiene escrito, o `null` si está en blanco. */
  readonly pone: number | null;
}
/** Lo que se lee en las casillas, por filas. */
function enLasCasillas(estado: Estado): readonly EnUna[] {
  const solidos = new Map(montaje(estado).solidos.map((uno) => [uno.id, uno]));
  return Array.from(`-${DE}`).flatMap((_letra, i) =>
    Array.from(`-${estado.hasta}`, (_otra, j): EnUna => {
      const esLaUltima = i === DE.length && j === estado.hasta.length;
      const id = esLaUltima ? 'casilla-ultima' : `casilla-${String(i)}-${String(j)}`;
      const texto = solidos.get(id)?.impresos?.[0]?.texto;
      return { casilla: [i, j], pone: texto === undefined ? null : Number(texto) };
    }),
  );
}
const loQuePone = (estado: Estado): readonly (number | null)[] =>
  enLasCasillas(estado).map(({ pone }) => pone);
const enBlanco = (estado: Estado): readonly Casilla[] =>
  enLasCasillas(estado).flatMap(({ casilla, pone }) => (pone === null ? [casilla] : []));
const enElAtril = (estado: Estado): string =>
  montaje(estado)
    .solidos.filter(({ pieza }) => pieza === 'camino/palabra')
    .flatMap(({ impresos = [] }) => impresos.map(({ texto }) => texto))
    .join('');

const PASOS = lamina.recorridos.flatMap(({ id, pasos }) =>
  pasos.map(({ texto }, i) => ({
    caso: id,
    cual: `${id} ${String(i + 1)}`,
    texto,
    estado: estadoDelPaso(id, i),
  })),
);
const pasosDe = (id: string) => PASOS.filter(({ caso }) => caso === id);
const elUltimoDe = (id: string): Estado => pasosDe(id).at(-1)?.estado ?? REPOSO;

/** Lo que se lee de una pieza, sin las marcas. */
const leido = (pieza: string): string =>
  (RELATOS[pieza]?.apartados ?? [])
    .flatMap(({ titulo = '', parrafos }) => [titulo, ...parrafos])
    .join(' ')
    .replaceAll(/\[([^\]]+)\]\([^)]+\)|\{[^}]+\}/gu, '$1');

const SALTOS: readonly Casilla[] = [
  [1, 0],
  [0, 1],
  [1, 1],
];
const igual = ([i, j]: Casilla, [k, l]: Casilla): boolean => i === k && j === l;
/** Lo que cuesta ir de una casilla a la que toca, o nada si no hay flecha. */
function cuesta(
  [i, j]: Casilla,
  hasta: Casilla,
  { cambiar, dejar }: Precios = LOS_DE_SIEMPRE,
  a = A,
): number {
  const salto: Casilla = [hasta[0] - i, hasta[1] - j];
  if (!SALTOS.some((uno) => igual(uno, salto))) return NaN;
  return igual(salto, [1, 1]) ? (DE[i] === a[j] ? dejar : cambiar) : 1;
}
const loPagado = (camino: readonly Casilla[], estado: Estado): number =>
  camino.slice(1).reduce((total, una, n) => total + cuesta(camino[n] ?? una, una, estado, estado.hasta), 0);

interface Camino {
  readonly casillas: readonly Casilla[];
  readonly pagado: number;
}
/** Todos los que van de una casilla a la última. */
function caminosDesde(aqui: Casilla): readonly Camino[] {
  if (igual(aqui, [DE.length, A.length])) return [{ casillas: [aqui], pagado: 0 }];
  return SALTOS.flatMap(([baja, pasa]) => {
    const otra: Casilla = [aqui[0] + baja, aqui[1] + pasa];
    if (otra[0] > DE.length || otra[1] > A.length) return [];
    return caminosDesde(otra).map(({ casillas, pagado }) => ({
      casillas: [aqui, ...casillas],
      pagado: pagado + cuesta(aqui, otra),
    }));
  });
}
const TODOS = caminosDesde([0, 0]);
const LOS_CORTOS = TODOS.filter(({ pagado }) => pagado === 3);

/** Las tres tablas que escriben los programas del capítulo: las preguntas sin libreta y con ella, y las distancias. */
const ESCRITO = [
  ...readFileSync('ejemplos/programacion-dinamica/edicion/resultados.json', 'utf8')
    .replaceAll('\\n', '\n')
    .matchAll(/^ +(?:[a-z] )? *((?:\d+ *){8})$/gmu),
].map(([, fila = '']) => fila.trim().split(/ +/u).map(Number));
const delPrograma = (cual: number): readonly number[] => ESCRITO.slice(cual * 7, cual * 7 + 7).flat();
const [SIN_LIBRETA, CON_LIBRETA, DISTANCIAS] = [delPrograma(0), delPrograma(1), delPrograma(2)];

describe('en los dibujos', () => {
  it('en el papel están los números que escribe el programa', () => {
    expect(ESCRITO).toHaveLength(21);
    expect(loQuePone(REPOSO)).toEqual(DISTANCIAS);
  });

  it('sin apuntar nada se pregunta lo que dice el programa, y apuntando, una vez por casilla', () => {
    const [, , sin, con] = pasosDe('sin-libreta').map(({ estado }) => loQuePone(estado));
    expect(sin).toEqual(SIN_LIBRETA);
    expect(con).toEqual(CON_LIBRETA);
    const total = numeroEscrito(SIN_LIBRETA.reduce((suma, una) => suma + una, 0));
    expect(leido('tabla')).toContain(`los ${total} cálculos`);
    // La de «mac» y «carp» la piden la de debajo, la de su derecha y la que sigue en diagonal.
    const veces = ([i, j]: Casilla): number => SIN_LIBRETA[i * 8 + j] ?? NaN;
    expect([veces([4, 4]), veces([3, 5]), veces([4, 5]), veces([3, 4])]).toEqual([25, 25, 13, 63]);
    // Por la salida y por la de la eme y la ce se pregunta lo mismo.
    expect([veces([0, 0]), veces([1, 1])]).toEqual([3653, 3653]);
  });

  it('en cada casilla está la distancia entre sus dos trozos', () => {
    for (const { cual, estado } of PASOS) {
      if (estado.pone !== 'distancia' || estado.probadas !== null) continue;
      for (const { casilla, pone } of enLasCasillas(estado)) {
        if (pone === null) continue;
        const [i, j] = casilla;
        const suya = distancia(DE.slice(0, i), estado.hasta.slice(0, j), estado);
        expect(pone, `${cual}, casilla ${casilla.join()}`).toBe(suya);
      }
    }
  });

  it('al probar las tres maneras de llegar, se queda la que menos suma', () => {
    const deLaCasilla = pasosDe('tres-maneras').map(
      ({ estado }) => enLasCasillas(estado).find(({ casilla }) => igual(casilla, [3, 4]))?.pone,
    );
    expect(deLaCasilla).toEqual([null, 4, 3, 3]);
  });

  it('ninguna casilla se escribe antes que las que necesita', () => {
    const enOrden = PASOS.filter(
      ({ estado: { pone, borradas, vuelve, orden } }) =>
        pone === 'distancia' && borradas === 0 && !vuelve && orden !== 'por-la-franja',
    );
    expect(enOrden.length).toBeGreaterThan(20);
    for (const { cual, estado } of enOrden) {
      const blancas = enBlanco(estado);
      const adelantadas = enLasCasillas(estado).filter(
        ({ casilla: [i, j], pone }) =>
          pone !== null &&
          SALTOS.some(([baja, pasa]) => blancas.some((otra) => igual(otra, [i - baja, j - pasa]))),
      );
      const probando = estado.probadas === null ? [] : [[3, 4]];
      expect(
        adelantadas
          .map(({ casilla }) => casilla)
          .filter((una) => !probando.some(([i, j]) => una[0] === i && una[1] === j)),
        cual,
      ).toEqual([]);
    }
  });

  it('por diagonales, cada una se escribe entera, y entre sus casillas no hay ninguna flecha', () => {
    const cuantas = pasosDe('por-diagonales').map(({ cual, estado }) => {
      const blancas = enBlanco(estado).map(([i, j]) => i + j);
      const escritas = enLasCasillas(estado).flatMap(({ casilla: [i, j], pone }) =>
        pone === null ? [] : [i + j],
      );
      const ultima = Math.max(...escritas);
      expect(Math.min(...blancas, Infinity), cual).toBeGreaterThan(ultima);
      return [ultima, escritas.filter((una) => una === ultima).length];
    });
    expect(cuantas).toEqual([
      [6, 7],
      [7, 7],
      [8, 6],
      [13, 1],
    ]);
    // Una flecha lleva siempre a otra diagonal: a la siguiente o a la de después.
    expect(SALTOS.map(([baja, pasa]) => baja + pasa)).toEqual([1, 1, 2]);
  });

  it('la ficha va por flechas, y el número de su casilla es lo que lleva pagado', () => {
    for (const { cual, caso, estado } of PASOS) {
      if (caso === 'volver' || (caso === 'solo-dos-filas' && estado.camino.length > 0)) {
        expect(loPagado(estado.camino.toReversed(), estado), cual).not.toBeNaN();
        continue;
      }
      if (estado.camino.length < 2) continue;
      const aqui = estado.camino.at(-1) ?? [0, 0];
      const suyo = enLasCasillas(estado).find(({ casilla }) => igual(casilla, aqui));
      expect(suyo?.pone, cual).toBe(loPagado(estado.camino, estado));
    }
  });

  it('en el atril está la palabra de su casilla, que es la que dice el texto', () => {
    const conFicha = PASOS.filter(({ estado }) => estado.camino.length > 0);
    for (const { cual, texto, estado } of conFicha) {
      const [i, j] = estado.camino.at(-1) ?? [NaN, NaN];
      expect(enElAtril(estado), cual).toBe(estado.hasta.slice(0, j) + DE.slice(i));
      const [, dicha] = /se lee «([^»]+)»/u.exec(texto) ?? [];
      if (dicha !== undefined) expect(enElAtril(estado), cual).toBe(dicha);
    }
    expect(pasosDe('tres-maneras').map(({ estado }) => enElAtril(estado))).toEqual([
      '',
      'carpceta',
      'careta',
      'carceta',
    ]);
    expect(pasosDe('con-un-tope').map(({ estado }) => enElAtril(estado))).toEqual(['carmaceta', '', A]);
  });

  it('con una flecha hacia atrás quedan en blanco las que se esperan y las que vienen detrás', () => {
    const blancas = enBlanco(elUltimoDe('una-que-vuelve'));
    expect(blancas).toHaveLength(30);
    // Son todas las que tienen a la de «ma» y «ca» antes.
    expect(blancas.every(([i, j]) => i >= 2 && j >= 2)).toBe(true);
    const seEsperan = enBlanco(pasosDe('una-que-vuelve')[1]?.estado ?? REPOSO);
    expect(seEsperan).toEqual(blancas.filter(([i, j]) => i <= 3 && j <= 4));
    expect(seEsperan).toHaveLength(6);
  });

  it('guardando dos filas nunca hay más de dieciséis números', () => {
    for (const { cual, estado } of pasosDe('solo-dos-filas'))
      expect(56 - enBlanco(estado).length, cual).toBe(16);
  });
});

describe('lo que se cuenta', () => {
  it('de todos los caminos, dos cuestan 3 y ninguno cuesta menos', () => {
    expect(Math.min(...TODOS.map(({ pagado }) => pagado))).toBe(3);
    expect(Math.max(...TODOS.map(({ pagado }) => pagado))).toBe(13);
    expect(LOS_CORTOS).toHaveLength(2);
    expect(LOS_CORTOS.map(({ casillas }) => casillas)).toEqual(
      expect.arrayContaining([elUltimoDe('el-mas-corto').camino, elUltimoDe('el-otro-camino').camino]),
    );
    expect(leido('camino')).toContain(`Hay ${numeroEscrito(TODOS.length)} y solo dos cuestan 3`);
    expect(pasosDe('el-otro-camino').at(-1)?.texto).toContain(`hay ${numeroEscrito(TODOS.length)} caminos`);
  });

  it('hay 139 flechas, y siete no cuestan nada', () => {
    const cuantas = (pieza: string): number =>
      montaje(REPOSO).solidos.filter((uno) => uno.pieza === pieza && uno.forma === 'hilo').length;
    const clases = ['abajo', 'derecha', 'diagonal', 'gratis'].map((clase) => cuantas(`flechas/${clase}`));
    expect(clases).toEqual([48, 49, 35, 7]);
    expect(leido('flechas')).toContain(`Hay ${String(clases.reduce((suma, una) => suma + una, 0))},`);
    const iguales = Array.from(DE).flatMap((una) => Array.from(A).filter((otra) => otra === una));
    expect(iguales.toSorted().join('')).toBe('aaaacet');
  });

  it('con un tope de tres sobran las casillas por las que habría que pagar más', () => {
    const escritas = enLasCasillas(elUltimoDe('con-un-tope')).flatMap(({ casilla, pone }) =>
      pone === null ? [] : [casilla],
    );
    /** Lo menos que se paga pasando por ahí: las letras que sobran o faltan antes y las que sobran o faltan después. */
    const comoPoco = ([i, j]: Casilla): number => Math.abs(j - i) + Math.abs(A.length - j - (DE.length - i));
    const caben = enLasCasillas(REPOSO).flatMap(({ casilla }) => (comoPoco(casilla) <= 3 ? [casilla] : []));
    expect(escritas).toEqual(caben);
    expect(leido('camino/llegada')).toContain(`de las 56 hacen falta ${String(escritas.length)}`);
    for (const { casillas } of LOS_CORTOS)
      expect(casillas.filter((una) => !escritas.some((otra) => igual(otra, una)))).toEqual([]);
    expect(comoPoco([0, 3])).toBe(5);
    // Dos textos de 10 000 letras con un tope de 100: las casillas que están a 50 de la diagonal como mucho.
    const enLaFranja = Array.from({ length: 101 }, (_, n) => 10_001 - Math.abs(n - 50));
    expect(enLaFranja.reduce((suma, una) => suma + una, 0)).toBe(1_007_551);
  });

  it('por los caminos cortos, lo pagado y lo que falta suman siempre 3', () => {
    for (const { casillas } of LOS_CORTOS)
      for (const [i, j] of casillas) {
        const [pagado, falta] = [
          distancia(DE.slice(0, i), A.slice(0, j)),
          distancia(DE.slice(i), A.slice(j)),
        ];
        expect(pagado + falta).toBe(3);
        expect(probandoTodos(A.slice(0, j) + DE.slice(i), A)).toBe(falta);
      }
  });

  it('desde el principio no se nota cuál de las tres es la mala', () => {
    const desde = ([i, j]: Casilla): readonly number[] => {
      const pagado = distancia(DE.slice(0, i), A.slice(0, j));
      return [pagado, pagado + distancia(DE.slice(i), A.slice(j))];
    };
    expect([desde([2, 3]), desde([3, 3]), desde([3, 2])]).toEqual([
      [2, 3],
      [2, 3],
      [2, 4],
    ]);
  });

  it('sumando la ida y la vuelta en la fila de en medio salen 3 donde pasan los cortos', () => {
    const sumas = Array.from(
      `-${A}`,
      (_, j) => distancia(DE.slice(0, 3), A.slice(0, j)) + distancia(DE.slice(3), A.slice(j)),
    );
    expect(sumas).toEqual([7, 5, 4, 3, 3, 5, 7, 9]);
  });

  it('las demás palabras están a los cambios que se dice', () => {
    const aCuantos = (...palabras: readonly string[]): readonly number[] =>
      palabras.map((una) => probandoTodos(DE, una));
    expect(aCuantos(A, 'maleta', 'gaceta', 'careta', 'receta', 'maecta', 'camiseta')).toEqual([
      3, 1, 1, 2, 2, 2, 4,
    ]);
    expect(probandoTodos('carmaceta', A)).toBe(3);
    expect(['mapeta', 'capeta', A].map((una, n, todas) => probandoTodos(todas[n - 1] ?? DE, una))).toEqual([
      1, 1, 1,
    ]);
    const enBytes = (texto: string): string => Buffer.from(texto, 'utf8').toString('latin1');
    expect([distancia('caña', 'cana'), distancia(enBytes('caña'), enBytes('cana'))]).toEqual([1, 2]);
  });

  it('dentro de una frase está a uno, y de la frase entera, a nueve', () => {
    const frase = 'la mazeta azul';
    const trozos = Array.from(frase).flatMap((_desde, i) =>
      Array.from(frase.slice(i), (_hasta, n) => frase.slice(i, i + n + 1)),
    );
    expect(Math.min(...trozos.map((uno) => distancia(DE, uno)))).toBe(1);
    expect(distancia(DE, frase)).toBe(9);
  });

  const palabra = fc.array(fc.constantFrom('a', 'b', 'c'), { maxLength: 4 }).map((letras) => letras.join(''));
  test.prop([palabra, palabra, palabra])(
    'con cualquier palabra se cumple lo que se dice',
    (una, otra, rodeo) => {
      const directa = distancia(una, otra);
      expect(directa).toBe(probandoTodos(una, otra));
      expect(distancia(otra, una)).toBe(directa);
      expect(distancia(una, rodeo) + distancia(rodeo, otra)).toBeGreaterThanOrEqual(directa);
      expect(directa).toBeGreaterThanOrEqual(Math.abs(una.length - otra.length));
      expect(directa).toBeLessThanOrEqual(Math.max(una.length, otra.length));
      expect(directa === 0).toBe(una === otra);
      // Con una letra más en una de las dos, como mucho cambia en uno. Con una más en cada una, no baja nunca.
      expect(Math.abs(distancia(`${una}a`, otra) - directa)).toBeLessThanOrEqual(1);
      expect(distancia(`${una}a`, `${otra}a`)).toBe(directa);
      expect([directa, directa + 1]).toContain(distancia(`${una}a`, `${otra}b`));
    },
  );
});
