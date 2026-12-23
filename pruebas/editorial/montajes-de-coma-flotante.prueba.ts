/** Los montajes de «Números con coma»: qué enseñan y que nada se meta dentro de nada en ningún paso. */
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import laminaDeUnDouble from '#contenido/laminas/lam-anatomia-de-un-double/lamina.ts';
import * as deUnDouble from '#contenido/laminas/lam-anatomia-de-un-double/montaje.ts';
import laminaDeLaRecta from '#contenido/laminas/lam-recta-de-los-flotantes/lamina.ts';
import * as deLaRecta from '#contenido/laminas/lam-recta-de-los-flotantes/montaje.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';
import { redondear, valorDeOrden } from '#dominio/numeros/formato.ts';
import type { Formato } from '#dominio/numeros/formato.ts';
import { racional } from '#dominio/numeros/racional.ts';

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

const LAMINAS: readonly (readonly [
  string,
  Lamina,
  Readonly<Record<string, readonly unknown[]>>,
  readonly Paso[],
  (recorrido: string, paso: number) => Montaje,
])[] = [
  [
    'un double',
    laminaDeUnDouble,
    deUnDouble.PASOS,
    pasosDe(deUnDouble.PASOS, deUnDouble.montaje),
    (recorrido, paso) => deUnDouble.montaje(deUnDouble.estadoDelPaso(recorrido, paso)),
  ],
  [
    'la recta',
    laminaDeLaRecta,
    deLaRecta.PASOS,
    pasosDe(deLaRecta.PASOS, deLaRecta.montaje),
    (recorrido, paso) => deLaRecta.montaje(deLaRecta.estadoDelPaso(recorrido, paso)),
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
  it('tiene algún sólido de cada pieza de la lámina y ninguno de otra', () => {
    for (const { solidos } of pasos) {
      expect(new Set(solidos.map(({ pieza }) => pieza))).toEqual(new Set(lamina.piezas.map(({ id }) => id)));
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

describe('un double abierto', () => {
  const { leer, montaje, alternar, REPOSO, LECTURA, PASOS } = deUnDouble;
  const todoLeido = (bits: bigint): Montaje => montaje({ bits, leido: LECTURA.todo });

  it.each([
    [0x3ff8000000000000n, '+', 1023, 0, '1', ['2⁰', '2¹'], 0.5, '1,5'],
    [0x3fb999999999999an, '+', 1019, -4, '1', ['2⁻⁴', '2⁻³'], 0.6, '0,10000000000000000555…'],
    [0xc01a000000000000n, '−', 1025, 2, '1', ['2²', '2³'], 0.625, '−6,5'],
    [1n, '+', 0, -1022, '0', ['0', '2⁻¹⁰²²'], 2 ** -52, '4,94065645841… · 10⁻³²⁴'],
    [0n, '+', 0, -1022, '0', ['0', '2⁻¹⁰²²'], 0, '0'],
    [1n << 63n, '−', 0, -1022, '0', ['0', '2⁻¹⁰²²'], 0, '−0'],
    [0x7fefffffffffffffn, '+', 2046, 1023, '1', ['2¹⁰²³', '2¹⁰²⁴'], 1 - 2 ** -52, '1,79769313486… · 10³⁰⁸'],
    [0x7ff0000000000000n, '+', 2047, null, '?', null, 0, '∞'],
    [0xfff0000000000000n, '−', 2047, null, '?', null, 0, '−∞'],
    [0x7ff8000000000000n, '+', 2047, null, '?', null, 0.5, 'NaN'],
  ] as const)('lee %x', (bits, signo, campo, exponente, oculto, ventana, parte, valor) => {
    const leido = leer(bits);
    expect(leido).toEqual({ signo, campo, exponente, oculto, ventana, parte: leido.parte, valor });
    expect(leido.parte).toBeCloseTo(parte, 12);
  });

  test.prop([fc.double({ noNaN: true, noDefaultInfinity: true })])(
    'con cualquier número, lo leído lo vuelve a montar',
    (numero) => {
      const vista = new DataView(new ArrayBuffer(8));
      vista.setFloat64(0, numero);
      const { signo, exponente, oculto, parte } = leer(vista.getBigUint64(0));
      const magnitud = (Number(oculto) + parte) * 2 ** Math.max(exponente ?? 0, -1022);
      expect(Object.is(signo === '−' ? -magnitud : magnitud, numero)).toBe(true);
    },
  );

  test.prop([fc.bigInt({ min: 0n, max: (1n << 64n) - 1n }), fc.integer({ min: 0, max: 63 })])(
    'tocar dos veces un taco lo deja como estaba',
    (bits, bit) => {
      const antes = { bits, leido: LECTURA.todo };
      const tocado = alternar(antes, bit);
      expect(tocado.bits).not.toBe(bits);
      expect(alternar(tocado, bit)).toEqual(antes);
    },
  );

  it('hay un taco por bit, en cuatro renglones de dieciséis y encendido si vale 1', () => {
    const tacos = montaje(REPOSO)
      .solidos.filter(({ id }) => id.startsWith('bit-') && id !== 'bit-oculto')
      .toSorted((uno, otro) => uno.en[2] - otro.en[2] || uno.en[0] - otro.en[0]);
    expect(tacos.map(({ impresos }) => impresos?.[0]?.texto).join('')).toBe(
      0x3ff8000000000000n.toString(2).padStart(64, '0'),
    );
    expect(tacos.filter(({ luz }) => luz === 1)).toHaveLength(11);
    expect([0, 1, 11, 12, 63].map((lugar) => tacos[lugar]?.pieza)).toEqual([
      'signo',
      'exponente',
      'exponente',
      'fraccion',
      'ultimo-bit',
    ]);
  });
  it('los renglones tienen dieciséis tacos y las bandejas no dejan ninguno fuera', () => {
    const { solidos } = montaje(REPOSO);
    const renglones = new Map<number, number>();
    for (const { id, en, pieza } of solidos.filter((uno) => /^bit-\d+$/u.test(uno.id))) {
      renglones.set(en[2], (renglones.get(en[2]) ?? 0) + 1);
      const debajo = solidos.filter(
        (uno) =>
          uno.id.startsWith('bandeja-') &&
          'mide' in uno &&
          uno.en[2] === en[2] &&
          Math.abs(uno.en[0] - en[0]) < uno.mide[0] / 2,
      );
      expect(
        debajo.map((una) => una.pieza),
        id,
      ).toEqual([pieza === 'ultimo-bit' ? 'fraccion' : pieza]);
    }
    expect([...renglones.values()]).toEqual([16, 16, 16, 16]);
  });
  it('cada cuatro tacos llevan su cifra hexadecimal debajo', () => {
    const decimo = todoLeido(0x3fb999999999999an);
    const cifras = Array.from({ length: 16 }, (_, cual) => letras(decimo, `hexadecimal-${String(cual)}`));
    expect(cifras.join('')).toBe('3fb999999999999a');
    expect(solido(decimo, 'hexadecimal-0').en[0]).toBeGreaterThan(deUnDouble.xDelBit(63));
    expect(solido(decimo, 'hexadecimal-0').en[0]).toBeLessThan(deUnDouble.xDelBit(60));
  });
  it('enseña cada cosa cuando se lee, y no antes', () => {
    const placas = [
      'placa-signo',
      'placa-exponente',
      'placa-resultado',
      'extremo-de-abajo',
      'bit-oculto',
      'placa-valor',
    ];
    const vistas = (PASOS['uno-y-medio'] ?? []).map((estado) => {
      const paso = montaje(estado);
      return placas.map((id) => letras(paso, id));
    });
    expect(vistas).toEqual([
      ['', '', '', '', '', ''],
      ['+', '', '', '', '', ''],
      ['+', '1023', '', '', '', ''],
      ['+', '1023', '0', '', '', ''],
      ['+', '1023', '0', '2⁰ / 1', '', ''],
      ['+', '1023', '0', '2⁰ / 1', '1', ''],
      ['+', '1023', '0', '2⁰ / 1', '1', ''],
      ['+', '1023', '0', '2⁰ / 1', '1', '1,5'],
    ]);
  });
  it('la pesa del sesgo baja al plato al restarla', () => {
    const altura = (leido: number): number => solido(montaje({ ...REPOSO, leido }), 'pesa').en[1];
    expect(altura(LECTURA.exponente)).toBeGreaterThan(1);
    expect(altura(LECTURA.sesgo)).toBeCloseTo(0.24);
  });
  it.each([
    [0n, false],
    [1n, true],
    [2046n, true],
    [2047n, false],
  ])('con el campo a %d, la pesa baja al plato: %s', (campo, baja) => {
    expect(solido(todoLeido(campo << 52n), 'pesa').en[1] < 1).toBe(baja);
  });
  it('el hilo que va a la regla no pasa por encima del bit oculto ni de la fracción', () => {
    const m = todoLeido(REPOSO.bits);
    const cable = solido(m, 'hilo-de-la-ventana');
    if (!('hasta' in cable)) throw new Error('No es un hilo');
    const [desde, hasta] = [cable.en, cable.hasta];
    const puntos = Array.from({ length: 101 }, (_, cual) => cual / 100).map((parte) => ({
      x: desde[0] + parte * (hasta[0] - desde[0]),
      z: desde[2] + parte * (hasta[2] - desde[2]),
    }));
    for (const id of ['bit-oculto', 'coma', 'cifras-de-la-fraccion']) {
      const [caja] = cajaDe(solido(m, id), false);
      if (caja === undefined) throw new Error(`«${id}» no tiene medidas`);
      const cruza = puntos.some(
        ({ x, z }) =>
          x > caja.desde[0] - 0.5 && x < caja.hasta[0] + 0.5 && z > caja.desde[2] && z < caja.hasta[2],
      );
      expect(cruza, id).toBe(false);
    }
  });
  it('la bola cae en la parte de la ventana que dice la fracción', () => {
    const lugar = (bits: bigint): number => {
      const m = todoLeido(bits);
      const [abajo, arriba] = [solido(m, 'extremo-de-abajo').en[0], solido(m, 'extremo-de-arriba').en[0]];
      return (solido(m, 'bola').en[0] - abajo) / (arriba - abajo);
    };
    expect(lugar(0x3ff8000000000000n)).toBeCloseTo(0.5);
    expect(lugar(0x3fb999999999999an)).toBeCloseTo(0.6);
    expect(lugar(0n)).toBeCloseTo(0);
  });
  it('los extremos van en decimal solo si caben enteros', () => {
    expect(letras(todoLeido(0x3fb999999999999an), 'extremo-de-arriba')).toBe('2⁻³ / 0,125');
    expect(letras(todoLeido(1n), 'extremo-de-abajo')).toBe('0');
    expect(letras(todoLeido(0x7fe0000000000000n), 'extremo-de-abajo')).toBe('2¹⁰²³');
    expect(letras(todoLeido(0x7ff0000000000000n), 'extremo-de-abajo')).toBe('');
    expect(letras(todoLeido(0x7ff0000000000000n), 'placa-resultado')).toBe('reservado');
  });
});

describe('la recta', () => {
  const { guardar, montaje, numerosDe, SUBNORMALES, VENTANAS, REPOSO, PASOS } = deLaRecta;
  const paso = (recorrido: string, cual: number): Montaje => montaje(PASOS[recorrido]?.[cual] ?? REPOSO);

  it('tiene los dieciséis números de Goldberg y tres subnormales', () => {
    expect(VENTANAS.flatMap(numerosDe).map(({ valor }) => valor)).toEqual([
      0.5, 0.625, 0.75, 0.875, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5, 4, 5, 6, 7,
    ]);
    expect(SUBNORMALES.map(({ valor }) => valor)).toEqual([0.125, 0.25, 0.375]);
  });
  it.each([
    [3.2, 'gradual', 3],
    [6.5, 'gradual', 6],
    [5.5, 'gradual', 6],
    [7.4, 'gradual', 7],
    [7.5, 'gradual', Infinity],
    [10, 'gradual', Infinity],
    [0.125, 'gradual', 0.125],
    [0.125, 'a-cero', 0],
    [0.3, 'gradual', 0.25],
    [0.3, 'a-cero', 0],
    [0.49, 'a-cero', 0],
    [0.5, 'a-cero', 0.5],
    [0.0625, 'gradual', 0],
    [0, 'a-cero', 0],
  ] as const)('guarda %d (%s) como %d', (dato, modo, sale) => {
    expect(guardar(dato, modo)).toBe(sale);
  });
  // Con tres bits de exponente, el formato tiene dos ventanas más por abajo y por arriba. Entre 0,5 y 7 son el mismo.
  const parecido: Formato = { exponente: 3, fraccion: 2, subnormales: true };
  test.prop([fc.integer({ min: 512, max: 7 * 1024 })])(
    'entre 0,5 y 7 redondea como `src/domain/numeros`',
    (milesimas) => {
      const { orden } = redondear(parecido, racional(BigInt(milesimas), 1024n), 'al-par');
      const { n, d } = valorDeOrden(parecido, orden) ?? racional(-1n);
      expect(guardar(milesimas / 1024, 'gradual')).toBe(Number(n) / Number(d));
    },
  );
  test.prop([fc.nat(18), fc.nat(18)])('con subnormales, dos números distintos nunca restan 0', (a, b) => {
    const todos = [
      0,
      ...SUBNORMALES.map(({ valor }) => valor),
      ...VENTANAS.flatMap(numerosDe).map(({ valor }) => valor),
    ];
    const [x = 0, y = 0] = [todos[a], todos[b]];
    expect(guardar(Math.abs(x - y), 'gradual') === 0).toBe(x === y);
  });

  it('las bandejas miden lo que miden las ventanas', () => {
    const anchos = [0, 1, 2, 3].map((cual) => {
      const una = solido(montaje(REPOSO), `bandeja-${String(cual)}`);
      return 'mide' in una ? una.mide[0] : 0;
    });
    expect(anchos.map((ancho) => Math.round((ancho + 0.06) * 100) / 100)).toEqual([2, 4, 8, 16]);
    expect([0, 1, 2, 3].map((cual) => letras(montaje(REPOSO), `numero-del-calibre-${String(cual)}`))).toEqual(
      ['0,125', '0,25', '0,5', '1'],
    );
  });
  it('cada clavija está en su punto de la recta, en la fila de su fracción y detrás de su letrero', () => {
    const { solidos } = montaje(REPOSO);
    const filas = new Set<number>();
    const clavijas = solidos.filter(({ id }) => id.startsWith('clavija-'));
    expect(clavijas).toHaveLength(20);
    for (const { id, en } of clavijas) {
      const papel = solidos.find((uno) => uno.id === id.replace('clavija', 'papel'));
      if (papel === undefined || !('mide' in papel)) throw new Error(`«${id}» no tiene letrero`);
      const valor = Number((papel.impresos?.[0]?.texto ?? '').replace(',', '.'));
      expect(en[0], id).toBeCloseTo((valor - 4) * 4);
      expect(Math.abs(papel.en[0] - en[0]), id).toBeLessThan(papel.mide[0] / 2);
      expect(papel.en[2], id).toBeGreaterThan(en[2]);
      filas.add(en[2]);
    }
    expect(filas.size).toBe(4);
  });
  it('al doblar, la bola no cambia de fila', () => {
    const filas = [0, 1, 2, 3].map((cual) => solido(paso('doblar', cual), 'bola').en[2]);
    expect(new Set(filas).size).toBe(1);
  });
  it('las clavijas del hueco salen cuando hay subnormales', () => {
    const alto = (cual: number): number => {
      const una = solido(paso('llenar-el-hueco', cual), 'clavija-subnormal-1');
      return 'mide' in una ? una.mide[1] : 0;
    };
    expect(alto(2)).toBeLessThan(0.1);
    expect(alto(4)).toBeGreaterThan(0.5);
    expect(letras(paso('llenar-el-hueco', 2), 'rotulo-del-foso')).toBe('vacío');
    expect(letras(paso('llenar-el-hueco', 4), 'rotulo-del-foso')).toBe('0 a 0,5');
  });
  it('la misma resta da 0 o 0,125 según el modo', () => {
    expect(letras(paso('llenar-el-hueco', 3), 'resultado-de-la-resta')).toBe('= 0');
    expect(letras(paso('llenar-el-hueco', 6), 'resultado-de-la-resta')).toBe('= 0,125');
    expect(letras(montaje(REPOSO), 'resultado-de-la-resta')).toBe('= ?');
  });
  it('la bola va a la clavija del número guardado, o al infinito', () => {
    const x = (recorrido: string, cual: number): number => solido(paso(recorrido, cual), 'bola').en[0];
    const clavija = (id: string): number => solido(montaje(REPOSO), id).en[0];
    expect(x('guardar-tres-coma-dos', 1)).toBe(clavija('clavija-2-2'));
    expect(x('guardar-tres-coma-dos', 3)).toBe(clavija('clavija-3-2'));
    expect([0, 1, 2, 3].map((cual) => x('doblar', cual))).toEqual(
      [0, 1, 2, 3].map((ventana) => clavija(`clavija-${String(ventana)}-1`)),
    );
    expect(x('doblar', 4)).toBe(clavija('tope'));
    expect(letras(paso('guardar-tres-coma-dos', 1), 'tarjeta-del-dato')).toBe('3,2 → 3');
    expect(letras(paso('doblar', 4), 'tarjeta-del-dato')).toBe('10 → ∞');
    expect(letras(paso('guardar-tres-coma-dos', 0), 'tarjeta-del-dato')).toBe('3,2');
  });
});
