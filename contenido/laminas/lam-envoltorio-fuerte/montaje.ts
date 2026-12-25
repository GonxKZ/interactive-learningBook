/**
 * Dos vías que salen del mismo código. Por la de atrás viaja el número, de un registro a otro, y con una instrucción basta.
 * Por la de delante viajan dos direcciones, y el número se queda en la memoria: hay que ir a leerlo y volver a escribirlo.
 *
 * La aguja que manda a una vía o a la otra es el destructor. Cuando su línea está en la `struct`, la llamada va por la
 * memoria, aunque entre las llaves no haya nada.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  readonly destructor: boolean;
  /** Dónde está el número en la vía de los registros. En reposo se ven el que entra y el que sale. */
  readonly numero: 'no' | 'entra' | 'suma' | 'sale' | 'los-dos';
  /** Hasta dónde ha llegado la vía de la memoria. */
  readonly memoria: 'no' | 'direcciones' | 'cuenta' | 'escrito';
  readonly luz: readonly string[];
}

export const REPOSO: Estado = { destructor: true, numero: 'los-dos', memoria: 'escrito', luz: [] };
const SIN_DESTRUCTOR: Estado = { destructor: false, numero: 'no', memoria: 'no', luz: [] };
const CON_DESTRUCTOR: Estado = { ...SIN_DESTRUCTOR, destructor: true };

export const estadoDelPaso = pasosDe<Estado>({
  'en-un-registro': [
    { ...SIN_DESTRUCTOR, luz: ['fuente/struct'] },
    { ...SIN_DESTRUCTOR, numero: 'entra', luz: ['registro/entra'] },
    { ...SIN_DESTRUCTOR, numero: 'suma', luz: ['registro/suma'] },
    { ...SIN_DESTRUCTOR, numero: 'sale', luz: ['registro/sale'] },
  ],
  'por-la-memoria': [
    { ...CON_DESTRUCTOR, luz: ['fuente/destructor'] },
    { ...CON_DESTRUCTOR, memoria: 'direcciones', luz: ['memoria/origen'] },
    { ...CON_DESTRUCTOR, memoria: 'cuenta', luz: ['memoria/instrucciones'] },
    { ...CON_DESTRUCTOR, memoria: 'escrito', luz: ['memoria/destino'] },
  ],
}) satisfies EstadoDelPaso<Estado>;

const enciende = ({ luz }: Estado, pieza: string): number => (luz.includes(pieza) ? 0.9 : 0);

/** Las tres paradas de cada vía: lo que entra, lo que se hace y lo que sale. */
const X = { entra: -1.8, cuenta: 7.2, sale: 16.2 } as const;
const VIA = { registro: -5.8, memoria: 1 } as const;
const EN_MEMORIA = 7.8;
const PARADA = { ancho: 6, fondo: 5, alto: 0.4 } as const;
/** Lo que mide la parada de en medio, donde van las instrucciones. */
const CUENTA = 10.6;
/** Desde el centro de su parada: el nombre detrás y lo que lleva delante. */
const DEL_NOMBRE = -1.45;
const DE_LA_CARGA = 1.2;

const DEL_REGISTRO: Mas = { aparte: [0.6, 0.6, -2.2], turno: 0.2 };
const DE_LA_MEMORIA: Mas = { aparte: [0.6, 0.2, 0.8], turno: 0.35 };
const DE_LAS_CELDAS: Mas = { aparte: [0.6, 0, 2.8], turno: 0.5 };
const DE_LA_FUENTE: Mas = { aparte: [-2.4, 0.3, 0], turno: 0.1 };

/** Los letreros de las paradas miran un poco hacia quien lee, como el de una estación. */
const INCLINADO = 24;
const letreroDe = (
  id: string,
  pieza: string,
  [x, z]: readonly [number, number],
  texto: string,
  { cuerpo, ancho }: { cuerpo: number; ancho: number },
  mas: Mas,
): Solido =>
  caja(id, pieza, [x, PARADA.alto + 0.42, z + DEL_NOMBRE], [ancho, 0.2, 1.9], 'papel', {
    giro: [INCLINADO, 0, 0],
    impresos: [letra(texto, cuerpo)],
    ...mas,
  });

/** Un registro: su bandeja, con el nombre detrás. */
const registro = (
  pieza: string,
  nombre: string,
  [x, z]: readonly [number, number],
  luz: number,
  mas: Mas,
): readonly Solido[] => [
  caja(`${pieza}/bandeja`, pieza, [x, 0, z], [PARADA.ancho, PARADA.alto, PARADA.fondo], 'carton', {
    tono: 0.1,
    luz: luz * 0.4,
    ...mas,
  }),
  letreroDe(
    `${pieza}/nombre`,
    pieza,
    [x, z],
    nombre,
    { cuerpo: 1.4, ancho: PARADA.ancho - 0.6 },
    { luz, ...mas },
  ),
];

/** Los carriles entre una parada y la siguiente. */
const via = (
  id: string,
  pieza: string,
  z: number,
  tramos: readonly (readonly [number, number])[],
  mas: Mas,
): readonly Solido[] =>
  tramos.flatMap(([de, a], i) =>
    [-0.7, 0.7].map((lado): Solido =>
      caja(
        `${id}/${String(i)}${lado < 0 ? 'a' : 'b'}`,
        pieza,
        [(de + a) / 2, 0, z + lado],
        [a - de, 0.25, 0.22],
        'estaño',
        mas,
      ),
    ),
  );

const numero = (id: string, pieza: string, texto: string, en: V3, luz: number, mas: Mas): Solido =>
  caja(id, pieza, en, [texto.length > 2 ? 5.4 : 3, 0.7, 2], 'oro', {
    luz,
    impresos: [letra(texto, 1.4)],
    ...mas,
  });

const AGUJA = { x: -6.2, z: (VIA.registro + VIA.memoria) / 2 } as const;

/** El código está en un atril. `cuanto` es lo que se ha bajado por su pendiente desde el primer renglón. */
const ATRIL = { x: -13.2, y: 4.1, z: -7.4, grados: 24, ancho: 12, renglon: 2 } as const;
const PENDIENTE = (ATRIL.grados * Math.PI) / 180;
const enElAtril = (cuanto: number, separado: number): V3 => [
  ATRIL.x,
  ATRIL.y - cuanto * Math.sin(PENDIENTE) + separado * Math.cos(PENDIENTE),
  ATRIL.z + cuanto * Math.cos(PENDIENTE) + separado * Math.sin(PENDIENTE),
];

/** El código, con la línea del destructor puesta o quitada, y la aguja que mueve. */
function fuente(estado: Estado): readonly Solido[] {
  const { destructor } = estado;
  const giro: V3 = [ATRIL.grados, 0, 0];
  const renglon = (
    id: string,
    pieza: string,
    texto: string,
    lugar: number,
    sitio: Partial<Pick<Solido, 'en' | 'giro' | 'tono'>> = {},
  ): Solido => ({
    ...caja(id, pieza, enElAtril(lugar * ATRIL.renglon, 0.3), [ATRIL.ancho - 0.5, 0.2, 1.75], 'papel', {
      giro,
      luz: enciende(estado, pieza),
      impresos: [letra(texto, 1)],
      ...DE_LA_FUENTE,
    }),
    ...sitio,
  });
  const haciaLaMemoria = destructor ? 1 : -1;
  const deLaAguja = enciende(estado, 'fuente/destructor');
  const largo = 5 * ATRIL.renglon + 1.4;
  return [
    caja('fuente', 'fuente', enElAtril((largo - 1.9) / 2, 0), [ATRIL.ancho, 0.3, largo], 'carton', {
      giro,
      tono: -0.2,
      ...DE_LA_FUENTE,
    }),
    caja('fuente/pie', 'fuente', [ATRIL.x, 0, ATRIL.z - 0.3], [ATRIL.ancho - 0.8, 4, 0.7], 'carton', {
      tono: -0.35,
      ...DE_LA_FUENTE,
    }),
    renglon('fuente/struct', 'fuente/struct', 'struct IdUsuario {', 0),
    renglon('fuente/struct/valor', 'fuente/struct', '  int valor;', 1),
    // Sin destructor, su línea está quitada, delante del atril.
    renglon(
      'fuente/destructor',
      'fuente/destructor',
      '  ~IdUsuario() {}',
      2,
      destructor ? {} : { en: [ATRIL.x, 0, ATRIL.z + 13.6], giro: [0, 0, 0], tono: -0.25 },
    ),
    renglon('fuente/struct/fin', 'fuente/struct', '};', 3),
    renglon('fuente/funcion', 'fuente', 'siguiente(id)', 4.4),
    // La aguja gira sobre su eje: mira a la vía por la que va a ir la llamada.
    {
      id: 'aguja/eje',
      pieza: 'fuente/destructor',
      forma: 'cilindro',
      en: [AGUJA.x, 0, AGUJA.z],
      mide: [1.5, 0.7, 1.5],
      material: 'cobre',
      luz: deLaAguja,
      ...DE_LA_FUENTE,
    },
    caja(
      'aguja',
      'fuente/destructor',
      [AGUJA.x + 0.75, 0.7, AGUJA.z + haciaLaMemoria * 1.35],
      [0.7, 0.35, 3.2],
      'cobre',
      { giro: [0, haciaLaMemoria * 29, 0], luz: deLaAguja, ...DE_LA_FUENTE },
    ),
  ];
}

function porUnRegistro(estado: Estado): readonly Solido[] {
  const z = VIA.registro;
  const { numero: donde } = estado;
  const carga = (id: string, pieza: string, texto: string, x: number): Solido =>
    numero(id, pieza, texto, [x, PARADA.alto, z + DE_LA_CARGA], enciende(estado, pieza), DEL_REGISTRO);
  return [
    ...via(
      'registro/via',
      'registro',
      z,
      [
        [AGUJA.x + 1.6, X.entra - PARADA.ancho / 2],
        [X.entra + PARADA.ancho / 2, X.cuenta - CUENTA / 2],
        [X.cuenta + CUENTA / 2, X.sale - PARADA.ancho / 2],
      ],
      DEL_REGISTRO,
    ),
    ...registro('registro/entra', 'edi', [X.entra, z], enciende(estado, 'registro/entra'), DEL_REGISTRO),
    caja(
      'registro/suma/bandeja',
      'registro/suma',
      [X.cuenta, 0, z],
      [CUENTA, PARADA.alto, PARADA.fondo],
      'carton',
      {
        tono: 0.1,
        luz: enciende(estado, 'registro/suma') * 0.4,
        ...DEL_REGISTRO,
      },
    ),
    letreroDe(
      'registro/suma',
      'registro/suma',
      [X.cuenta, z],
      'lea eax, [rdi+1]',
      { cuerpo: 1, ancho: CUENTA - 0.2 },
      { luz: enciende(estado, 'registro/suma'), ...DEL_REGISTRO },
    ),
    ...registro('registro/sale', 'eax', [X.sale, z], enciende(estado, 'registro/sale'), DEL_REGISTRO),
    ...(donde === 'entra' || donde === 'los-dos'
      ? [carga('registro/numero', 'registro/entra', '41', X.entra)]
      : []),
    ...(donde === 'suma' ? [carga('registro/numero', 'registro/suma', '41 + 1', X.cuenta)] : []),
    ...(donde === 'sale' ? [carga('registro/numero', 'registro/sale', '42', X.sale)] : []),
    ...(donde === 'los-dos' ? [carga('registro/resultado', 'registro/sale', '42', X.sale)] : []),
  ];
}

const INSTRUCCIONES = ['mov eax, [rsi]', 'add eax, 1', 'mov [rdi], eax', 'mov rax, rdi'] as const;

function porLaMemoria(estado: Estado): readonly Solido[] {
  const z = VIA.memoria;
  const { memoria } = estado;
  const [deOrigen, deCuenta, deDestino] = [
    enciende(estado, 'memoria/origen'),
    enciende(estado, 'memoria/instrucciones'),
    enciende(estado, 'memoria/destino'),
  ];
  const direccion = (
    pieza: 'memoria/origen' | 'memoria/destino',
    x: number,
    luz: number,
  ): readonly Solido[] =>
    memoria === 'no'
      ? []
      : [
          caja(
            `${pieza}/direccion`,
            pieza,
            [x, PARADA.alto, z + DE_LA_CARGA],
            [PARADA.ancho - 0.3, 0.2, 1.7],
            'papel',
            {
              luz,
              tono: -0.1,
              impresos: [letra('dirección', 0.98, [0, 0], { letra: 'interfaz' })],
              ...DE_LA_MEMORIA,
            },
          ),
          ...flecha(
            `${pieza}/hilo`,
            pieza,
            [x, PARADA.alto + 0.2, z + DE_LA_CARGA + 0.9],
            [x, 1.5, EN_MEMORIA - 1.1],
            { arco: 0.4 },
            { luz: Math.max(luz, 0.25), ...DE_LA_MEMORIA },
          ),
        ];
  const celda = (pieza: 'memoria/origen' | 'memoria/destino', x: number, luz: number): Solido =>
    caja(`${pieza}/celda`, pieza, [x, 0, EN_MEMORIA], [5.4, 0.4, 3], 'carton', {
      tono: -0.45,
      luz: luz * 0.3,
      ...DE_LAS_CELDAS,
    });
  const enSuCelda = (x: number): V3 => [x, 0.4, EN_MEMORIA + 0.15];
  return [
    ...via(
      'memoria/via',
      'memoria',
      z,
      [
        [AGUJA.x + 1.6, X.entra - PARADA.ancho / 2],
        [X.entra + PARADA.ancho / 2, X.cuenta - CUENTA / 2],
        [X.cuenta + CUENTA / 2, X.sale - PARADA.ancho / 2],
      ],
      DE_LA_MEMORIA,
    ),
    ...registro('memoria/origen', 'rsi', [X.entra, z], deOrigen, DE_LA_MEMORIA),
    ...registro('memoria/destino', 'rdi', [X.sale, z], deDestino, DE_LA_MEMORIA),
    tarjeta(
      'memoria/instrucciones',
      'memoria/instrucciones',
      [X.cuenta, 0, z + 0.9],
      { renglones: INSTRUCCIONES, cuerpo: 1, ancho: CUENTA, grosor: 0.5 },
      { luz: deCuenta, ...DE_LA_MEMORIA },
    ),
    ...direccion('memoria/origen', X.entra, deOrigen),
    ...direccion('memoria/destino', X.sale, deDestino),
    celda('memoria/origen', X.entra, deOrigen),
    celda('memoria/destino', X.sale, deDestino),
    numero('memoria/numero', 'memoria/origen', '41', enSuCelda(X.entra), deOrigen, DE_LAS_CELDAS),
    ...(memoria === 'cuenta'
      ? [
          numero(
            'memoria/resultado',
            'memoria/instrucciones',
            '42',
            [X.cuenta, 0, EN_MEMORIA - 1],
            deCuenta,
            DE_LAS_CELDAS,
          ),
        ]
      : []),
    ...(memoria === 'escrito'
      ? [numero('memoria/resultado', 'memoria/destino', '42', enSuCelda(X.sale), deDestino, DE_LAS_CELDAS)]
      : []),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...fuente(estado),
  ...porUnRegistro(estado),
  ...porLaMemoria(estado),
];

const { metros, pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 45 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidosDe(estado) });
