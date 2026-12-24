/**
 * Los cuatro registros, uno detrás de otro y con las posiciones alineadas. Cada entrada es un bloque tan alto como su
 * mandato: como los mandatos no bajan nunca, cada registro es una escalera, y dos registros iguales tienen el mismo
 * perfil. Al reparar uno, lo que choca se cae hacia delante y las copias salen de los bloques del líder.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

type Seguidor = 'corto' | 'otra-historia' | 'de-mas';
const NOMBRES: readonly Seguidor[] = ['corto', 'otra-historia', 'de-mas'];
/** Los mandatos de la figura 7. El 8 del final es la entrada que el líder acaba de poner. */
const LIDER: readonly number[] = [1, 1, 1, 4, 4, 5, 5, 6, 6, 6, 8];
const SUYOS: Readonly<Record<Seguidor, readonly number[]>> = {
  corto: [1, 1, 1, 4],
  'otra-historia': [1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 3],
  'de-mas': [1, 1, 1, 4, 4, 5, 5, 6, 6, 6, 7, 7],
};
const EN_LA_FIGURA: Readonly<Record<Seguidor, string>> = { corto: 'b', 'otra-historia': 'f', 'de-mas': 'd' };
const POSICIONES = 12;
/** El líder prueba primero con la última que tenía antes de poner la suya. */
const PRIMERA_PRUEBA = 10;

/** La última posición en la que un seguidor coincide con el líder. */
const coinciden = (quien: Seguidor): number => LIDER.findIndex((mandato, i) => SUYOS[quien][i] !== mandato);

export interface Estado {
  /** El seguidor con el que está hablando. */
  readonly con: Seguidor | null;
  /** La posición de la entrada anterior que manda. */
  readonly previa: number;
  readonly contesta?: 'sí' | 'no';
  /** Se comparan las dos entradas de esa posición. */
  readonly compara?: boolean;
  /** Se habla del número de la siguiente. */
  readonly siguiente?: boolean;
  /** A quién se le ha caído ya lo que chocaba, y quién tiene ya las copias. */
  readonly fuera: readonly Seguidor[];
  readonly copiados: readonly Seguidor[];
  readonly todos?: boolean;
}

export const REPOSO: Estado = { con: null, previa: PRIMERA_PRUEBA, fuera: [], copiados: [] };
const hablando = (con: Seguidor, resto: Partial<Estado>): Estado => ({ ...REPOSO, con, ...resto });
const reparado = (con: Seguidor): Estado =>
  hablando(con, { previa: coinciden(con), contesta: 'sí', fuera: [con], copiados: [con] });

export const estadoDelPaso = pasosDe<Estado>({
  'el-atrasado': [
    hablando('corto', { siguiente: true }),
    hablando('corto', { contesta: 'no', compara: true }),
    hablando('corto', { previa: coinciden('corto'), contesta: 'sí', compara: true }),
    reparado('corto'),
  ],
  'el-de-otra-historia': [
    hablando('otra-historia', { contesta: 'no' }),
    hablando('otra-historia', { contesta: 'no', compara: true }),
    hablando('otra-historia', {
      previa: coinciden('otra-historia'),
      contesta: 'sí',
      compara: true,
      siguiente: true,
    }),
    reparado('otra-historia'),
  ],
  'el-mas-largo': [
    hablando('de-mas', { contesta: 'sí', compara: true }),
    hablando('de-mas', { contesta: 'sí', fuera: ['de-mas'] }),
    { ...REPOSO, fuera: NOMBRES, copiados: NOMBRES, todos: true },
  ],
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const PASO = 2.35;
const LADO = 2.1;
const CUERPO = 1.5;
const FILA: Readonly<Record<Seguidor | 'lider', number>> = {
  lider: -8.6,
  corto: -2.6,
  'otra-historia': 3.2,
  'de-mas': 9,
};
const alto = (mandato: number): number => 0.35 + mandato * 0.32;
const enX = (posicion: number): number => (posicion - (POSICIONES + 1) / 2) * PASO;
const IZQUIERDA = enX(1) - PASO / 2 - 2.8;
const DERECHA = enX(POSICIONES) + PASO / 2 + 2.2;

const DEL_LIDER = { aparte: [0, 1.6, 0], turno: 0.2 } as const;
const DEL_TOPE = { aparte: [0, 1, 1], turno: 0.4 } as const;
const DEL_SEGUIDOR = { aparte: [0, 1.6, 0], turno: 0.7 } as const;

/** La tabla sobre la que está cada registro, con su nombre delante. */
const fila = (quien: Seguidor | 'lider', nombre: string, luz: number): readonly Solido[] => [
  caja(`tabla-${quien}`, quien, [0, 0, FILA[quien]], [POSICIONES * PASO + 0.6, SUELO, LADO + 0.7], 'carton'),
  tarjeta(
    `nombre-${quien}`,
    quien,
    [IZQUIERDA, 0, FILA[quien]],
    { renglones: [nombre], cuerpo: 1.5, ancho: 4.8, fondo: 2.4, letra: 'interfaz' },
    { luz },
  ),
];

function lider({ previa, con, compara = false, todos = false, copiados }: Estado): readonly Solido[] {
  return [
    ...fila('lider', 'líder', todos ? 1 : 0),
    ...LIDER.map((mandato, i) => {
      const posicion = i + 1;
      const laCompara = compara && posicion === previa;
      const laManda = con !== null && copiados.includes(con) && posicion > previa;
      return caja(
        `lider-${String(posicion)}`,
        'lider',
        [enX(posicion), SUELO, FILA.lider],
        [LADO, alto(mandato), LADO],
        'aluminio',
        {
          ...DEL_LIDER,
          luz: laCompara || laManda || todos ? 1 : 0,
          impresos: [letra(String(mandato), CUERPO)],
        },
      );
    }),
  ];
}

/** El tope que baja por el registro del líder. Detrás deja una marca por cada vez que le han dicho que no. */
function anterior({ previa, con, compara = false }: Estado): readonly Solido[] {
  const z = FILA.lider + LADO / 2 + 1.35;
  const probadas = Array.from({ length: PRIMERA_PRUEBA - previa }, (_, i) => PRIMERA_PRUEBA - i);
  const enfrente = con === null ? undefined : SUYOS[con][previa - 1];
  return [
    tarjeta(
      'la-anterior',
      'lider/previa',
      [enX(previa), 0, z],
      {
        renglones: [String(previa)],
        cuerpo: CUERPO,
        ancho: LADO,
        fondo: 1.8,
        grosor: 0.9,
        material: 'cobre',
      },
      { ...DEL_TOPE, luz: con === null ? 0 : 1 },
    ),
    ...probadas.map((posicion) =>
      caja(
        `probada-${String(posicion)}`,
        'lider/previa',
        [enX(posicion), 0, z],
        [1.2, 0.16, 0.5],
        'cobre',
        DEL_TOPE,
      ),
    ),
    ...(con === null
      ? []
      : flecha(
          'pregunta',
          'lider/previa',
          [enX(previa) + 0.7, 0.9, z + 0.7],
          [enX(previa) + 0.7, SUELO + (enfrente === undefined ? 0.1 : alto(enfrente)), FILA[con] - 0.8],
          { arco: 1.4, radio: 0.1, tendida: compara },
          DEL_TOPE,
        )),
  ];
}

/** Un número por seguidor: el sitio de la primera entrada que le va a mandar. */
const siguientes = ({ con, previa, siguiente = false, copiados }: Estado): readonly Solido[] =>
  NOMBRES.map((quien, i) => {
    const suya = copiados.includes(quien)
      ? LIDER.length + 1
      : quien === con
        ? previa + 1
        : PRIMERA_PRUEBA + 1;
    return tarjeta(
      `siguiente-${quien}`,
      'lider/siguiente',
      [enX(2.6) + i * 9, 0, FILA.lider - 4],
      { renglones: [`${EN_LA_FIGURA[quien]}: la ${String(suya)}`], cuerpo: 1.3, ancho: 8, fondo: 2 },
      { luz: quien === con && siguiente ? 1 : 0, aparte: [0, 1.4, -1], turno: 0.4 },
    );
  });

/** De qué pieza es cada entrada de un seguidor. Las que no tienen pieza propia son de su registro. */
function piezaDe(quien: Seguidor, posicion: number): string {
  if (quien === 'corto' && posicion > SUYOS.corto.length) return 'corto/hueco';
  if (quien === 'otra-historia' && posicion > coinciden(quien)) return 'otra-historia/borra';
  if (quien === 'de-mas' && posicion === LIDER.length) return 'de-mas/ultima';
  return quien;
}

function seguidor(quien: Seguidor, estado: Estado): readonly Solido[] {
  const { con, previa, contesta, compara = false, fuera, copiados, todos = false } = estado;
  const suyo = SUYOS[quien];
  const z = FILA[quien];
  const iguales = coinciden(quien);
  const hablaConEl = con === quien;
  const enPrueba = (posicion: number): boolean => hablaConEl && compara && posicion === previa;

  const suyas = suyo.map((mandato, i) => {
    const posicion = i + 1;
    const choca = posicion > iguales;
    const caida = choca && fuera.includes(quien);
    const elRegistroEntero = hablaConEl && !compara && contesta === 'no';
    return caja(
      `${quien}-${String(posicion)}`,
      piezaDe(quien, posicion),
      caida ? [enX(posicion), 0, z + 2.75] : [enX(posicion), SUELO, z],
      caida ? [LADO, 0.3, 1.7] : [LADO, alto(mandato), LADO],
      choca ? 'cobre' : 'papel',
      {
        ...DEL_SEGUIDOR,
        luz: enPrueba(posicion) || (todos && !choca) ? 1 : elRegistroEntero ? 0.5 : 0,
        impresos: [letra(String(mandato), CUERPO)],
      },
    );
  });

  const huecos = LIDER.flatMap((_, i) => {
    const posicion = i + 1;
    return posicion <= suyo.length
      ? []
      : [
          caja(
            `hueco-${String(posicion)}`,
            piezaDe(quien, posicion),
            [enX(posicion), SUELO, z],
            [LADO, 0.08, LADO],
            'vidrio',
            { luz: enPrueba(posicion) ? 1 : 0 },
          ),
        ];
  });

  // Esperan dentro del bloque del líder del que son copia, y al mandarlas salen de él.
  const puestas = copiados.includes(quien);
  const copias = LIDER.flatMap((mandato, i) => {
    const posicion = i + 1;
    if (posicion <= iguales) return [];
    return [
      caja(
        `copia-${quien}-${String(posicion)}`,
        puestas ? piezaDe(quien, posicion) : 'lider',
        [enX(posicion), SUELO + 0.08, puestas ? z : FILA.lider],
        puestas ? [LADO, alto(mandato), LADO] : [LADO * 0.8, alto(mandato) * 0.8, LADO * 0.8],
        'aluminio',
        puestas ? { ...DEL_SEGUIDOR, luz: 1, impresos: [letra(String(mandato), CUERPO)] } : DEL_LIDER,
      ),
    ];
  });

  const respuesta =
    hablaConEl && contesta !== undefined
      ? [
          tarjeta(
            `respuesta-${quien}`,
            quien,
            [DERECHA, 0, z],
            { renglones: [contesta], cuerpo: 1.6, ancho: 3.4, fondo: 2.4, letra: 'interfaz' },
            { luz: contesta === 'sí' ? 1 : 0.3 },
          ),
        ]
      : [];

  return [
    ...fila(quien, EN_LA_FIGURA[quien], hablaConEl || todos ? 1 : 0),
    ...suyas,
    ...huecos,
    ...copias,
    ...respuesta,
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...siguientes(estado),
  ...lider(estado),
  ...anterior(estado),
  ...NOMBRES.flatMap((quien) => seguidor(quien, estado)),
];

const MIRAR = { grados: -8, altura: 52 } as const;
/** La misma en todos los pasos, y con sitio para las respuestas: si no, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(hablando('corto', { contesta: 'no' })), MIRAR);

export function montaje(estado: Estado): Montaje {
  return { ...conCamara(solidosDe(estado), MIRAR), pose: POSE };
}
