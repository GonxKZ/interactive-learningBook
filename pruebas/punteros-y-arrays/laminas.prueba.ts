import { describe, expect, it } from 'vitest';
import array from '#contenido/laminas/lam-array-y-puntero-al-primero/lamina.ts';
import * as tira from '#contenido/laminas/lam-array-y-puntero-al-primero/montaje.ts';
import matriz from '#contenido/laminas/lam-matriz-de-tres-por-cuatro/lamina.ts';
import * as filas from '#contenido/laminas/lam-matriz-de-tres-por-cuatro/montaje.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

const estadosDelArray: readonly tira.Estado[] = [
  tira.EN_REPOSO,
  { mirada: null, bytes: true },
  ...tira.EXPRESIONES.map(({ id }) => ({ mirada: id, bytes: false })),
  { mirada: 'parametro', bytes: false },
];
const estadosDeLaMatriz: readonly filas.Estado[] = [0, 0.5, 1].flatMap((desplegada) => [
  { mirada: null, desplegada },
  ...filas.EXPRESIONES.map(({ id }) => ({ mirada: id, desplegada })),
]);

const LAMINAS = [
  { nombre: 'el array', lamina: array, montajes: estadosDelArray.map(tira.montaje) },
  { nombre: 'la matriz', lamina: matriz, montajes: estadosDeLaMatriz.map(filas.montaje) },
] as const;

const ids = ({ solidos }: Montaje): readonly string[] => solidos.map(({ id }) => id);

describe.each(LAMINAS)('el montaje de $nombre', ({ lamina, montajes }) => {
  it('tiene un cuerpo para cada pieza de la lámina y no nombra ninguna que no exista', () => {
    const [reposo] = montajes;
    const montadas = new Set(reposo?.solidos.flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza])));
    expect(montadas).toEqual(new Set(lamina.piezas.map(({ id }) => id)));
  });

  it('conserva los mismos sólidos en todos los estados, para que se muevan y no aparezcan', () => {
    const [reposo, ...otros] = montajes.map(ids);
    expect(new Set(reposo).size).toBe(reposo?.length);
    for (const otro of otros) expect(otro).toEqual(reposo);
  });
});

const solido = ({ solidos }: Montaje, cual: string): Solido => {
  const encontrado = solidos.find(({ id }) => id === cual);
  if (encontrado === undefined) throw new Error(`No hay ningún sólido «${cual}»`);
  return encontrado;
};
const ancho = (uno: Solido): number => ('mide' in uno ? uno.mide[0] : 0);
const encendidos = ({ solidos }: Montaje): readonly string[] =>
  solidos.filter(({ id, luz }) => id.startsWith('elemento-') && luz === 1).map(({ id }) => id);
const tendidos = ({ solidos }: Montaje): readonly string[] =>
  solidos.filter((uno) => uno.forma === 'hilo' && uno.radio > 0.01).map(({ id }) => id);

describe('el array y los punteros que se sacan de él', () => {
  const con = (mirada: tira.Mirada): Montaje => tira.montaje({ mirada, bytes: false });

  it('`a` señala un entero y `&a`, los diez, con la cinta a escala', () => {
    expect(encendidos(con('a'))).toEqual(['elemento-0']);
    expect(encendidos(con('direccion-del-array'))).toHaveLength(10);
    expect(tira.cubiertos('a')).toEqual({ desde: 0, hasta: 4 });
    expect(tira.cubiertos('direccion-del-array')).toEqual({ desde: 0, hasta: 40 });
    const [corta = 0, larga = 0] = [con('a'), con('direccion-del-array')].map(
      (uno) => ancho(solido(uno, 'cinta')) + 0.1,
    );
    expect(larga / corta).toBeCloseTo(10);
  });

  it('sumar 1 lleva cuatro bytes más allá con `a` y al final del array con `&a`', () => {
    const pie = (id: Exclude<tira.Mirada, 'tamano' | 'parametro'>) => solido(con(id), `hilo-${id}`).en[0];
    expect((pie('a-mas-uno') - pie('a')) / tira.BYTE).toBeCloseTo(4);
    expect(pie('direccion-del-array')).toBeCloseTo(pie('a'));
    expect(pie('direccion-del-array-mas-uno')).toBeGreaterThan(tira.xDe(40));
  });

  it('`&a + 1` no enciende nada, porque después del array no hay ningún elemento', () => {
    expect(encendidos(con('direccion-del-array-mas-uno'))).toEqual([]);
    expect(tira.cubiertos('direccion-del-array-mas-uno')).toEqual({ desde: 40, hasta: 40 });
  });

  it('solo el parámetro tiene el hilo puesto cuando nadie toca nada', () => {
    expect(tendidos(tira.montaje(tira.EN_REPOSO))).toEqual(['hilo-v']);
    expect(tendidos(con('a'))).toEqual(['hilo-a', 'hilo-v']);
    expect(tendidos(con('tamano'))).toEqual(['hilo-v']);
  });

  it('la caja de `v` ocupa ocho bytes en la misma escala que el array', () => {
    expect(ancho(solido(con('parametro'), 'caja-de-v'))).toBeCloseTo(8 * tira.BYTE);
    expect(encendidos(con('parametro'))).toEqual(['elemento-0']);
  });

  it('al levantar el segundo elemento quedan a la vista sus cuatro bytes', () => {
    const altura = (bytes: boolean) => solido(tira.montaje({ mirada: null, bytes }), 'elemento-1').en[1];
    expect(altura(true) - altura(false)).toBeGreaterThan(1);
    const escritos = [0, 1, 2, 3].map((i) => solido(con('a'), `byte-${i}`).impresos?.[0]?.texto);
    expect(Number.parseInt(escritos.toReversed().join(''), 16)).toBe(11);
  });

  it('tiene un estado por cada paso de sus recorridos', () => {
    const estados = [tira.DEL_ARRAY_A_LA_FUNCION, tira.DOS_MANERAS_DE_SUMAR_UNO];
    expect(estados.map(({ length }) => length)).toEqual(array.recorridos.map(({ pasos }) => pasos.length));
  });
});

describe('la matriz, en filas y en una tira', () => {
  const elemento = (fila: number, columna: number, desplegada: number): Solido =>
    solido(filas.montaje({ mirada: null, desplegada }), `elemento-${fila}-${columna}`);

  it('desplegada, los doce enteros están seguidos y a la misma distancia', () => {
    const xs = [0, 1, 2].flatMap((i) => [0, 1, 2, 3].map((j) => elemento(i, j, 1).en[0]));
    const [primero = 0, ...saltos] = xs.slice(1).map((x, i) => x - (xs[i] ?? 0));
    expect(primero).toBeGreaterThan(0);
    for (const salto of saltos) expect(salto).toBeCloseTo(primero);
  });

  it('en filas, cada columna cae debajo de la anterior', () => {
    for (const j of [0, 1, 2, 3]) {
      expect(elemento(2, j, 0).en[0]).toBeCloseTo(elemento(0, j, 0).en[0]);
      expect(elemento(1, j, 0).en[2]).toBeGreaterThan(elemento(0, j, 0).en[2]);
    }
  });

  it('el final de la fila 0 y el principio de la 1 solo son el mismo sitio en la tira', () => {
    expect(filas.byteDe(0, 16)).toBe(filas.byteDe(1, 0));
    const [final, principio] = [filas.sitioDe(0, 16, 1), filas.sitioDe(1, 0, 1)];
    expect(final[0]).toBeCloseTo(principio[0]);
    expect(final[1]).toBeCloseTo(principio[1]);
    expect(filas.sitioDe(0, 16, 0)[0]).not.toBeCloseTo(filas.sitioDe(1, 0, 0)[0]);
  });

  it.each([
    ['m', ['elemento-0-0', 'elemento-0-1', 'elemento-0-2', 'elemento-0-3'], 0],
    ['m-mas-uno', ['elemento-1-0', 'elemento-1-1', 'elemento-1-2', 'elemento-1-3'], 16],
    ['fila-uno', ['elemento-1-0'], 16],
    ['fila-uno-mas-dos', ['elemento-1-2'], 24],
    ['final-de-la-fila-cero', [], 16],
  ] as const)('%s enciende %j y lleva al byte %i', (mirada, cuales, byte) => {
    expect(encendidos(filas.montaje({ mirada, desplegada: 0 }))).toEqual(cuales);
    const { fila, desplaza } = filas.EXPRESIONES.find(({ id }) => id === mirada) ?? { fila: -1, desplaza: 0 };
    expect(filas.byteDe(fila, desplaza)).toBe(byte);
    expect(tendidos(filas.montaje({ mirada, desplegada: 1 }))).toEqual([`hilo-${mirada}`]);
  });

  it('los números de las tarjetas y del cartón son los de la lámina', () => {
    expect(elemento(1, 2, 0).impresos?.[0]?.texto).toBe('12');
    const deLaUltima = solido(filas.montaje(filas.EN_REPOSO), 'fila-2').impresos?.map(({ texto }) => texto);
    expect(deLaUltima).toEqual(['32', '36', '40', '44']);
  });

  it('tiene un estado por cada paso de sus recorridos', () => {
    const estados = [filas.DEL_NOMBRE_AL_NUMERO, filas.EN_EL_ORDEN_DE_LA_MEMORIA];
    expect(estados.map(({ length }) => length)).toEqual(matriz.recorridos.map(({ pasos }) => pasos.length));
  });
});
