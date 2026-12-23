/**
 * Un multiplexor y un decodificador de cartulina, uno al lado del otro.
 *
 * Los hilos llevan luz cuando valen 1. Un cambio no llega a todas partes a la vez: `frente` dice hasta qué puerta ha
 * llegado, y de ahí en adelante se ve todavía lo de antes.
 */
import { cable, patas, puerta } from '#dominio/circuitos/en-relieve.ts';
import type { DeQuien, Punto } from '#dominio/circuitos/en-relieve.ts';
import { caja, inversor, patasDeInversor, puertaY } from '#dominio/circuitos/siluetas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Bit = 0 | 1;
const bit = (condicion: boolean): Bit => (condicion ? 1 : 0);
const nand = (una: Bit, otra: Bit): Bit => bit(una === 0 || otra === 0);
const no = (uno: Bit): Bit => nand(uno, uno);

export interface EntradasDelMultiplexor {
  readonly a: Bit;
  readonly b: Bit;
  readonly elige: Bit;
}

/** Lo que da cada puerta del multiplexor. */
export function multiplexor({ a, b, elige }: EntradasDelMultiplexor) {
  const inversorDa = no(elige);
  const pasoA = nand(a, inversorDa);
  const pasoB = nand(b, elige);
  return { elige, inversor: inversorDa, pasoA, pasoB, junta: nand(pasoA, pasoB) };
}

/** Lo que da cada parte del decodificador. La salida que lleva el número es la única que vale 1. */
export function decodificador(numero: number) {
  const [a1, a0] = [bit(numero >= 2), bit(numero % 2 === 1)];
  const [noA1, noA0] = [no(a1), no(a0)];
  const y = (una: Bit, otra: Bit): Bit => no(nand(una, otra));
  return { a1, a0, noA1, noA0, salidas: [y(noA1, noA0), y(noA1, a0), y(a1, noA0), y(a1, a0)] as const };
}

const EN_EL_MULTIPLEXOR = ['elige', 'inversor', 'pasoA', 'pasoB', 'junta'] as const;
/** La salida que se enciende va antes que la que se apaga, que tiene que esperar a su inversor. */
const EN_EL_DECODIFICADOR = ['numero', 'negados', 'la-que-se-enciende', 'salidas'] as const;

interface Cambio<Entradas, Frente> {
  readonly antes: Entradas;
  readonly ahora: Entradas;
  readonly frente: Frente;
}

export interface Estado {
  readonly multiplexor: Cambio<EntradasDelMultiplexor, (typeof EN_EL_MULTIPLEXOR)[number]>;
  readonly decodificador: Cambio<number, (typeof EN_EL_DECODIFICADOR)[number]>;
}

const PASA_A: EntradasDelMultiplexor = { a: 0, b: 1, elige: 0 };
const PASA_B: EntradasDelMultiplexor = { ...PASA_A, elige: 1 };
/** Mientras se elige `b`, da igual que `a` cambie. */
const CON_LA_A_A_UNO: EntradasDelMultiplexor = { ...PASA_B, a: 1 };

export const REPOSO: Estado = {
  multiplexor: { antes: PASA_A, ahora: PASA_A, frente: 'junta' },
  decodificador: { antes: 0, ahora: 0, frente: 'salidas' },
};

/** Un estado por cada paso escrito en la lámina. */
export const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'pasa-b': EN_EL_MULTIPLEXOR.map((frente) => ({
    ...REPOSO,
    multiplexor: { antes: PASA_A, ahora: frente === 'pasoA' ? CON_LA_A_A_UNO : PASA_B, frente },
  })),
  'enciende-el-dos': EN_EL_DECODIFICADOR.map((frente) => ({
    ...REPOSO,
    decodificador: { antes: 0, ahora: 2, frente },
  })),
};

/** Cómo está en cada paso de los recorridos de la lámina, contados desde 0. Uno que no conoce es un error. */
export function estadoDelPaso(recorrido: string, paso: number): Estado {
  const estado = PASOS[recorrido]?.[paso];
  if (estado === undefined)
    throw new RangeError(`El montaje no conoce el paso ${String(paso + 1)} de «${recorrido}»`);
  return estado;
}

/** Lo que se ve en el multiplexor, según hasta dónde haya llegado el cambio. */
export function seVeEnElMultiplexor({ antes, ahora, frente }: Estado['multiplexor']) {
  const [viejo, nuevo] = [multiplexor(antes), multiplexor(ahora)];
  const llega = (cual: (typeof EN_EL_MULTIPLEXOR)[number]): Bit =>
    EN_EL_MULTIPLEXOR.indexOf(frente) >= EN_EL_MULTIPLEXOR.indexOf(cual) ? nuevo[cual] : viejo[cual];
  return {
    elige: llega('elige'),
    inversor: llega('inversor'),
    pasoA: llega('pasoA'),
    pasoB: llega('pasoB'),
    junta: llega('junta'),
  };
}

const SUELO = 0.5;
const CABLE = 1.3;
const PUENTE = 2.7;
const a = (altura: number, [x, z]: Punto): V3 => [x, altura, z];
const alRas = (...puntos: readonly Punto[]): readonly V3[] => puntos.map((punto) => a(CABLE, punto));

const PUERTAS: Pick<DeQuien, 'aparte' | 'turno'> = { aparte: [0, 5, 0], turno: 0.6 };
const HILOS: Pick<DeQuien, 'aparte' | 'turno'> = { aparte: [0, 10, 0], turno: 0 };
const TECLAS: Pick<DeQuien, 'aparte' | 'turno'> = { aparte: [0, 3, 0], turno: 1 };

const base = (id: string, x: number, ancho: number): Solido => ({
  id: `${id}-base`,
  pieza: id,
  forma: 'caja',
  en: [x, 0, 0],
  mide: [ancho, SUELO, 21],
  material: 'papel',
  tono: -0.2,
  impresos: [{ texto: id, en: [-9, 9.3], cuerpo: 1.3 }],
});

const PASO_A: Punto = [-16, -5];
const PASO_B: Punto = [-16, 5];
const JUNTA: Punto = [-7.5, 0];
const INVERSOR: Punto = [-23, -3.9];

function elMultiplexor({ multiplexor: cambio }: Estado): readonly Solido[] {
  const ve = seVeEnElMultiplexor(cambio);
  const { a: datoA, b: datoB } = cambio.ahora;
  const [deA, deB, junta, no1] = [patas(PASO_A), patas(PASO_B), patas(JUNTA), patasDeInversor(INVERSOR)];
  const pieza = (cual: string) => `multiplexor/${cual}`;
  const entrada = (id: string, z: number, vale: Bit, de: string): Solido =>
    caja(
      `tecla-${id}`,
      { rotulo: id, vale },
      { en: [-30.5, z], mide: [3, 3.4] },
      { pieza: pieza(de), ...TECLAS },
    );
  const deElige: DeQuien = { pieza: pieza('elige'), ...HILOS };
  const baja = junta.arriba[0] - 1.2;
  return [
    base('multiplexor', -17, 32),
    entrada('a', deA.arriba[1], datoA, 'paso-a'),
    entrada('b', deB.abajo[1], datoB, 'paso-b'),
    entrada('elige', 0, ve.elige, 'elige'),
    ...inversor('mux-inversor', INVERSOR, CABLE, ve.inversor, { pieza: pieza('inversor'), ...PUERTAS }),
    ...puerta('mux-paso-a', PASO_A, CABLE, ve.pasoA, { pieza: pieza('paso-a'), ...PUERTAS }),
    ...puerta('mux-paso-b', PASO_B, CABLE, ve.pasoB, { pieza: pieza('paso-b'), ...PUERTAS }),
    ...puerta('mux-junta', JUNTA, CABLE, ve.junta, { pieza: pieza('junta'), ...PUERTAS }),
    ...cable('a-llega', alRas([-29, deA.arriba[1]], deA.arriba), datoA, { pieza: pieza('paso-a'), ...HILOS }),
    ...cable('b-llega', alRas([-29, deB.abajo[1]], deB.abajo), datoB, { pieza: pieza('paso-b'), ...HILOS }),
    ...cable('elige-al-inversor', alRas([-29, 0], [-26.5, 0], [-26.5, -3.9], no1.entra), ve.elige, deElige),
    ...cable('elige-a-paso-b', alRas([-26.5, 0], [-26.5, deB.arriba[1]], deB.arriba), ve.elige, deElige),
    ...cable('inversor-a-paso-a', alRas(no1.sale, deA.abajo), ve.inversor, {
      pieza: pieza('inversor'),
      ...HILOS,
    }),
    ...cable(
      'paso-a-junta',
      alRas(deA.sale, [baja, deA.sale[1]], [baja, junta.arriba[1]], junta.arriba),
      ve.pasoA,
      {
        pieza: pieza('paso-a'),
        ...HILOS,
      },
    ),
    ...cable(
      'paso-b-junta',
      alRas(deB.sale, [baja, deB.sale[1]], [baja, junta.abajo[1]], junta.abajo),
      ve.pasoB,
      {
        pieza: pieza('paso-b'),
        ...HILOS,
      },
    ),
    caja(
      'mux-sale',
      { rotulo: 'sale', vale: ve.junta },
      { en: [-2.7, 0], mide: [3, 3.4] },
      {
        pieza: pieza('junta'),
        ...TECLAS,
      },
    ),
  ];
}

/** Los cuatro hilos que cruzan el decodificador de atrás adelante, y de quién es cada uno. */
const BUSES = { a1: 13.5, noA1: 15, a0: 16.5, noA0: 18 } as const;
type Bus = keyof typeof BUSES;
const LARGO_DEL_BUS = 9;

function elDecodificador({ decodificador: { antes, ahora, frente } }: Estado): readonly Solido[] {
  const orden = EN_EL_DECODIFICADOR.indexOf(frente);
  const tras = (cual: (typeof EN_EL_DECODIFICADOR)[number]) =>
    decodificador(orden >= EN_EL_DECODIFICADOR.indexOf(cual) ? ahora : antes);
  const [numero, negados, encendida, final] = [
    tras('numero'),
    tras('negados'),
    tras('la-que-se-enciende'),
    tras('salidas'),
  ];
  const vale: Readonly<Record<Bus, Bit>> = {
    a1: numero.a1,
    a0: numero.a0,
    noA1: negados.noA1,
    noA0: negados.noA0,
  };
  const deBus = (bus: Bus): DeQuien => ({
    pieza: bus === 'a1' || bus === 'a0' ? 'decodificador/numero' : 'decodificador/negados',
    ...HILOS,
  });
  const cifra = (
    bus: 'a1' | 'a0',
    negado: 'noA1' | 'noA0',
    z: number,
    zNegado: number,
  ): readonly Solido[] => {
    const no1 = patasDeInversor([9.5, zNegado]);
    return [
      caja(
        `tecla-${bus}`,
        { rotulo: bus, vale: vale[bus] },
        { en: [3.5, z], mide: [3, 3.4] },
        {
          pieza: 'decodificador/numero',
          ...TECLAS,
        },
      ),
      ...cable(
        `${bus}-al-bus`,
        [a(CABLE, [5, z]), a(PUENTE, [6.5, z]), a(PUENTE, [BUSES[bus], z]), a(CABLE, [BUSES[bus], z])],
        vale[bus],
        deBus(bus),
      ),
      ...cable(
        `${bus}-al-inversor`,
        [a(PUENTE, [6.5, z]), a(CABLE, [6.5, zNegado]), a(CABLE, no1.entra)],
        vale[bus],
        deBus(bus),
      ),
      ...inversor(`deco-niega-${bus}`, [9.5, zNegado], CABLE, vale[negado], {
        pieza: 'decodificador/negados',
        ...PUERTAS,
      }),
      ...cable(
        `${negado}-al-bus`,
        [
          a(CABLE, no1.sale),
          a(PUENTE, [12.4, zNegado]),
          a(PUENTE, [BUSES[negado], zNegado]),
          a(CABLE, [BUSES[negado], zNegado]),
        ],
        vale[negado],
        deBus(negado),
      ),
    ];
  };
  const buses = (['a1', 'noA1', 'a0', 'noA0'] as const).flatMap((bus) =>
    cable(
      `bus-${bus}`,
      alRas([BUSES[bus], -LARGO_DEL_BUS], [BUSES[bus], LARGO_DEL_BUS]),
      vale[bus],
      deBus(bus),
    ),
  );
  return [
    base('decodificador', 17, 32),
    ...cifra('a1', 'noA1', -3.2, -6.8),
    ...cifra('a0', 'noA0', 3.2, 6.8),
    ...buses,
    ...final.salidas.flatMap((alFinal, n): readonly Solido[] => {
      const da = n === ahora ? (encendida.salidas[n] ?? alFinal) : alFinal;
      const donde: Punto = [24, -7.5 + 5 * n];
      const pines = patas(donde);
      const quien = { pieza: `decodificador/sale-${n}` };
      const baja = (id: string, bus: Bus, hasta: Punto): readonly Solido[] =>
        cable(
          `sale-${n}-${id}`,
          [
            a(CABLE, [BUSES[bus], hasta[1]]),
            a(PUENTE, [BUSES[bus], hasta[1]]),
            a(PUENTE, [20.4, hasta[1]]),
            a(CABLE, hasta),
          ],
          vale[bus],
          { ...quien, ...HILOS },
        );
      return [
        puertaY(`deco-y-${n}`, donde, CABLE, { ...quien, ...PUERTAS }),
        ...baja('de-a1', n >= 2 ? 'a1' : 'noA1', pines.arriba),
        ...baja('de-a0', n % 2 === 1 ? 'a0' : 'noA0', pines.abajo),
        ...cable(`sale-${n}-da`, alRas([26.2, donde[1]], [29, donde[1]]), da, { ...quien, ...HILOS }),
        caja(
          `luz-${n}`,
          { rotulo: String(n), vale: da },
          { en: [30.5, donde[1]], mide: [3, 3.2] },
          { ...quien, ...TECLAS },
        ),
      ];
    }),
  ];
}

export function montaje(estado: Estado): Montaje {
  return {
    metros: 0.004,
    pose: { mira: [0, 1, 0], distancia: 120, grados: -18, altura: 50 },
    solidos: [...elMultiplexor(estado), ...elDecodificador(estado)],
  };
}
