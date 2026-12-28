/**
 * La pila de `fases.cpp`, con quien ha lanzado delante. Alguien la recorre dos veces, de delante atrás. La primera sube
 * por la izquierda preguntando, y los marcos no se mueven. La segunda sube por la derecha limpiando, y a su paso se
 * aplastan y se cae lo que llevaban dentro. En cada marco contesta la rutina de C++, que en `sumar` no está.
 *
 * Las respuestas son las que escribe el programa: «sigue», «entra» y dónde hay un `catch`.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Vuelta = 'buscar' | 'limpiar';

interface Marco {
  readonly id: 'arrancar' | 'leer-puerto' | 'sumar' | 'a-numero';
  readonly nombre: string;
  readonly lleva?: string;
  /** Lo que tiene escrito su tabla, y lo que contesta la rutina en cada vuelta. */
  readonly tabla?: string;
  readonly dice?: Readonly<Record<Vuelta, string>>;
}
/** De detrás adelante, que es de la primera llamada a la última. `sumar` no lleva nada, ni tabla ni rutina. */
const MARCOS: readonly Marco[] = [
  {
    id: 'arrancar',
    nombre: 'arrancar',
    lleva: 'catch',
    tabla: 'al catch',
    dice: { buscar: 'catch', limpiar: 'entra' },
  },
  {
    id: 'leer-puerto',
    nombre: 'leer_puerto',
    lleva: 'aviso',
    tabla: 'a limpiar',
    dice: { buscar: 'sigue', limpiar: 'entra' },
  },
  { id: 'sumar', nombre: 'sumar' },
  {
    id: 'a-numero',
    nombre: 'a_numero',
    lleva: 'aviso',
    tabla: 'a limpiar',
    dice: { buscar: 'sigue', limpiar: 'entra' },
  },
];
const ULTIMO = MARCOS.length - 1;

export interface Estado {
  /** Por qué vuelta va. En el papel están ya las respuestas de las dos, y la pila entera. */
  readonly vuelta: Vuelta | 'ninguna' | 'las-dos';
  /** En qué marco está quien la recorre, contando desde el fondo. */
  readonly va: number;
}

export const REPOSO: Estado = { vuelta: 'las-dos', va: ULTIMO };
const deUna = (vuelta: Vuelta): readonly Estado[] => MARCOS.map((_, va) => ({ vuelta, va })).toReversed();
export const estadoDelPaso = pasosDe<Estado>({
  buscar: [{ vuelta: 'ninguna', va: ULTIMO }, ...deUna('buscar')],
  limpiar: deUna('limpiar'),
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const CUERPO = 1.22;

/** Las columnas, de izquierda a derecha: dónde está el centro de cada una y lo que mide. */
const X = {
  buscar: { en: -16.1, ancho: 5.6, pasillo: -12 },
  marco: { en: -3.5, ancho: 14.2 },
  nombre: { en: -5.8 },
  lleva: { en: 1.2, ancho: 4.4 },
  limpiar: { en: 9.1, ancho: 5.6, pasillo: 5 },
  tabla: { en: 16, ancho: 7.4 },
} as const;
const [IZQUIERDA, DERECHA] = [-19.4, 20.2] as const;

const PASO = 2.6;
const HONDO = 2.4;
const ATRAS = -5.4;
const zDe = (marco: number): number => ATRAS + marco * PASO;
const TITULOS = ATRAS - 2.6;
const EXCEPCION = zDe(ULTIMO) + 4.1;

const SUBE: Mas = { aparte: [0, 1.4, 0], turno: 0.3 };
/** Los nombres de detrás suben más que lo que tienen delante, que si no los taparía. */
const SUBE_MAS: Mas = { aparte: [0, 2.4, 0], turno: 0.3 };

/** Lo que ya se ha limpiado. El de `arrancar` se queda, porque el programa sigue en él. */
const quitado = ({ vuelta, va }: Estado, marco: number): boolean =>
  marco > 0 && vuelta === 'limpiar' && marco >= va;
const seMira = ({ vuelta, va }: Estado, marco: number): boolean =>
  marco === va && (vuelta === 'buscar' || vuelta === 'limpiar');

/** Un marco con lo que lleva dentro. */
const marcos = (estado: Estado): readonly Solido[] =>
  MARCOS.flatMap(({ id, nombre, lleva }, i): readonly Solido[] => {
    const pieza = `pila/${id}`;
    const caido = quitado(estado, i);
    const alto = caido ? 0.08 : 0.8;
    const luz = seMira(estado, i) ? 1 : 0;
    return [
      caja(`marco-${id}`, pieza, [X.marco.en, SUELO, zDe(i)], [X.marco.ancho, alto, HONDO], 'ceramica', {
        luz: luz * 0.8,
        tono: i % 2 === 0 ? 0 : -0.12,
        impresos: [letra(nombre, CUERPO, [X.nombre.en - X.marco.en, 0])],
        ...SUBE,
      }),
      ...(lleva === undefined
        ? []
        : [
            caja(
              `lleva-${id}`,
              pieza,
              [X.lleva.en, SUELO + alto, zDe(i)],
              [X.lleva.ancho, caido ? 0.2 : 0.7, 1.9],
              caido ? 'plastico' : i === 0 ? 'resina' : 'papel',
              {
                giro: [0, caido ? 9 : 0, 0],
                luz: i === 0 ? luz : 0,
                impresos: [letra(lleva, 1.15)],
                ...SUBE,
              },
            ),
          ]),
    ];
  });

/** El sitio de lo que `sumar` no tiene, más oscuro que uno que espera respuesta. */
const VACIO = -0.4;

/** Lo que escribió el compilador para cada función. El sitio de `sumar` está vacío. */
const tablas = (): readonly Solido[] =>
  MARCOS.map(({ id, tabla }, i) =>
    caja(
      `tabla-${id}`,
      'tabla',
      [X.tabla.en, SUELO, zDe(i)],
      [X.tabla.ancho - 0.2, tabla === undefined ? 0.04 : 0.35, HONDO - 0.3],
      tabla === undefined ? 'carton' : 'papel',
      {
        tono: tabla === undefined ? VACIO : 0,
        impresos: tabla === undefined ? [] : [letra(tabla, 1.2, [0, 0], { letra: 'interfaz' })],
        ...SUBE,
      },
    ),
  );

const VUELTAS = { buscar: 'primera', limpiar: 'segunda' } as const;

/**
 * Lo que se ha contestado en cada marco. La primera vuelta va por un lado de la pila, y la segunda, por el otro. Mientras
 * se da una vuelta, sus respuestas son del marco que las da, y así entran con él en el encuadre.
 */
const respuestas = (estado: Estado, cual: Vuelta): readonly Solido[] => {
  const { vuelta, va } = estado;
  const entera = vuelta === 'las-dos' || (cual === 'buscar' && vuelta === 'limpiar');
  return MARCOS.map(({ id, dice }, i) => {
    const sabida = dice !== undefined && (entera || (vuelta === cual && i >= va));
    return caja(
      `${cual}-${id}`,
      vuelta === cual ? `pila/${id}` : VUELTAS[cual],
      [X[cual].en, SUELO, zDe(i)],
      [X[cual].ancho - 0.4, sabida ? 0.8 : 0.04, HONDO - 0.3],
      dice === undefined ? 'carton' : 'papel',
      {
        tono: dice === undefined ? VACIO : 0,
        luz: sabida && vuelta === cual && i === va ? 1 : 0,
        impresos: sabida ? [letra(dice[cual], 1.25)] : [],
        ...SUBE,
      },
    );
  });
};

/** Quien recorre la pila, un peón, y delante de él la rutina que contesta. A `sumar` llega solo. */
function recorredor(estado: Estado): readonly Solido[] {
  const { vuelta, va } = estado;
  const x = X[vuelta === 'limpiar' ? 'limpiar' : 'buscar'].pasillo;
  const luz = vuelta === 'buscar' || vuelta === 'limpiar' ? 0.4 : 0;
  const hayRutina = MARCOS[va]?.dice !== undefined;
  const trozo = (id: string, forma: 'cilindro' | 'esfera', y: number, mide: V3): Solido => ({
    id,
    pieza: 'recorredor',
    forma,
    en: [x, y, zDe(va) - 0.55],
    mide,
    material: 'resina',
    luz,
    ...SUBE,
  });
  return [
    trozo('peon-pie', 'cilindro', SUELO, [1.3, 0.3, 1.3]),
    trozo('peon-cuerpo', 'cilindro', SUELO + 0.3, [0.7, 0.9, 0.7]),
    trozo('peon-cabeza', 'esfera', SUELO + 1.05, [1.05, 1.05, 1.05]),
    caja('rutina', 'rutina', [x, SUELO, zDe(va) + 0.65], [2.4, hayRutina ? 0.7 : 0.03, 1.2], 'cobre', {
      luz: hayRutina ? luz : 0,
      impresos: hayRutina ? [letra('C++', 1.15)] : [],
      ...SUBE,
    }),
  ];
}

/** El objeto lanzado, fuera de la pila, con su cabecera justo delante. */
function excepcion({ vuelta }: Estado): readonly Solido[] {
  const luz = vuelta === 'ninguna' ? 1 : 0;
  return [
    tarjeta(
      'titulo-excepcion',
      'excepcion',
      [10.6, SUELO, EXCEPCION],
      {
        renglones: ['en el montón'],
        cuerpo: 1.2,
        ancho: 9.8,
        grosor: 0.2,
        material: 'carton',
        letra: 'interfaz',
      },
      { tono: 0.2, ...SUBE },
    ),
    tarjeta(
      'cabecera',
      'excepcion/cabecera',
      [-13.4, SUELO, EXCEPCION],
      { renglones: ['su tipo', 'su destructor'], cuerpo: 1.15, ancho: 10.8, grosor: 0.5 },
      { luz: luz * 0.35, ...SUBE },
    ),
    tarjeta(
      'objeto',
      'excepcion',
      [-1.2, SUELO, EXCEPCION],
      {
        renglones: ['runtime_error', 'no es un número'],
        cuerpo: 1.15,
        ancho: 13,
        grosor: 1.1,
        material: 'cobre',
      },
      { luz, ...SUBE },
    ),
    ...flecha(
      'lanza',
      'excepcion',
      [-1.2, SUELO + 0.8, zDe(ULTIMO) + 1.05],
      [-1.2, SUELO + 1.1, EXCEPCION - 1.6],
      { tendida: vuelta === 'ninguna', arco: 0.8 },
    ),
  ];
}

const titulos = (): readonly Solido[] =>
  (
    [
      ['primera', 'buscar', X.buscar],
      ['pila', 'la pila', X.marco],
      ['segunda', 'limpiar', X.limpiar],
      ['tabla', 'su tabla', X.tabla],
    ] as const
  ).map(([pieza, texto, { en, ancho }]) =>
    caja(`titulo-${pieza}`, pieza, [en, SUELO, TITULOS], [ancho, 0.2, 2.1], 'carton', {
      tono: 0.2,
      impresos: [letra(texto, 1.32, [0, 0], { letra: 'interfaz' })],
      ...SUBE_MAS,
    }),
  );

/** Lo que hay debajo: la bandeja de la pila, los dos carriles y la bandeja del montón. */
function suelos({ vuelta }: Estado): readonly Solido[] {
  const [desde, hasta] = [TITULOS - 1.4, zDe(ULTIMO) + 1.6];
  const medio = (IZQUIERDA + DERECHA) / 2;
  const carril = (cual: Vuelta): Solido =>
    caja(
      `carril-${cual}`,
      VUELTAS[cual],
      [X[cual].pasillo, SUELO, zDe(ULTIMO / 2)],
      [2.5, 0.02, MARCOS.length * PASO - 0.2],
      'papel',
      { luz: vuelta === cual ? 0.3 : 0 },
    );
  return [
    caja(
      'mesa-de-la-pila',
      'pila',
      [medio, 0, (desde + hasta) / 2],
      [DERECHA - IZQUIERDA, SUELO, hasta - desde],
      'carton',
    ),
    carril('buscar'),
    carril('limpiar'),
    caja('mesa-del-monton', 'excepcion', [medio, 0, EXCEPCION], [DERECHA - IZQUIERDA, SUELO, 4.4], 'carton'),
  ];
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...suelos(estado),
  ...titulos(),
  ...marcos(estado),
  ...tablas(),
  ...respuestas(estado, 'buscar'),
  ...respuestas(estado, 'limpiar'),
  ...recorredor(estado),
  ...excepcion(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(solidos(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidos(estado) });
