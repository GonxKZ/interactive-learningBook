/**
 * Una llamada va por la vía, y a cada lado del cuerpo de la función hay una barrera. Detrás está la cabecera, con sus dos
 * condiciones en cobre, y de cada una baja un hilo a su barrera. La tercera condición está dentro del cuerpo y tiene la suya.
 *
 * Al pie de la primera barrera está la cuenta que hace, `300 <= 100`. Cuando sale falsa, de ahí hacia la derecha va lo que
 * pasa después: el informe, el manejador, que escribe una tira de papel, y el tope en el que acaba el programa. Con otra
 * semántica se volvería a la vía. Eso lo decide la palanca del fondo, que se pone al compilar.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas, Tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  readonly mira?: string;
  /** Hasta dónde ha llegado: la llamada, la cuenta, el informe, lo que escribe el manejador o el final. */
  readonly hecho: 0 | 1 | 2 | 3 | 4;
}
const [LLAMADA, CUENTA, INFORME, AVISO, FINAL] = [0, 1, 2, 3, 4] as const;

export const REPOSO: Estado = { hecho: FINAL };
export const estadoDelPaso = pasosDe<Estado>({
  falla: [
    { mira: 'llamada', hecho: LLAMADA },
    { mira: 'cabecera/pre', hecho: LLAMADA },
    { mira: 'opcion', hecho: LLAMADA },
    { mira: 'comprobacion', hecho: CUENTA },
    { mira: 'objeto', hecho: INFORME },
    { mira: 'manejador', hecho: AVISO },
    { mira: 'final', hecho: FINAL },
  ],
}) satisfies EstadoDelPaso<Estado>;

/** Un poco más de lo que avanza una letra de código, en veces su cuerpo. */
const LETRA = 0.52;
const loQueOcupa = (texto: string, cuerpo: number): number => texto.length * LETRA * cuerpo + 0.9;

const SUELO = 0.4;
const VIA = { z: -1.8, fondo: 6.8 } as const;
/** La fila de delante, donde está lo que pasa si no se cumple. */
const DELANTE = 6.6;
const APARTE: Mas = { aparte: [0, 1.2, 0], turno: 0.2 };

type Placa = Omit<Tarjeta, 'ancho' | 'fondo'> & { readonly mide: readonly [ancho: number, fondo: number] };
/** Una tarjeta que mide lo que se le dice, aunque la letra quede justa. */
function placa(
  id: string,
  pieza: string | null,
  en: V3,
  { mide: [ancho, fondo], grosor = 0.3, material = 'papel', ...que }: Placa,
  luz = 0,
): Solido {
  const { impresos = [] } = tarjeta(id, pieza, en, que);
  return caja(id, pieza, en, [ancho, grosor, fondo], material, { ...APARTE, luz, impresos });
}
const luzSi = (cierto: boolean, cuanta = 1): number => (cierto ? cuanta : 0);

/* La cabecera -------------------------------------------------------------------------------------- */

const CABECERA = { x: 6.7, z: -10.9, ancho: 38, fondo: 7.6, cuerpo: 1.6, renglon: 2.4 } as const;
/** Donde empiezan las dos condiciones. */
const SANGRIA = -9.3;
const CONDICIONES = [
  { id: 'pre', texto: 'pre(gasto <= saldo)', renglon: 0 },
  { id: 'post', texto: 'post(queda: queda <= saldo);', renglon: 1 },
] as const;
const BARRERAS = { pre: -14.6, post: 13.4 } as const;

function cabecera({ mira }: Estado): readonly Solido[] {
  const { x, z, ancho, fondo, cuerpo, renglon } = CABECERA;
  const encima = SUELO + 0.25;
  return [
    caja('hoja-hpp', 'cabecera', [x, SUELO, z], [ancho, 0.25, fondo], 'papel', {
      ...APARTE,
      luz: luzSi(mira === 'cabecera', 0.4),
      impresos: [letra('int descontar(const int saldo, int gasto)', cuerpo, [0.1, -renglon])],
    }),
    placa('nombre-hpp', 'cabecera', [20.1, encima, z], {
      renglones: ['cuenta.hpp'],
      cuerpo: 1.5,
      mide: [9, 1.95],
      material: 'resina',
    }),
    ...CONDICIONES.flatMap(({ id, texto, renglon: cual }) => {
      const pieza = `cabecera/${id}`;
      const mide = loQueOcupa(texto, cuerpo);
      const suZ = z + cual * renglon;
      const luz = luzSi(mira === pieza);
      // Cada hilo sale por el lado de su barrera, y así no pasa por encima de la otra condición.
      const saleDe = id === 'pre' ? SANGRIA + 0.2 : SANGRIA + mide - 0.2;
      return [
        placa(
          `condicion-${id}`,
          pieza,
          [SANGRIA + mide / 2, encima, suZ],
          { renglones: [texto], cuerpo, mide: [mide, 2.1], material: 'cobre' },
          luz,
        ),
        ...flecha(
          `se-mira-en-${id}`,
          pieza,
          [saleDe, encima + 0.3, suZ],
          [BARRERAS[id], SUELO + 1.9, VIA.z - VIA.fondo / 2 + 0.2],
          { radio: 0.15, arco: 0.12 },
          { ...APARTE, luz },
        ),
      ];
    }),
  ];
}

/* La vía: quien llama, las barreras y el cuerpo --------------------------------------------------------- */

const LLAMA = { renglones: ['descontar(', '100, 300)'], cuerpo: 1.42, ancho: 8.4 } as const;

function via({ mira, hecho }: Estado): readonly Solido[] {
  const { renglones, cuerpo: tamano, ancho } = LLAMA;
  // Espera un poco antes de la barrera, y se arrima al preguntar.
  const x = BARRERAS.pre - 1.5 - ancho / 2 - (hecho === LLAMADA ? 0.9 : 0);
  return [
    ...[-1.2, 1.2].map((lado) =>
      caja(
        `carril-${lado < 0 ? 'de-atras' : 'de-delante'}`,
        null,
        [0, SUELO, VIA.z + lado],
        [51.6, 0.22, 0.26],
        'aluminio',
      ),
    ),
    placa(
      'llama',
      'llamada',
      [x, SUELO + 0.22, VIA.z],
      { renglones, cuerpo: tamano, mide: [ancho, 4.4], grosor: 0.6 },
      luzSi(mira === 'llamada'),
    ),
  ];
}

/** Las rayas de una barrera, y los dos postes en los que se apoya. */
function barrera(id: string, pieza: string | null, x: number, luz: number): readonly Solido[] {
  const RAYAS = 6;
  const largo = VIA.fondo - 0.9;
  const raya = largo / RAYAS;
  return [
    ...[-1, 1].map((lado) =>
      caja(
        `poste-${id}-${lado < 0 ? 'de-atras' : 'de-delante'}`,
        pieza,
        [x, SUELO, VIA.z + (lado * (largo + 0.9)) / 2],
        [1.1, 1.8, 0.9],
        'aluminio',
        { luz: luz * 0.4 },
      ),
    ),
    ...Array.from({ length: RAYAS }, (_, i) =>
      caja(
        `raya-${id}-${String(i)}`,
        pieza,
        [x, SUELO + 0.9, VIA.z - largo / 2 + (i + 0.5) * raya],
        [0.9, 0.7, raya],
        i % 2 === 0 ? 'resina' : 'papel',
        { luz },
      ),
    ),
  ];
}

const CUERPO = { x: -0.6, ancho: 24.6, cuerpo: 1.42, renglon: 2.1, desde: -10.9 } as const;

function cuerpo({ mira }: Estado): readonly Solido[] {
  const { x, ancho, cuerpo: tamano, renglon, desde } = CUERPO;
  const encima = SUELO + 0.47;
  /** El centro de un renglón que empieza donde los demás, contado desde el de la hoja. */
  const enSuSitio = (texto: string): number => desde - x + (texto.length * LETRA * tamano) / 2;
  const [resta, vuelve, dentro] = [
    'int resto = saldo - gasto;',
    'return resto;',
    'contract_assert(resto >= 0);',
  ];
  const mide = loQueOcupa(dentro, tamano);
  return [
    caja('hoja-cpp', 'cuerpo', [x, SUELO + 0.22, VIA.z], [ancho, 0.25, VIA.fondo], 'papel', {
      ...APARTE,
      luz: luzSi(mira === 'cuerpo', 0.4),
      impresos: [
        letra(resta, tamano, [enSuSitio(resta), -renglon]),
        letra(vuelve, tamano, [enSuSitio(vuelve), renglon]),
      ],
    }),
    placa('nombre-cpp', 'cuerpo', [6.9, encima, VIA.z + renglon + 0.05], {
      renglones: ['cuenta.cpp'],
      cuerpo: 1.32,
      mide: [8, 1.8],
      material: 'resina',
    }),
    placa(
      'condicion-dentro',
      'cuerpo/dentro',
      [desde - 0.45 + mide / 2, encima, VIA.z],
      { renglones: [dentro], cuerpo: tamano, mide: [mide, 1.95], material: 'cobre' },
      luzSi(mira === 'cuerpo/dentro'),
    ),
  ];
}

/* Lo que se elige al compilar ---------------------------------------------------------------------------- */

const SEMANTICAS = ['ignore', 'observe', 'enforce', 'quick-enforce'] as const;
const ELEGIDA = 2;
const OPCION = { x: -19.8, z: CABECERA.z, ancho: 13, renglon: 1.8 } as const;

function opcion({ mira }: Estado): readonly Solido[] {
  const { x, z, ancho, renglon } = OPCION;
  // Al final también: es ella la que ha decidido cómo se acaba.
  const luz = luzSi(mira === 'opcion') + luzSi(mira === 'final', 0.6);
  const zDe = (cual: number): number => z + (cual - (SEMANTICAS.length - 1) / 2) * renglon;
  const palanca = x - ancho / 2 + 1.3;
  return [
    caja('panel', 'opcion', [x, SUELO, z], [ancho, 0.4, 7.6], 'aluminio', {
      ...APARTE,
      luz: luz * 0.3,
    }),
    caja('ranura', 'opcion', [palanca, SUELO + 0.4, z], [0.5, 0.05, 6.4], 'resina', APARTE),
    caja('pomo', 'opcion', [palanca, SUELO + 0.45, zDe(ELEGIDA)], [1.7, 0.9, 1.2], 'cobre', {
      ...APARTE,
      luz,
    }),
    ...SEMANTICAS.map((semantica, cual) =>
      placa(
        `semantica-${semantica}`,
        'opcion',
        [x + 1.05, SUELO + 0.4, zDe(cual)],
        {
          renglones: [semantica],
          cuerpo: 1.45,
          mide: [10.5, 1.65],
          grosor: 0.25,
          material: cual === ELEGIDA ? 'papel' : 'carton',
        },
        cual === ELEGIDA ? luz : 0,
      ),
    ),
    ...flecha(
      'manda-en-la-cuenta',
      'opcion',
      [BARRERAS.pre - 0.9, SUELO + 0.7, z + 3.6],
      [BARRERAS.pre - 0.25, SUELO + 1.9, VIA.z - VIA.fondo / 2],
      { radio: 0.15, arco: 0.15 },
      { ...APARTE, luz: luzSi(mira === 'opcion') },
    ),
  ];
}

/* La cuenta, el informe, el manejador y el final ------------------------------------------------------------ */

const X = { cuenta: BARRERAS.pre, informe: -2.1, manejador: 10.9, final: 21.9 } as const;
const HUELLA = 0.06;

/** Una ficha que deja su sitio marcado hasta que hay algo que poner en ella. */
const cuandoToque = (
  ya: boolean,
  [id, pieza, en]: readonly [string, string | null, V3],
  que: Placa,
  luz: number,
): Solido =>
  ya ? placa(id, pieza, en, que, luz) : caja(id, pieza, en, [que.mide[0], HUELLA, que.mide[1]], 'carton');

function cuenta({ mira, hecho }: Estado): readonly Solido[] {
  const aqui = mira === 'comprobacion';
  const pieza = 'comprobacion';
  const ya = hecho >= CUENTA;
  const encima = SUELO + 0.5;
  return [
    ...barrera('pre', pieza, BARRERAS.pre, luzSi(aqui, 0.8)),
    // Al hablar de la primera, las otras dos no se miran.
    ...barrera('post', aqui ? null : pieza, BARRERAS.post, 0),
    ...[-0.5, 0.5].map((lado) =>
      caja(
        `raya-dentro-${lado < 0 ? 'de-atras' : 'de-delante'}`,
        aqui ? null : pieza,
        [CUERPO.x - CUERPO.ancho / 2 + 0.75, SUELO + 0.47, VIA.z + lado * 0.98],
        [0.7, 0.7, 0.98],
        lado < 0 ? 'resina' : 'papel',
        APARTE,
      ),
    ),
    caja('caja-de-la-cuenta', pieza, [X.cuenta, SUELO, DELANTE], [10.2, 0.5, 6.2], 'resina', APARTE),
    caja('varilla', pieza, [BARRERAS.pre, SUELO, 2.775], [0.6, 0.5, 1.45], 'aluminio'),
    ...['300', '<=', '100'].map((texto, i) =>
      cuandoToque(
        ya,
        [`tecla-${String(i)}`, pieza, [X.cuenta + (i - 1) * 3.15, encima, DELANTE - 1.35]],
        { renglones: [texto], cuerpo: 1.4, mide: [2.95, 2.1], grosor: 0.5 },
        luzSi(aqui, 0.4),
      ),
    ),
    cuandoToque(
      ya,
      ['resultado', pieza, [X.cuenta, encima, DELANTE + 1.35]],
      {
        renglones: ['falso'],
        cuerpo: 1.45,
        mide: [9.25, 2.1],
        grosor: 0.5,
        material: 'oro',
        letra: 'interfaz',
      },
      luzSi(aqui),
    ),
  ];
}

function loDeDespues({ mira, hecho }: Estado): readonly Solido[] {
  const encima = SUELO + 0.6;
  const luz = (cual: string): number => luzSi(mira === cual);
  /** De una cosa a la siguiente. No sale hasta que la siguiente está. */
  const lleva = (id: string, pieza: string, de: number, a: number, ya: boolean): readonly Solido[] =>
    flecha(
      id,
      pieza,
      [de, encima, DELANTE],
      [a, encima, DELANTE],
      { radio: 0.17, arco: 0.5, material: 'oro', tendida: ya },
      { ...APARTE, luz: luz(pieza) },
    );
  return [
    ...lleva('al-informe', 'objeto', X.cuenta + 5.2, X.informe - 6.3, hecho >= INFORME),
    cuandoToque(
      hecho >= INFORME,
      ['informe', 'objeto', [X.informe, SUELO, DELANTE]],
      {
        renglones: ['cuenta.hpp:2', 'gasto <= saldo', 'pre', 'enforce'],
        cuerpo: 1.38,
        mide: [11.8, 7.4],
      },
      luz('objeto'),
    ),
    ...lleva('al-manejador', 'manejador', X.informe + 6, X.manejador - 6, hecho >= AVISO),
    placa(
      'manejador',
      'manejador',
      [X.manejador, SUELO, DELANTE - 2.2],
      {
        renglones: ['el manejador'],
        cuerpo: 1.4,
        mide: [11.2, 2.8],
        grosor: 1.5,
        material: 'plastico',
        letra: 'interfaz',
      },
      luz('manejador') * 0.4,
    ),
    cuandoToque(
      hecho >= AVISO,
      ['tira', 'manejador', [X.manejador, SUELO, DELANTE + 1.5]],
      { renglones: ['no se cumple:', 'gasto <= saldo'], cuerpo: 1.36, mide: [10.8, 4.4], grosor: 0.12 },
      luz('manejador'),
    ),
    ...lleva('al-final', 'final', X.manejador + 5.8, X.final - 3.8, hecho >= FINAL),
    placa(
      'se-acaba',
      'final',
      [X.final, SUELO, DELANTE - 0.7],
      {
        renglones: ['se acaba'],
        cuerpo: 1.45,
        mide: [7.4, 3],
        grosor: 1.3,
        material: 'resina',
        letra: 'interfaz',
      },
      luz('final'),
    ),
    placa('con-enforce', 'final', [X.final, SUELO, DELANTE + 2.1], {
      renglones: ['enforce'],
      cuerpo: 1.34,
      mide: [6.4, 1.8],
      material: 'papel',
    }),
    placa('sigue', 'final', [X.final, SUELO + 0.22, VIA.z], {
      renglones: ['sigue'],
      cuerpo: 1.45,
      mide: [7.4, 2.6],
      letra: 'interfaz',
    }),
    placa('con-observe', 'final', [X.final, SUELO, VIA.z - 2.7], {
      renglones: ['observe'],
      cuerpo: 1.45,
      mide: [6.6, 1.8],
      material: 'carton',
    }),
  ];
}

const todo = (estado: Estado): readonly Solido[] => [
  caja('mesa', null, [0, 0, -2.2], [53, SUELO, 26.2], 'carton', { tono: 0.15 }),
  ...cabecera(estado),
  ...via(estado),
  ...cuerpo(estado),
  ...opcion(estado),
  ...cuenta(estado),
  ...loDeDespues(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(todo(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: todo(estado) });
