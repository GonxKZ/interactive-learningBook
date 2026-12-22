import { describe, expect, it } from 'vitest';
import array from '#contenido/laminas/lam-array-y-puntero-al-primero/lamina.ts';
import * as tira from '#contenido/laminas/lam-array-y-puntero-al-primero/montaje.ts';
import matriz from '#contenido/laminas/lam-matriz-de-tres-por-cuatro/lamina.ts';
import * as filas from '#contenido/laminas/lam-matriz-de-tres-por-cuatro/montaje.ts';
import { cuaternion, girar, suma } from '#dominio/montaje/algebra.ts';
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const estadosDelArray: readonly tira.Estado[] = [
  tira.REPOSO,
  { mirada: null, bytes: true },
  ...tira.EXPRESIONES.map(({ id }) => ({ mirada: id, bytes: false })),
  { mirada: 'parametro', bytes: false },
  { mirada: 'desde-el-parametro', bytes: false },
];
const estadosDeLaMatriz: readonly filas.Estado[] = [0, 0.5, 1].flatMap((desplegada) => [
  { mirada: null, desplegada, leida: false },
  ...filas.EXPRESIONES.flatMap(({ id }) => [false, true].map((leida) => ({ mirada: id, desplegada, leida }))),
]);

const LAMINAS = [
  { nombre: 'el array', lamina: array, montajes: estadosDelArray.map(tira.montaje) },
  { nombre: 'la matriz', lamina: matriz, montajes: estadosDeLaMatriz.map(filas.montaje) },
] as const;

/** Las esquinas de lo que tiene bulto, giradas si está girado. De una hoja, las de su contorno. */
function esquinas(uno: Solido): readonly V3[] {
  const q = cuaternion(uno.giro ?? [0, 0, 0]);
  const suyas = (): readonly V3[] => {
    if (uno.forma === 'hoja') return uno.hoja.contorno.map(([x, z]): V3 => [x, 0, z]);
    if (!('mide' in uno)) return [];
    const [ancho, alto, fondo] = uno.mide;
    return [-ancho / 2, ancho / 2].flatMap((x) =>
      [0, alto].flatMap((y) => [-fondo / 2, fondo / 2].map((z): V3 => [x, y, z])),
    );
  };
  return suyas().map((esquina) => suma(uno.en, girar(esquina, q)));
}

/** Lo que se sale de un marco de 4:3, posada la lámina o levantada, que es cuando el motor se acerca un 5 %. */
const loQueSeSale = ({ pose, solidos }: Montaje): readonly string[] =>
  [pose.distancia, pose.distancia * 0.95].flatMap((distancia) => {
    const camara = camaraDe({ ...pose, distancia }, { ancho: 4, alto: 3 });
    const seSale = (esquina: V3): boolean => {
      const { x, y } = proyectar(camara, esquina);
      return Math.min(x, y) < 0 || Math.max(x, y) > 1;
    };
    return solidos.filter((uno) => esquinas(uno).some(seSale)).map(({ id }) => id);
  });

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

  it('cabe entero en el marco en todos los estados, posado y levantado', () => {
    for (const uno of montajes) expect(loQueSeSale(uno)).toEqual([]);
  });

  it('la ficha que se coge no se aparta al separar la lámina, y su hilo llega a ella', () => {
    const cogidas = montajes.flatMap(({ solidos }) =>
      solidos.filter(({ id, luz }) => id.startsWith('ficha-') && luz === 1),
    );
    expect(cogidas.length).toBeGreaterThan(0);
    for (const { aparte } of cogidas) expect(aparte).toEqual([0, 0, 0]);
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

  it('sin nada que medir, la cinta no asoma del cartón', () => {
    for (const uno of [tira.montaje(tira.REPOSO), con('direccion-del-array-mas-uno')]) {
      const [cinta, carton] = [solido(uno, 'cinta'), solido(uno, 'tira')];
      expect(Math.abs(cinta.en[0]) + ancho(cinta) / 2).toBeLessThan(ancho(carton) / 2);
      expect(cinta.en[1]).toBeGreaterThan(carton.en[1]);
    }
  });

  it('sumar 1 lleva cuatro bytes más allá con `a` y al final del array con `&a`', () => {
    const pie = (id: Exclude<tira.Mirada, 'tamano' | 'parametro' | 'desde-el-parametro'>) =>
      solido(con(id), `hilo-${id}`).en[0];
    expect((pie('a-mas-uno') - pie('a')) / tira.BYTE).toBeCloseTo(4);
    expect(pie('direccion-del-array')).toBeCloseTo(pie('a'));
  });

  it('el hilo de `&a + 1` cae en el hueco del 40, pegado al array, y no atraviesa el cartón', () => {
    const { solidos } = con('direccion-del-array-mas-uno');
    const hilo = solidos.find(({ id }) => id === 'hilo-direccion-del-array-mas-uno');
    const marco = solidos.find(({ id }) => id === 'final');
    const carton = solidos.find(({ id }) => id === 'tira');
    if (hilo?.forma !== 'hilo' || marco?.forma !== 'hoja' || carton?.forma !== 'caja')
      throw new Error('Tiene que haber un hilo, un marco y un cartón');
    const canto = carton.en[0] + carton.mide[0] / 2;
    const hueco = marco.hoja.huecos?.[0] ?? [];
    const [xs, zs] = [hueco.map(([x]) => marco.en[0] + x), hueco.map(([, z]) => marco.en[2] + z)];
    expect(Math.min(...xs) - canto).toBeLessThan(tira.BYTE / 2);
    const [x, , z] = hilo.en;
    expect(x).toBeGreaterThan(Math.min(...xs));
    expect(x).toBeLessThan(Math.max(...xs));
    expect(z).toBeGreaterThan(Math.min(...zs));
    expect(z).toBeLessThan(Math.max(...zs));
    const fondo = carton.en[2] - carton.mide[2] / 2;
    for (let t = 0; t <= 1; t += 0.01) {
      const [a = 0, b = 0, c = 0] = hilo.en.map((desde, eje) => desde + ((hilo.hasta[eje] ?? 0) - desde) * t);
      expect(a < canto && b < carton.mide[1] && c > fondo, `a ${String(t)} del pie`).toBe(false);
    }
  });

  it('`&a + 1` no enciende nada, porque después del array no hay ningún elemento', () => {
    expect(encendidos(con('direccion-del-array-mas-uno'))).toEqual([]);
    expect(tira.cubiertos('direccion-del-array-mas-uno')).toEqual({ desde: 40, hasta: 40 });
  });

  it('solo el parámetro tiene el hilo puesto cuando nadie toca nada', () => {
    expect(tendidos(tira.montaje(tira.REPOSO))).toEqual(['hilo-v']);
    expect(tendidos(con('a'))).toEqual(['hilo-a', 'hilo-v']);
    expect(tendidos(con('tamano'))).toEqual(['hilo-v']);
  });

  it('el hilo de `v` llega al byte 0 sin tachar su número', () => {
    const uno = tira.montaje(tira.REPOSO);
    const [hilo, carton] = [solido(uno, 'hilo-v'), solido(uno, 'tira')];
    const cero = carton.impresos?.find(({ texto }) => texto === '0');
    if (hilo.forma !== 'hilo' || carton.forma !== 'caja' || cero === undefined)
      throw new Error('Tiene que haber un hilo, y un cartón con su 0');
    const camara = camaraDe(uno.pose, { ancho: 4, alto: 3 });
    const enElMarco = (donde: V3): readonly [number, number] => {
      const { x, y } = proyectar(camara, donde);
      return [x * 4, y * 3];
    };
    const numero = enElMarco(suma(carton.en, [cero.en[0], carton.mide[1], cero.en[1]]));
    const borde = enElMarco(suma(carton.en, [cero.en[0] + cero.cuerpo / 2, carton.mide[1], cero.en[1]]));
    const lejos = Array.from({ length: 101 }, (_, i) => {
      const [x = 0, y = 0, z = 0] = hilo.en.map(
        (desde, eje) => desde + (((hilo.hasta[eje] ?? 0) - desde) * i) / 100,
      );
      const [a, b] = enElMarco([x, y, z]);
      return Math.hypot(a - numero[0], b - numero[1]);
    });
    expect(Math.min(...lejos)).toBeGreaterThan(Math.hypot(borde[0] - numero[0], borde[1] - numero[1]));
  });

  it('la caja de `v` ocupa ocho bytes en la misma escala que el array', () => {
    expect(ancho(solido(con('parametro'), 'caja-de-v'))).toBeCloseTo(8 * tira.BYTE);
  });

  it('al copiar la dirección se enciende `v`, y el entero, al seguirla', () => {
    const encendida = (mirada: tira.Mirada) => solido(con(mirada), 'caja-de-v').luz === 1;
    expect([encendida('a'), encendida('parametro'), encendida('desde-el-parametro')]).toEqual([
      false,
      true,
      false,
    ]);
    expect(encendidos(con('parametro'))).toEqual([]);
    expect(encendidos(con('desde-el-parametro'))).toEqual(['elemento-0']);
    for (const mirada of ['parametro', 'desde-el-parametro'] as const)
      expect(solido(con(mirada), 'hilo-v').luz).toBe(1);
  });

  it('al levantar el segundo elemento quedan a la vista sus cuatro bytes', () => {
    const altura = (bytes: boolean) => solido(tira.montaje({ mirada: null, bytes }), 'elemento-1').en[1];
    expect(altura(true) - altura(false)).toBeGreaterThan(1);
    const escritos = [0, 1, 2, 3].map((i) => solido(con('a'), `byte-${i}`).impresos?.[0]?.texto);
    expect(Number.parseInt(escritos.toReversed().join(''), 16)).toBe(11);
  });

  it('separados, los bytes del segundo elemento quedan delante de su sitio y no del vecino', () => {
    const { solidos } = tira.montaje(tira.REPOSO);
    for (const { en, aparte } of solidos.filter(({ id }) => id.startsWith('byte-'))) {
      const x = en[0] + (aparte?.[0] ?? 0);
      expect(x).toBeGreaterThan(tira.xDe(4));
      expect(x).toBeLessThan(tira.xDe(8));
    }
  });
});

describe('la matriz, en filas y en una tira', () => {
  const elemento = (fila: number, columna: number, desplegada: number): Solido =>
    solido(filas.montaje({ ...filas.REPOSO, desplegada }), `elemento-${fila}-${columna}`);

  it('desplegada, los doce enteros están seguidos y a la misma distancia', () => {
    const xs = [0, 1, 2].flatMap((i) => [0, 1, 2, 3].map((j) => elemento(i, j, 1).en[0]));
    const [primero = 0, ...saltos] = xs.slice(1).map((x, i) => x - (xs[i] ?? 0));
    expect(primero).toBeGreaterThan(0);
    for (const salto of saltos) expect(salto).toBeCloseTo(primero);
  });

  it('separada, ninguna tarjeta tapa los números de byte de la fila de encima', () => {
    const { solidos, pose } = filas.montaje(filas.REPOSO);
    const altura = (pose.altura * Math.PI) / 180;
    const enLaHoja = (y: number, z: number) => y * Math.cos(altura) - z * Math.sin(altura);
    const suelto = (cual: string) => {
      const uno = solidos.find(({ id }) => id === cual);
      if (uno === undefined || !('mide' in uno)) throw new Error(`«${cual}» tiene que ser una caja`);
      const [, sube = 0, sale = 0] = uno.aparte ?? [];
      return { y: uno.en[1] + sube + uno.mide[1], z: uno.en[2] + sale, fondo: uno.mide[2] };
    };
    for (const i of [0, 1]) {
      const carton = suelto(`fila-${i}`);
      const tarjeta = suelto(`elemento-${i + 1}-0`);
      const numeros = enLaHoja(carton.y, carton.z + carton.fondo / 2);
      expect(enLaHoja(tarjeta.y, tarjeta.z - tarjeta.fondo / 2)).toBeLessThan(numeros);
    }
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
    expect(encendidos(filas.montaje({ ...filas.REPOSO, mirada }))).toEqual(cuales);
    const { fila, desplaza } = filas.EXPRESIONES.find(({ id }) => id === mirada) ?? { fila: -1, desplaza: 0 };
    expect(filas.byteDe(fila, desplaza)).toBe(byte);
    expect(tendidos(filas.montaje({ ...filas.REPOSO, mirada, desplegada: 1 }))).toEqual([`hilo-${mirada}`]);
  });

  it('los números de las tarjetas y del cartón son los de la lámina', () => {
    expect(elemento(1, 2, 0).impresos?.[0]?.texto).toBe('12');
    const deLaUltima = solido(filas.montaje(filas.REPOSO), 'fila-2').impresos?.map(({ texto }) => texto);
    expect(deLaUltima).toEqual(['32', '36', '40', '44']);
  });

  it('se lee el 12 y ningún otro, y solo cuando ya se tiene su dirección', () => {
    const subidas = (paso: number): readonly string[] => {
      const uno = filas.montaje(filas.estadoDelPaso('del-nombre-al-numero', paso));
      return uno.solidos
        .filter(({ id, en: [, y] }) => id.startsWith('elemento-') && y > 1)
        .map(({ id }) => id);
    };
    expect([0, 1, 2, 3].flatMap(subidas)).toEqual([]);
    expect(subidas(4)).toEqual(['elemento-1-2']);
  });
});
