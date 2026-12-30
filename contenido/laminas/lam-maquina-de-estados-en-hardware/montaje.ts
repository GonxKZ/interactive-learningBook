/**
 * El contador del aparcamiento, con las cámaras y la barrera que tiene a los lados.
 *
 * Lo que mandan las cámaras no llega a todas partes a la vez. `frente` dice hasta dónde ha llegado el cambio en este
 * ciclo, y lo que queda más allá enseña todavía lo de antes. El registro no entra en esa cuenta: solo cambia cuando
 * sube el reloj.
 */
import { cable } from '#dominio/circuitos/en-relieve.ts';
import type { DeQuien, Punto } from '#dominio/circuitos/en-relieve.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Entradas {
  /** Lo que guarda el registro, de 0 a 3. */
  readonly coches: number;
  readonly sube: 0 | 1;
  readonly baja: 0 | 1;
}

/**
 * Por dónde va el cambio, en orden. A `mas` y a `menos` llega a la vez, pero se cuentan uno detrás de otro.
 */
const FRENTES = ['camaras', 'salidas', 'mas', 'menos', 'cifras'] as const;
export type Frente = (typeof FRENTES)[number];

export interface Estado {
  readonly antes: Entradas;
  readonly ahora: Entradas;
  readonly frente: Frente;
  /** Si acaba de subir el reloj. */
  readonly flanco: boolean;
}

export interface Logica {
  readonly mas: 0 | 1;
  readonly menos: 0 | 1;
  readonly siguiente: number;
  readonly completo: 0 | 1;
  readonly abierta: 0 | 1;
}

const bit = (condicion: boolean): 0 | 1 => (condicion ? 1 : 0);

/** Los dos circuitos sin memoria: el que calcula el estado siguiente y el que decide las salidas. */
export function logica({ coches, sube, baja }: Entradas): Logica {
  const mas = bit(sube === 1 && baja === 0 && coches < 3);
  const menos = bit(baja === 1 && sube === 0 && coches > 0);
  return {
    mas,
    menos,
    siguiente: coches + mas - menos,
    completo: bit(coches === 3),
    abierta: bit(sube === 1 && coches < 3),
  };
}

const quieto = (coches: number): Entradas => ({ coches, sube: 0, baja: 0 });
const en = (antes: Entradas, ahora: Entradas, frente: Frente, flanco = false): Estado => ({
  antes,
  ahora,
  frente,
  flanco,
});

export const REPOSO: Estado = en(quieto(2), quieto(2), 'cifras');

const ENTRA = { coches: 2, sube: 1, baja: 0 } as const;
const A_LA_VEZ = { coches: 2, sube: 1, baja: 1 } as const;
/** Lo que habrá en el registro después del flanco, con las cámaras ya apagadas. */
const alSubirElReloj = (entradas: Entradas): Entradas => quieto(logica(entradas).siguiente);

/** Un estado por cada paso escrito en la lámina. */
export const PASOS = {
  'entra-un-coche': [
    REPOSO,
    en(quieto(2), ENTRA, 'camaras'),
    en(quieto(2), ENTRA, 'salidas'),
    en(quieto(2), ENTRA, 'menos'),
    en(quieto(2), ENTRA, 'cifras'),
    en(ENTRA, ENTRA, 'cifras', true),
    en(ENTRA, alSubirElReloj(ENTRA), 'camaras', true),
    en(ENTRA, alSubirElReloj(ENTRA), 'cifras'),
  ],
  'dos-a-la-vez': [
    en(quieto(2), A_LA_VEZ, 'camaras'),
    en(quieto(2), A_LA_VEZ, 'mas'),
    en(quieto(2), A_LA_VEZ, 'menos'),
    en(A_LA_VEZ, alSubirElReloj(A_LA_VEZ), 'camaras', true),
  ],
} satisfies Readonly<Record<string, readonly Estado[]>>;

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<Estado>(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;

/** Lo que se sabe en un sitio: lo de ahora, si el cambio ya ha llegado hasta él, o todavía lo de antes. */
const loQueLlega = ({ antes, ahora, frente }: Estado, hasta: Frente): Entradas =>
  FRENTES.indexOf(frente) >= FRENTES.indexOf(hasta) ? ahora : antes;

/** Lo que se ve en cada cable, según hasta dónde haya llegado el cambio. */
export function sePuedeLeer(estado: Estado): Logica {
  const enSuSitio = (hasta: Frente): Logica => logica(loQueLlega(estado, hasta));
  return {
    completo: enSuSitio('salidas').completo,
    abierta: enSuSitio('salidas').abierta,
    mas: enSuSitio('mas').mas,
    menos: enSuSitio('menos').menos,
    siguiente: enSuSitio('cifras').siguiente,
  };
}

const SUELO = 0.5;
const CABLE = 1.35;
const alto = ([x, z]: Punto): V3 => [x, CABLE, z];

const FIJOS: readonly Solido[] = [
  { id: 'cartulina', forma: 'caja', en: [0, -0.4, 0], mide: [52, 0.4, 28], material: 'papel' },
  {
    id: 'siguiente-base',
    pieza: 'siguiente',
    forma: 'caja',
    en: [-6, 0, 0],
    mide: [16, SUELO, 16],
    material: 'carton',
    impresos: [
      { texto: 'estado siguiente', en: [-2.8, 6.8], cuerpo: 1 },
      { texto: 'e₁', en: [1.5, -6.6], cuerpo: 0.9, letra: 'codigo' },
      { texto: 'e₀', en: [6.4, 6.8], cuerpo: 0.9, letra: 'codigo' },
    ],
    aparte: [0, 3, 0],
    turno: 0.6,
  },
  {
    id: 'registro-base',
    pieza: 'registro',
    forma: 'caja',
    en: [8.5, 0, 0],
    mide: [6.5, SUELO, 16],
    material: 'carton',
    tono: -0.25,
    impresos: [{ texto: 'estado', en: [0, 0], cuerpo: 1 }],
    aparte: [0, 3, 0],
    turno: 0.8,
  },
];

function camara(id: 'sube' | 'baja', z: number, estado: Estado): readonly Solido[] {
  const vale = estado.ahora[id];
  const quien: DeQuien = { pieza: id, aparte: [-0.8, 2.5, 0], turno: 1 };
  return [
    {
      ...quien,
      id: `${id}-poste`,
      forma: 'cilindro',
      en: [-23, 0, z],
      mide: [0.7, 4.6, 0.7],
      material: 'aluminio',
    },
    {
      ...quien,
      id: `${id}-camara`,
      forma: 'caja',
      en: [-23, 4.6, z],
      mide: [3.4, 2, 2],
      material: 'plastico',
      impresos: [{ texto: id, en: [0, 0], cuerpo: 1, tinta: 'claro', letra: 'codigo' }],
    },
    {
      ...quien,
      id: `${id}-objetivo`,
      forma: 'cilindro',
      en: [-24.7, 5.6, z],
      giro: [0, 0, 90],
      mide: [1.3, 0.8, 1.3],
      material: 'vidrio',
      luz: vale,
    },
    ...cable(
      `${id}-baja-del-poste`,
      [
        [-22.2, 4.6, z],
        [-20.5, CABLE, z],
      ],
      vale,
      quien,
    ),
    ...cable(`${id}-a-mas`, [alto([-20.5, z]), alto([-13, -4])], loQueLlega(estado, 'mas')[id], quien, {
      arco: id === 'sube' ? 0 : 1.6,
    }),
    ...cable(`${id}-a-menos`, [alto([-20.5, z]), alto([-13, 4])], loQueLlega(estado, 'menos')[id], quien, {
      arco: id === 'sube' ? 0.8 : 0,
    }),
  ];
}

/** Una casilla que se enciende con un 1. */
function casilla(
  pieza: string,
  rotulo: string,
  [x, z]: Punto,
  vale: number,
  quien: Pick<Solido, 'aparte' | 'turno'>,
): Solido {
  return {
    ...quien,
    id: pieza,
    pieza,
    forma: 'caja',
    en: [x, SUELO, z],
    mide: [3.6, 1.6, 3.2],
    material: 'papel',
    luz: vale,
    impresos: [
      { texto: rotulo, en: [0, -0.7], cuerpo: 1, letra: 'codigo' },
      { texto: String(vale), en: [0, 0.75], cuerpo: 1.2, tinta: 'acento', letra: 'codigo' },
    ],
  };
}

const cifra = (numero: number, lugar: 0 | 1): number => Math.floor(numero / 2 ** lugar) % 2;

/** Por dónde entra en la cartulina de la lógica cada cifra que vuelve, en los huecos que dejan las casillas. */
const VUELVE = [-1.4, -6] as const;

const ARRIBA = { aparte: [0, 7, 0], turno: 0.3 } as const;
const HILOS = { aparte: [0, 11, 0], turno: 0 } as const;
const DEL_RELOJ: DeQuien = { pieza: 'reloj', aparte: [0, 0, 5], turno: 1 };

/** Una cifra del estado: la que se calcula, el biestable que la guarda y los cables que las unen. */
function deUnaCifra(
  lugar: 0 | 1,
  { ahora, flanco }: Estado,
  { mas, menos, siguiente }: Logica,
): readonly Solido[] {
  const z = lugar === 0 ? 4 : -4;
  const vuelve = VUELVE[lugar];
  const [d, e] = [cifra(siguiente, lugar), cifra(ahora.coches, lugar)];
  const deD: DeQuien = { pieza: `d${lugar}`, ...HILOS };
  const deE: DeQuien = { pieza: `e${lugar}`, ...HILOS };
  return [
    casilla(`d${lugar}`, lugar === 0 ? 'd₀' : 'd₁', [-1.5, z], d, ARRIBA),
    casilla(`e${lugar}`, lugar === 0 ? 'e₀' : 'e₁', [8.5, z], e, ARRIBA),
    ...cable(
      `mas-a-d${lugar}`,
      [alto([-9.2, -4]), alto([-3.3, z])],
      mas,
      { pieza: 'mas', ...HILOS },
      {
        arco: lugar === 0 ? 1.4 : 0,
      },
    ),
    ...cable(
      `menos-a-d${lugar}`,
      [alto([-9.2, 4]), alto([-3.3, z])],
      menos,
      { pieza: 'menos', ...HILOS },
      {
        arco: lugar === 1 ? 0.5 : 0,
      },
    ),
    ...cable(`d${lugar}-a-e${lugar}`, [alto([0.3, z]), alto([6.7, z])], d, deD),
    // El estado vuelve a la lógica por detrás o por delante, según la cifra, y baja hasta su cartulina.
    ...cable(
      `e${lugar}-vuelve`,
      [
        alto([8.5, z * 1.4]),
        alto([8.5, z * 2.3]),
        alto([vuelve, z * 2.3]),
        alto([vuelve, z * 1.7]),
        [vuelve, SUELO, z * 1.7],
      ],
      e,
      deE,
    ),
    ...cable(`e${lugar}-a-completo`, [alto([10.3, z]), alto([16.3, -6])], e, deE),
    ...cable(
      `reloj-a-e${lugar}`,
      [
        [9.8, 0.9, 10.4],
        [11.1, 0.9, 9],
        [11.1, 0.9, z],
      ],
      flanco ? 1 : 0,
      DEL_RELOJ,
    ),
  ];
}

export function montaje(estado: Estado): Montaje {
  const { flanco } = estado;
  const vista = sePuedeLeer(estado);
  const deLaBarrera = { pieza: 'barrera', aparte: [0, 2.5, 1], turno: 1 } as const;
  return {
    metros: 0.004,
    pose: { mira: [-0.3, 2.8, -1.3], distancia: 97, grados: -22, altura: 46 },
    solidos: [
      ...FIJOS,
      ...camara('sube', -5, estado),
      ...camara('baja', 5, estado),
      // La barrera mira la cámara además del estado. Su cable da la vuelta por detrás de todo.
      ...cable(
        'sube-a-barrera',
        [alto([-20.5, -5]), alto([-20.5, -12]), alto([24.6, -12]), alto([24.6, 5]), alto([21, 5])],
        loQueLlega(estado, 'salidas').sube,
        { pieza: 'sube', aparte: [-0.8, 2.5, 0], turno: 1 },
      ),
      casilla('mas', 'mas', [-11, -4], vista.mas, ARRIBA),
      casilla('menos', 'menos', [-11, 4], vista.menos, ARRIBA),
      ...deUnaCifra(1, estado, vista),
      ...deUnaCifra(0, estado, vista),
      {
        ...DEL_RELOJ,
        id: 'reloj',
        forma: 'cilindro',
        en: [8.5, 0, 11.6],
        mide: [3.6, 1.2, 3.6],
        material: 'aluminio',
        luz: flanco ? 1 : 0,
        impresos: [{ texto: flanco ? '1' : '0', en: [0, 0], cuerpo: 2, letra: 'codigo' }],
      },
      {
        id: 'completo',
        pieza: 'completo',
        forma: 'caja',
        en: [20, 0, -6],
        mide: [7.4, 2.4, 3.4],
        material: 'plastico',
        tono: -0.3,
        luz: vista.completo,
        impresos: [
          { texto: 'COMPLETO', en: [0, 0], cuerpo: 1.15, tinta: vista.completo > 0.5 ? 'tinta' : 'claro' },
        ],
        aparte: [1, 2.5, -1],
        turno: 1,
      },
      ...cable('completo-a-barrera', [alto([20, -4.3]), alto([20, 3.6])], vista.completo, {
        pieza: 'completo',
        ...HILOS,
      }),
      {
        ...deLaBarrera,
        id: 'barrera-poste',
        forma: 'caja',
        en: [20, 0, 5],
        mide: [2, 4, 2],
        material: 'aluminio',
      },
      {
        // El brazo nace de pie, y con la barrera bajada está tumbado hacia el lector.
        ...deLaBarrera,
        id: 'barrera-brazo',
        forma: 'caja',
        en: [20, 3.4, 6.2],
        giro: [vista.abierta === 1 ? 12 : 90, 0, 0],
        mide: [0.7, 9, 0.7],
        material: 'papel',
        luz: vista.abierta * 0.5,
      },
    ],
  };
}
