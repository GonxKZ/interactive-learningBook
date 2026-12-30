/** Los montajes de «Cuando sumar está mal»: qué enseñan y que nada se meta dentro de nada en ningún paso. */
import { describe, expect, it } from 'vitest';
import laminaDeKahan from '#contenido/laminas/lam-suma-de-kahan/lamina.ts';
import * as deKahan from '#contenido/laminas/lam-suma-de-kahan/montaje.ts';
import laminaDeLaFma from '#contenido/laminas/lam-un-redondeo-o-dos/lamina.ts';
import * as deLaFma from '#contenido/laminas/lam-un-redondeo-o-dos/montaje.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';
import { escribir, restar } from '#dominio/numeros/racional.ts';

interface Paso extends Montaje {
  readonly donde: string;
}
const pasosDe = <E>(
  recorridos: Readonly<Record<string, readonly E[]>>,
  montar: (estado: E) => Montaje,
): readonly Paso[] =>
  Object.entries(recorridos).flatMap(([recorrido, estados]) =>
    estados.map((estado, paso) => ({ donde: `${recorrido}, paso ${String(paso + 1)}`, ...montar(estado) })),
  );

const solido = ({ solidos }: Montaje, id: string): Solido => {
  const encontrado = solidos.find((uno) => uno.id === id);
  if (encontrado === undefined) throw new Error(`No hay ningún sólido «${id}»`);
  return encontrado;
};
const letras = (montaje: Montaje, id: string): string =>
  (solido(montaje, id).impresos ?? []).map(({ texto }) => texto).join(' / ');
/** Las bolas que están puestas. Las otras se quedan encogidas en el fondo de su hueco. */
const puestas = ({ solidos }: Montaje, prefijo: string): number =>
  solidos.filter(
    (uno) => new RegExp(`^${prefijo}-\\d+$`, 'u').test(uno.id) && 'mide' in uno && uno.mide[0] > 0.5,
  ).length;

const LAMINAS: readonly (readonly [
  string,
  Lamina,
  Readonly<Record<string, readonly unknown[]>>,
  readonly Paso[],
  (recorrido: string, paso: number) => Montaje,
])[] = [
  [
    'la suma de Kahan',
    laminaDeKahan,
    deKahan.PASOS,
    pasosDe(deKahan.PASOS, deKahan.montaje),
    (recorrido, paso) => deKahan.montaje(deKahan.estadoDelPaso(recorrido, paso)),
  ],
  [
    'los dos caminos',
    laminaDeLaFma,
    deLaFma.PASOS,
    pasosDe(deLaFma.PASOS, deLaFma.montaje),
    (recorrido, paso) => deLaFma.montaje(deLaFma.estadoDelPaso(recorrido, paso)),
  ],
];

type Lados = readonly [number, number, number];
interface Caja {
  readonly id: string;
  readonly desde: Lados;
  readonly hasta: Lados;
}
/** Lo que ocupa un sólido, con todas sus copias. Los hilos no cuentan, porque salen de dentro de otros. */
function cajaDe(uno: Solido, separado: boolean): readonly Caja[] {
  if (!('mide' in uno)) return [];
  const {
    id,
    en,
    mide: [ancho, alto, fondo],
    copias,
    aparte = [0, 0, 0],
  } = uno;
  const lejos = separado ? 1 : 0;
  const [x, y, z] = [en[0] + lejos * aparte[0], en[1] + lejos * aparte[1], en[2] + lejos * aparte[2]];
  const [[a, b, c], [da, db, dc]] = [copias?.cuantas ?? [1, 1, 1], copias?.paso ?? [0, 0, 0]];
  return [
    {
      id,
      desde: [x - ancho / 2, y, z - fondo / 2],
      hasta: [x + ancho / 2 + (a - 1) * da, y + alto + (b - 1) * db, z + fondo / 2 + (c - 1) * dc],
    },
  ];
}
const seMeten = (una: Caja, otra: Caja): boolean =>
  ([0, 1, 2] as const).every(
    (eje) => Math.min(una.hasta[eje], otra.hasta[eje]) - Math.max(una.desde[eje], otra.desde[eje]) > 0.005,
  );

describe.each(LAMINAS)('el montaje de %s', (_, lamina, recorridos, pasos, dibujar) => {
  it('tiene algún sólido de cada pieza de la lámina, y ninguno de otra ni suelto, salvo los de muestra', () => {
    for (const { solidos } of pasos) {
      const suyos = solidos.filter(({ id }) => !id.startsWith('muestra-de-'));
      expect(new Set(suyos.map(({ pieza }) => pieza))).toEqual(new Set(lamina.piezas.map(({ id }) => id)));
    }
  });
  it('conserva los mismos sólidos en todos los pasos, sin repetir nombres', () => {
    const [primero = [], ...demas] = pasos.map(({ solidos }) => solidos.map(({ id }) => id));
    expect(new Set(primero).size).toBe(primero.length);
    for (const ids of demas) expect(ids).toEqual(primero);
  });
  it('en cada paso cambia algo del anterior, y pedir uno de más es un error', () => {
    for (const { id, pasos: contados } of lamina.recorridos) {
      const dibujos = contados.map((_uno, paso) => JSON.stringify(dibujar(id, paso)));
      const quietos = dibujos.flatMap((dibujo, paso) => (dibujo === dibujos[paso - 1] ? [paso + 1] : []));
      expect(quietos, id).toEqual([]);
      expect(() => dibujar(id, contados.length)).toThrow('no conoce el paso');
    }
    expect(() => dibujar('otro', 0)).toThrow('«otro»');
  });
  it('hay un estado por cada paso de cada recorrido', () => {
    expect(Object.entries(recorridos).map(([id, estados]) => [id, estados.length])).toEqual(
      lamina.recorridos.map(({ id, pasos: contados }) => [id, contados.length]),
    );
  });
  it.each([
    ['en reposo', false],
    ['con las piezas separadas', true],
  ])('no mete un sólido dentro de otro, %s', (_como, separado) => {
    const metidos = pasos.flatMap(({ donde, solidos }) => {
      const cajas = solidos.flatMap((uno) => cajaDe(uno, separado));
      return cajas.flatMap((una, puesto) =>
        cajas
          .slice(puesto + 1)
          .filter((otra) => seMeten(una, otra))
          .map((otra) => `${donde}: ${una.id} y ${otra.id}`),
      );
    });
    expect(metidos).toEqual([]);
  });
  it('no deja que ninguna letra se salga de su sólido', () => {
    const fuera = pasos.flatMap(({ donde, solidos }) =>
      solidos.flatMap((uno) => {
        if (!('mide' in uno)) return [];
        const [ancho, , fondo] = uno.mide;
        return (uno.impresos ?? [])
          .filter(({ texto, en: [x, z], cuerpo, letra }) => {
            const largo = texto.length * cuerpo * (letra === 'codigo' ? 0.6 : 0.52);
            return Math.abs(x) + largo / 2 > ancho / 2 + 0.01 || Math.abs(z) + cuerpo / 2 > fondo / 2 + 0.01;
          })
          .map(({ texto }) => `${donde}: «${texto}» en ${uno.id}`);
      }),
    );
    expect(fuera).toEqual([]);
  });
});

describe('la libreta de Kahan', () => {
  const { cuentaDe, montaje, PASOS, REPOSO, FASE, VUELTAS } = deKahan;
  const paso = (recorrido: string, cual: number): Montaje => montaje(PASOS[recorrido]?.[cual] ?? REPOSO);

  it('hace las cinco vueltas de la tabla del capítulo', () => {
    const tabla = Array.from({ length: VUELTAS }, (_, cual) => {
      const { y, exacta, t, c } = cuentaDe(cual + 1, true);
      return [y, exacta, t, c].map((valor) => escribir(valor, 4));
    });
    expect(tabla).toEqual([
      ['0,4', '100,4', '100', '−0,4'],
      ['0,8', '100,8', '101', '0,2'],
      ['0,2', '101,2', '101', '−0,2'],
      ['0,6', '101,6', '102', '0,4'],
      ['0', '102', '102', '0'],
    ]);
  });
  it('sin libreta, el total no se mueve', () => {
    for (let vuelta = 1; vuelta <= VUELTAS; vuelta += 1) {
      const { y, t, llegado, c } = cuentaDe(vuelta, false);
      expect([y, t, llegado, c].map((valor) => escribir(valor, 4))).toEqual(['0,4', '100', '0,4', '0']);
    }
  });
  it('pone una bola por cada décima, cuando le toca', () => {
    const cuentas = (PASOS['una-vuelta'] ?? []).map((estado) => {
      const vista = montaje(estado);
      return ['pedida', 'llegada', 'falta', 'sobra'].map((fila) => puestas(vista, fila));
    });
    expect(cuentas).toEqual([
      [4, 0, 0, 0],
      [0, 0, 4, 0],
      [8, 0, 4, 0],
      [8, 0, 4, 0],
      [8, 0, 4, 0],
      [8, 10, 4, 0],
      [8, 10, 0, 2],
      [0, 0, 0, 2],
    ]);
    expect(puestas(paso('una-vuelta', 0), 'decima')).toBe(4);
  });
  it('escribe cada valor cuando se conoce', () => {
    const letreros = [
      'total-de-antes',
      'total-nuevo',
      'letrero-de-y',
      'suma-exacta',
      'letrero-de-lo-llegado',
      'hoja',
    ];
    const vistas = (PASOS['una-vuelta'] ?? []).map((estado) =>
      letreros.map((id) => letras(montaje(estado), id)),
    );
    expect(vistas[0]).toEqual([
      's = 100',
      't = 100',
      'y = 0,4',
      '100 + 0,4 = 100,4',
      't − s',
      'c = 0 / nada',
    ]);
    expect(vistas[1]).toEqual(['s = 100', 't', 'y', 's + y', 't − s', 'c = −0,4 / faltan']);
    expect(vistas[2]).toEqual(['s = 100', 't', 'y = 0,8', 's + y', 't − s', 'c = −0,4 / faltan']);
    expect(vistas[4]).toEqual([
      's = 100',
      't = 101',
      'y = 0,8',
      '100 + 0,8 = 100,8',
      't − s',
      'c = −0,4 / faltan',
    ]);
    expect(vistas[6]).toEqual([
      's = 100',
      't = 101',
      'y = 0,8',
      '100 + 0,8 = 100,8',
      't − s = 1',
      'c = 0,2 / sobran',
    ]);
    expect(vistas[7]).toEqual(['s = 101', 't', 'y', 's + y', 't − s', 'c = 0,2 / sobran']);
  });
  it('el hilo del total nuevo sale de donde está la bola, en las cinco vueltas', () => {
    const salidas = [1, 2, 3, 4, 5].map((vuelta) => {
      const vista = montaje({ vuelta, fase: FASE.redondear, libreta: true });
      const [bola, cable] = [solido(vista, 'bola-de-la-suma'), solido(vista, 'hilo-del-nuevo')];
      expect(cable.en[0]).toBe(bola.en[0]);
      return bola.en[0];
    });
    expect(salidas).toEqual([-7.5, 7.5, -7.5, 7.5, -7.5]);
  });
  it('los hilos tendidos son los de la cuenta que se acaba de hacer', () => {
    const tendidos = (vista: Montaje): readonly string[] =>
      vista.solidos.filter((uno) => uno.forma === 'hilo' && (uno.luz ?? 0) > 0).map(({ id }) => id);
    const deLaY = ['hilo-del-sumando', 'hilo-de-la-libreta'];
    const deLaSuma = ['hilo-de-antes', 'hilo-del-nuevo'];
    expect((PASOS['una-vuelta'] ?? []).map((estado) => tendidos(montaje(estado)))).toEqual([
      [...deLaY, ...deLaSuma],
      [],
      deLaY,
      [...deLaY, 'hilo-de-antes'],
      [...deLaY, ...deLaSuma],
      [...deLaY, ...deLaSuma],
      ['hilo-de-lo-llegado', 'hilo-de-lo-pedido', ...deLaSuma],
      [],
    ]);
    expect(tendidos(paso('sin-libreta', 1))).toEqual(deLaSuma);
    expect(tendidos(paso('sin-libreta', 2))).toEqual(['hilo-del-sumando']);
  });
  it('la bola de la regla va al sitio de la suma y luego al vecino más cercano', () => {
    const x = (cual: number): number => solido(paso('una-vuelta', cual), 'bola-de-la-suma').en[0];
    expect([x(2), x(3), x(4)]).toEqual([-7.5, 4.5, 7.5]);
    expect(letras(paso('una-vuelta', 3), 'vecino-de-abajo')).toBe('100');
    expect(letras(paso('una-vuelta', 3), 'vecino-de-arriba')).toBe('101');
  });
  it('si el compilador simplifica, compara `y` consigo misma y no apunta nada', () => {
    expect(letras(paso('sin-libreta', 0), 'letrero-de-lo-llegado')).toBe('y = 0,4');
    expect(letras(paso('sin-libreta', 1), 'hoja')).toBe('c = 0 / borrada');
    expect(letras(paso('sin-libreta', 4), 'total-de-antes')).toBe('s = 100');
    expect(solido(paso('sin-libreta', 1), 'libreta').material).not.toBe(
      solido(montaje(REPOSO), 'libreta').material,
    );
    expect(letras(montaje({ vuelta: 5, fase: FASE.apuntar, libreta: true }), 'hoja')).toBe('c = 0 / nada');
  });
});

describe('los dos caminos de x · x − 1', () => {
  const { X, PRODUCTO, REDONDEADO, conDos, conUna, cifrasDe, montaje, xDe, CABEN, DECIMALES, PASOS, REPOSO } =
    deLaFma;
  const paso = (recorrido: string, cual: number): Montaje => montaje(PASOS[recorrido]?.[cual] ?? REPOSO);
  const REPOSO_MONTADO = montaje();
  const altoDe = (solidos: readonly Solido[], cual: string): number | undefined => {
    const uno = solidos.find(({ id }) => id === cual);
    return uno !== undefined && 'mide' in uno ? uno.mide[1] : undefined;
  };
  /** Las cifras de una fila, por el alto de sus tacos. Donde no hay cifra, un punto. */
  const fila = ({ solidos }: Montaje, cual: string): string =>
    Array.from({ length: DECIMALES + 1 }, (_, columna) => {
      const alto = altoDe(solidos, `${cual}-${String(columna)}`);
      return alto === altoDe(solidos, 'muestra-de-un-1')
        ? '1'
        : alto === altoDe(solidos, 'muestra-de-un-0')
          ? '0'
          : '.';
    }).join('');

  it('parte del `float` más cercano a 1,0008 y hace las cuentas del capítulo', () => {
    expect(Number(X.n) / Number(X.d)).toBe(Math.fround(1.0008));
    const [dos, una] = [conDos(REPOSO), conUna(REPOSO)].map(({ n, d }) =>
      (Number(n) / Number(d)).toFixed(10),
    );
    expect([dos, una]).toEqual(['0.0016006231', '0.0016006671']);
    expect(Number(REDONDEADO.n) / Number(REDONDEADO.d)).toBe(Math.fround(Math.fround(1.0008) ** 2));
  });
  it('enseña las 47 cifras del producto y las que se quedan en cada camino', () => {
    const final = REPOSO_MONTADO;
    expect(fila(final, 'producto')).toBe('10000000001101000111001101011110011011111010001');
    expect(fila(final, 'redondeado')).toBe('100000000011010001110011'.padEnd(47, '.'));
    expect(fila(final, 'dos')).toBe('11010001110011'.padStart(24, '.').padEnd(47, '.'));
    expect(fila(final, 'fma')).toBe('110100011100110101111010'.padStart(34, '.').padEnd(47, '.'));
  });
  it('antes de redondear, la FMA tiene las 37 cifras', () => {
    expect(fila(paso('con-y-sin-fma', 5), 'fma')).toBe(
      '1101000111001101011110011011111010001'.padStart(47, '.'),
    );
    expect(fila(paso('con-y-sin-fma', 4), 'fma')).toBe('.'.repeat(47));
    expect(letras(paso('con-y-sin-fma', 5), 'rotulo-fma')).toBe('x · x − 1 / 0,0016006671060…');
    expect(letras(REPOSO_MONTADO, 'rotulo-fma')).toBe('fmaf(x, x, −1) / 0,0016006671357…');
  });
  it('las filas se van llenando en el orden del recorrido', () => {
    const puestas = (PASOS['con-y-sin-fma'] ?? []).map((estado) => {
      const vista = montaje(estado);
      return ['producto', 'redondeado', 'dos', 'fma'].filter((cual) => fila(vista, cual).includes('1'));
    });
    expect(puestas.map(({ length }) => length)).toEqual([0, 1, 2, 3, 3, 4, 4]);
  });
  it('el hilo llega a la FMA antes de que haga la resta', () => {
    const vistas = [3, 4, 5].map((cual) => paso('con-y-sin-fma', cual));
    expect(vistas.map((vista) => solido(vista, 'hilo-a-la-fma').luz)).toEqual([0, 1, 1]);
    expect(vistas.map((vista) => solido(vista, 'hilo-de-la-resta-a-una').luz)).toEqual([0, 0, 1]);
  });
  it('la misma cifra está en la misma columna en todas las filas', () => {
    const final = REPOSO_MONTADO;
    for (const cual of ['producto', 'redondeado', 'dos', 'fma']) {
      expect(solido(final, `${cual}-10`).en[0]).toBe(xDe(10));
    }
    expect(solido(final, `producto-${String(CABEN - 1)}`).pieza).toBe('producto');
    expect(solido(final, `producto-${String(CABEN)}`).pieza).toBe('sobrantes');
  });
  it('un número menos él mismo deja lo que se cayó al redondear', () => {
    const final = paso('un-numero-menos-el-mismo', 3);
    const sobra = restar(PRODUCTO, REDONDEADO);
    expect(fila(final, 'fma').replaceAll('.', '0')).toBe(cifrasDe(sobra).join(''));
    expect(letras(final, 'rotulo-fma')).toBe(`fmaf(x, x, −x²) / ${escribir(sobra, 11)}`);
    expect(letras(final, 'rotulo-dos')).toBe('float(x²) − float(x²) / 0');
    expect(fila(final, 'dos')).toBe('0'.padEnd(47, '.'));
    expect(letras(final, 'ficha-de-lo-que-se-resta')).toBe('− x² / redondeado');
    expect(letras(montaje(REPOSO), 'ficha-de-lo-que-se-resta')).toBe('− 1');
  });
  it('un número que no cabe en las columnas da un error', () => {
    expect(() => cifrasDe({ n: 5n, d: 2n })).toThrow('No cabe en las columnas');
    expect(() => cifrasDe({ n: 1n, d: 3n })).toThrow('No cabe en las columnas');
    expect(() => cifrasDe({ n: -1n, d: 1n })).toThrow('No cabe en las columnas');
  });
});
