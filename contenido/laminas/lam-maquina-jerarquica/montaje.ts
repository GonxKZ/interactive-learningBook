/**
 * La máquina de estados como una casa. «Funcionando» es una sala con tres cuartos dentro, uno por luz, y «averiado» es otra
 * casa. La figura está en el cuarto de `actual`, y para irse a la calle tiene que pasar antes por la sala. El evento es una
 * ficha que va preguntando de dentro afuera.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, cartela, conCamara, flecha, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const LUCES = {
  verde: { x: -5, material: 'laca', rotulo: 'verde' },
  ambar: { x: 1, material: 'oro', rotulo: 'ámbar' },
  rojo: { x: 7, material: 'cobre', rotulo: 'rojo' },
} as const satisfies Readonly<Record<string, { x: number; material: Material; rotulo: string }>>;
type Luz = keyof typeof LUCES;
const CUARTOS = ['verde', 'ambar', 'rojo'] as const satisfies readonly Luz[];

/** Dónde puede estar la figura. */
const SITIOS = {
  verde: [LUCES.verde.x - 1, 0.55, 1.4],
  'puerta-de-verde': [LUCES.verde.x - 2.3, 0.3, -2.7],
  // Al lado de la flecha de la avería, que sale por la puerta de detrás.
  calle: [14.6, 0, -4.2],
  averiado: [17.6, 0.3, 0.8],
  entrada: [10.8, 0.3, 2.8],
  rojo: [LUCES.rojo.x - 1, 0.55, 1.4],
} as const satisfies Readonly<Record<string, V3>>;
/** Dónde puede estar la ficha del evento. */
const FICHA = {
  cola: [-14.4, 0.45, -3.2],
  procesar: [-14.4, 1.25, 0.2],
  verde: [LUCES.verde.x + 0.2, 1.6, -1.4],
  funcionando: [2.5, 2.2, -3.6],
  salida: [14.2, 0.5, -0.2],
  averiado: [18.4, 1.5, -1.6],
} as const satisfies Readonly<Record<string, V3>>;

export interface Estado {
  readonly figura: keyof typeof SITIOS;
  /** La luz que está puesta. */
  readonly luz: Luz | 'averiado' | null;
  /** Si el reloj que marca los ratos está en marcha. */
  readonly reloj: boolean;
  readonly ficha: { readonly en: keyof typeof FICHA; readonly dice: readonly string[] } | null;
  readonly enciende: string | null;
}
export const REPOSO: Estado = {
  figura: 'verde',
  luz: 'verde',
  reloj: true,
  ficha: { en: 'cola', dice: ['tiempo'] },
  enciende: null,
};

const EN_VERDE: Estado = { ...REPOSO, ficha: null };
const AVERIADO: Estado = { figura: 'averiado', luz: 'averiado', reloj: false, ficha: null, enciende: null };
const llega = (en: keyof typeof FICHA, ...dice: readonly string[]): Pick<Estado, 'ficha'> => ({
  ficha: { en, dice },
});

export const estadoDelPaso = pasosDe<Estado>({
  'una-averia-en-verde': [
    { ...EN_VERDE, enciende: 'actual' },
    { ...EN_VERDE, ...llega('cola', 'avería'), enciende: 'cola' },
    { ...EN_VERDE, ...llega('procesar', 'avería'), enciende: 'procesar' },
    { ...EN_VERDE, ...llega('verde', 'avería', 'NULL'), enciende: 'verde' },
    { ...EN_VERDE, ...llega('funcionando', 'avería', 'averiado'), enciende: 'funcionando' },
    { ...EN_VERDE, ...llega('salida', 'avería'), enciende: 'con-averia' },
    { ...EN_VERDE, enciende: 'ir' },
    { ...EN_VERDE, figura: 'puerta-de-verde', luz: null, enciende: 'apaga-la-verde' },
    { ...EN_VERDE, figura: 'calle', luz: null, reloj: false, enciende: 'para-el-reloj' },
    { ...AVERIADO, enciende: 'averiado' },
  ],
  'la-reparacion': [
    { ...AVERIADO, ...llega('averiado', 'reparado', 'funcionando'), enciende: 'averiado' },
    { ...AVERIADO, luz: null, enciende: 'con-reparado' },
    { ...AVERIADO, figura: 'entrada', luz: null, reloj: true, enciende: 'arranca-el-reloj' },
    { ...AVERIADO, figura: 'entrada', luz: null, reloj: true, enciende: 'empieza-por-rojo' },
    { ...AVERIADO, figura: 'rojo', luz: 'rojo', reloj: true, enciende: 'rojo' },
  ],
}) satisfies EstadoDelPaso<Estado>;

const luzDe = ({ enciende }: Estado, pieza: string, cuanta = 0.65): number =>
  enciende === pieza ? cuanta : 0;

/** Los lados de la sala, con dos puertas a la derecha: por detrás se sale y por delante se entra. */
const SALA = { x: 1.6, ancho: 20.6, fondo: 9.4 } as const;
const BORDE = SALA.x + SALA.ancho / 2;
const [PARED, ALTO] = [0.22, 0.75];
const [SALIDA, ENTRADA] = [-2.8, 2.8];
const AVERIA = { x: 18.4, ancho: 6, fondo: 6 } as const;
/** Las dos filas de letreros. */
const [DETRAS, DELANTE] = [-5.9, 6.3];

/** Una lámpara. Apagada está oscura y hundida, y encendida, clara y fuera. */
const lampara = (
  id: string,
  pieza: string,
  [x, y, z]: V3,
  material: Material,
  puesta: boolean,
  luz: number,
): readonly Solido[] => [
  {
    id: `${id}/pie`,
    pieza,
    forma: 'cilindro',
    en: [x, y, z],
    mide: [1.9, 0.35, 1.9],
    material: 'resina',
  },
  {
    id: `${id}/bombilla`,
    pieza,
    forma: 'esfera',
    en: [x, y + (puesta ? 0.3 : -0.5), z],
    mide: [1.5, 1.5, 1.5],
    material,
    tono: puesta ? 0.55 : -0.6,
    luz,
  },
];

function sala(estado: Estado): readonly Solido[] {
  const { reloj, luz } = estado;
  const pared = (id: string, [x, z]: readonly [number, number], ancho: number, fondo: number): Solido =>
    caja(`sala/${id}`, 'funcionando', [x, 0.3, z], [ancho, ALTO, fondo], 'carton', {
      luz: luzDe(estado, 'funcionando', 0.5),
    });
  const mitad = SALA.fondo / 2;
  return [
    caja('sala/suelo', 'funcionando', [SALA.x, 0, 0], [SALA.ancho, 0.3, SALA.fondo], 'papel', {
      tono: -0.1,
      luz: luzDe(estado, 'funcionando', 0.12),
    }),
    pared('atras', [SALA.x, -mitad], SALA.ancho, PARED),
    pared('delante', [SALA.x, mitad], SALA.ancho, PARED),
    pared('izquierda', [SALA.x - SALA.ancho / 2, 0], PARED, SALA.fondo),
    pared('derecha/1', [BORDE, -mitad + 0.4], PARED, 0.8),
    pared('derecha/2', [BORDE, 0], PARED, 3.2),
    pared('derecha/3', [BORDE, mitad - 0.4], PARED, 0.8),
    // Tres cuartos, abiertos por detrás.
    ...CUARTOS.flatMap((cual): readonly Solido[] => {
      const { x, material, rotulo } = LUCES[cual];
      const suya = luzDe(estado, cual, 0.5);
      return [
        caja(`${cual}/suelo`, cual, [x, 0.3, 1.4], [5.3, 0.25, 5], material, {
          tono: 0.35,
          luz: luzDe(estado, cual, 0.15),
        }),
        ...[-1, 1].map((lado) =>
          caja(`${cual}/lado/${String(lado)}`, cual, [x + lado * 2.6, 0.55, 1.4], [0.18, 0.65, 5], 'carton', {
            luz: suya,
          }),
        ),
        caja(`${cual}/frente`, cual, [x, 0.55, 3.85], [5.3, 0.65, 0.18], 'carton', { luz: suya }),
        ...lampara(cual, cual, [x + 1.1, 0.55, 1.9], material, luz === cual, suya),
        ...cartela(
          `${cual}/nombre`,
          cual,
          [x, 0, DELANTE],
          { renglones: [rotulo], cuerpo: 1.1, ancho: 5.6 },
          { luz: suya },
        ),
      ];
    }),
    // El reloj de los ratos. Parado, la aguja se queda en las doce.
    {
      id: 'reloj',
      pieza: 'funcionando',
      forma: 'cilindro',
      en: [7.2, 0.3, -3.1],
      mide: [2.2, 0.35, 2.2],
      material: 'ceramica',
      tono: reloj ? 0.2 : -0.5,
    },
    caja('reloj/aguja', 'funcionando', [7.2, 0.65, -3.1], [0.16, 0.12, 1.7], reloj ? 'oro' : 'resina', {
      giro: [0, reloj ? 50 : 0, 0],
    }),
    ...cartela(
      'sala/nombre',
      'funcionando',
      [-4, 0, DETRAS],
      { renglones: ['funcionando'], cuerpo: 1.1, ancho: 9.6, alza: 0.5 },
      { luz: luzDe(estado, 'funcionando') },
    ),
    tarjeta(
      'puerta-de-verde',
      'apaga-la-verde',
      [LUCES.verde.x + 0.5, 0.3, -2.7],
      { renglones: ['apaga'], cuerpo: 0.95, ancho: 4, fondo: 1.8, grosor: 0.12 },
      {
        luz: luzDe(estado, 'apaga-la-verde'),
      },
    ),
    ...cartela(
      'al-salir',
      'para-el-reloj',
      [9.5, 0, DETRAS],
      { renglones: ['al salir: para'], cuerpo: 1, ancho: 9.8, alza: 0.5 },
      { luz: luzDe(estado, 'para-el-reloj') },
    ),
    ...cartela(
      'al-entrar',
      'arranca-el-reloj',
      [16.4, 0, DELANTE],
      { renglones: ['al entrar: arranca'], cuerpo: 1, ancho: 12 },
      { luz: luzDe(estado, 'arranca-el-reloj') },
    ),
  ];
}

function fuera(estado: Estado): readonly Solido[] {
  const suya = luzDe(estado, 'averiado', 0.5);
  const { x, ancho, fondo } = AVERIA;
  return [
    caja('averiado/suelo', 'averiado', [x, 0, 0], [ancho, 0.3, fondo], 'oro', {
      tono: 0.35,
      luz: luzDe(estado, 'averiado', 0.15),
    }),
    ...[-1, 1].map((lado) =>
      caja(
        `averiado/pared/${String(lado)}`,
        'averiado',
        [x, 0.3, (lado * fondo) / 2],
        [ancho, ALTO, PARED],
        'carton',
        { luz: suya },
      ),
    ),
    caja('averiado/fondo', 'averiado', [x + ancho / 2, 0.3, 0], [PARED, ALTO, fondo], 'carton', {
      luz: suya,
    }),
    ...lampara('averiado', 'averiado', [x + 1.3, 0.3, 1.2], 'oro', estado.luz === 'averiado', suya),
    ...cartela(
      'averiado/nombre',
      'averiado',
      [18.6, 0, DETRAS],
      { renglones: ['averiado'], cuerpo: 1.1, ancho: 7, alza: 0.5 },
      { luz: suya },
    ),
  ];
}

/** Las cinco flechas: tres para la vuelta, una para la avería y otra para repararla. */
function flechas(estado: Estado): readonly Solido[] {
  const de = (luz: Luz, corre: number): V3 => [LUCES[luz].x + corre, 1.3, 0.1];
  const mas = (pieza: string) => ({ luz: luzDe(estado, pieza, 1) });
  const tiempo = mas('con-tiempo');
  return [
    ...flecha(
      'tiempo/verde',
      'con-tiempo',
      de('verde', 2),
      de('ambar', -1.8),
      { arco: 0.8, radio: 0.11, material: 'estaño' },
      tiempo,
    ),
    ...flecha(
      'tiempo/ambar',
      'con-tiempo',
      de('ambar', 2),
      de('rojo', -1.8),
      { arco: 0.8, radio: 0.11, material: 'estaño' },
      tiempo,
    ),
    ...flecha(
      'tiempo/rojo',
      'con-tiempo',
      de('rojo', 0.4),
      de('verde', 0.9),
      { arco: 2.6, radio: 0.11, material: 'estaño' },
      tiempo,
    ),
    ...flecha(
      'averia',
      'con-averia',
      [BORDE + 0.3, 0.7, SALIDA],
      [AVERIA.x - 3.2, 0.7, SALIDA + 0.6],
      { arco: 0.6, radio: 0.16, material: 'oro' },
      mas('con-averia'),
    ),
    ...flecha(
      'reparado',
      'con-reparado',
      [AVERIA.x - 3.2, 0.7, ENTRADA - 0.6],
      [BORDE + 0.3, 0.7, ENTRADA],
      { arco: 0.6, radio: 0.16, material: 'laca' },
      mas('con-reparado'),
    ),
    ...flecha(
      'empieza',
      'empieza-por-rojo',
      [BORDE - 0.7, 0.6, ENTRADA],
      [LUCES.rojo.x + 2.9, 1.3, 2.4],
      { arco: 0.5, radio: 0.13, material: 'cobre' },
      mas('empieza-por-rojo'),
    ),
  ];
}

/** Lo que mueve la máquina: la cola, la función que pregunta y la que cambia de estado. */
function programa(estado: Estado): readonly Solido[] {
  const { ficha, figura } = estado;
  const X = FICHA.cola[0];
  const [px, py, pz] = SITIOS[figura];
  const deActual = { luz: luzDe(estado, 'actual', 0.9) };
  return [
    caja('cola/bandeja', 'cola', [X, 0, -3.2], [7.4, 0.3, 2.6], 'resina', {
      luz: luzDe(estado, 'cola', 0.12),
    }),
    caja('cola/atras', 'cola', [X, 0.3, -4.4], [7.4, 0.5, 0.2], 'aluminio', {
      luz: luzDe(estado, 'cola', 0.5),
    }),
    ...cartela(
      'cola/nombre',
      'cola',
      [X, 0, DETRAS],
      { renglones: ['cola'], cuerpo: 1.1, ancho: 7.4, alza: 0.5 },
      { luz: luzDe(estado, 'cola') },
    ),
    caja('procesar', 'procesar', [X, 0, 0.2], [7.4, 1.1, 2.4], 'aluminio', {
      luz: luzDe(estado, 'procesar', 0.4),
    }),
    ...cartela(
      'procesar/nombre',
      'procesar',
      [X, 0, 2.6],
      { renglones: ['procesar'], cuerpo: 1.1, ancho: 7.4 },
      { luz: luzDe(estado, 'procesar') },
    ),
    ...cartela(
      'ir',
      'ir',
      [X, 0, DELANTE],
      { renglones: ['ir_a'], cuerpo: 1.1, ancho: 7.4 },
      { luz: luzDe(estado, 'ir') },
    ),
    ...(ficha === null
      ? []
      : [
          tarjeta(
            'ficha',
            'cola',
            FICHA[ficha.en],
            { renglones: ficha.dice, cuerpo: 0.95, ancho: 5.2, grosor: 0.2 },
            {
              giro: [28, 0, 0],
              luz: estado.enciende === null ? 0.3 : 1,
            },
          ),
        ]),
    // La figura: está donde apunta `actual`.
    {
      id: 'figura',
      pieza: 'actual',
      forma: 'cilindro',
      en: [px, py, pz],
      mide: [0.95, 1.3, 0.95],
      material: 'estaño',
      ...deActual,
    },
    {
      id: 'figura/cabeza',
      pieza: 'actual',
      forma: 'esfera',
      en: [px, py + 1.2, pz],
      mide: [0.95, 0.95, 0.95],
      material: 'papel',
      ...deActual,
    },
  ];
}

export const montaje = (estado: Estado): Montaje =>
  conCamara([...sala(estado), ...fuera(estado), ...flechas(estado), ...programa(estado)], {
    grados: -6,
    altura: 44,
  });
