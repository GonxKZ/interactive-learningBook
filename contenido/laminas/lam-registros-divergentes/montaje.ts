/**
 * Los cuatro registros, uno detrás de otro y con las posiciones alineadas. Cada entrada es un bloque tan alto como su
 * mandato: como los mandatos no bajan nunca, cada registro es una escalera, y dos registros iguales tienen el mismo
 * perfil. En oro va lo que el líder apunta de los demás. Al reparar uno, lo que choca se cae hacia delante y las copias
 * salen de los bloques del líder.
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
  /** A quién se le ha caído ya lo que chocaba y tiene ya las copias. */
  readonly reparados: readonly Seguidor[];
  /** Los cuatro son iguales, y de lo que se cayó no queda nada. */
  readonly todos?: boolean;
}

export const REPOSO: Estado = { con: null, previa: PRIMERA_PRUEBA, reparados: [] };
const hablando = (con: Seguidor, resto: Partial<Estado>): Estado => ({ ...REPOSO, con, ...resto });
const reparado = (con: Seguidor): Estado =>
  hablando(con, { previa: coinciden(con), contesta: 'sí', reparados: [con] });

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
    reparado('de-mas'),
    { ...REPOSO, previa: LIDER.length, reparados: NOMBRES, todos: true },
  ],
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const PASO = 2.25;
const LADO = 2;
const CUERPO = 1.5;
/** Lo hondo que es lo que se ha caído, y a cuánto queda de su registro. */
const CAIDO = { fondo: 1.4, a: 2.05 } as const;
const FILA: Readonly<Record<Seguidor | 'lider', number>> = {
  lider: 0,
  corto: 3.9,
  'otra-historia': 7.2,
  'de-mas': 12.8,
};
/** Los hilos van por el borde de los bloques que queda más lejos del centro, para no pasar por encima de sus números. */
const alLado = (posicion: number): number => enX(posicion) + (posicion < 7 ? -0.86 : 0.86);
/** Las posiciones, detrás del registro del líder y echadas hacia quien lee: así ninguna queda tapada. */
const REGLA = { y: 2.05, z: -3.2, fondo: 1.7, grosor: 0.16, giro: [34, 0, 0] } as const;
const alto = (mandato: number): number => 0.35 + mandato * 0.3;
const enX = (posicion: number): number => (posicion - (POSICIONES + 1) / 2) * PASO;
const NOMBRE = { ancho: 4.8, x: enX(1) - PASO / 2 - 2.8 } as const;
const LIBRETA = { ancho: 7.7, x: enX(POSICIONES) + PASO / 2 + 0.3 + 3.85 } as const;

const DEL_LIDER = { aparte: [0, 1.4, 0], turno: 0.2 } as const;
const DE_LA_REGLA = { aparte: [0, 1.4, 0], turno: 0.4 } as const;
const DEL_ORO = { aparte: [0, 1.2, 0], turno: 0.5, tono: 0.25 } as const;
const DEL_SEGUIDOR = { aparte: [0, 1.4, 0], turno: 0.7 } as const;

/** La tabla sobre la que está cada registro. */
const tabla = (quien: Seguidor | 'lider'): Solido =>
  caja(`tabla-${quien}`, quien, [0, 0, FILA[quien]], [POSICIONES * PASO + 0.5, SUELO, LADO + 0.5], 'carton');

function lider({
  previa,
  con,
  compara = false,
  siguiente = false,
  todos = false,
  reparados,
}: Estado): readonly Solido[] {
  return [
    tabla('lider'),
    tarjeta(
      'nombre-lider',
      'lider',
      [NOMBRE.x, 0, FILA.lider],
      { renglones: ['líder'], cuerpo: CUERPO, ancho: NOMBRE.ancho, fondo: 2.3, letra: 'interfaz' },
      { luz: todos ? 1 : 0 },
    ),
    ...LIDER.map((mandato, i) => {
      const posicion = i + 1;
      const seNombra = (compara && posicion === previa) || (siguiente && posicion === previa + 1);
      const laManda = con !== null && reparados.includes(con) && posicion > previa;
      return caja(
        `lider-${String(posicion)}`,
        'lider',
        [enX(posicion), SUELO, FILA.lider],
        [LADO, alto(mandato), LADO],
        'aluminio',
        {
          ...DEL_LIDER,
          luz: seNombra || todos ? 1 : laManda ? 0.4 : 0,
          impresos: [letra(String(mandato), CUERPO)],
        },
      );
    }),
  ];
}

/** El tope que baja por las posiciones del líder. Las que ya ha probado se quedan en oro. */
function anterior({ previa, con, compara = false }: Estado): readonly Solido[] {
  const enfrente = con === null ? undefined : SUYOS[con][previa - 1];
  return [
    caja('atril', 'lider/previa', [0, 0, REGLA.z - 0.3], [POSICIONES * PASO, REGLA.y - 0.15, 0.9], 'carton'),
    ...Array.from({ length: POSICIONES }, (_, i) => {
      const posicion = i + 1;
      const probada = posicion > previa && posicion <= PRIMERA_PRUEBA;
      return caja(
        `posicion-${String(posicion)}`,
        'lider/previa',
        [enX(posicion), REGLA.y, REGLA.z],
        [LADO, REGLA.grosor, REGLA.fondo],
        probada ? 'oro' : 'papel',
        {
          ...DE_LA_REGLA,
          giro: REGLA.giro,
          impresos: posicion === previa ? [] : [letra(String(posicion), 1.35)],
        },
      );
    }),
    caja('el-tope', 'lider/previa', [enX(previa), REGLA.y, REGLA.z], [LADO, 0.8, REGLA.fondo], 'oro', {
      ...DEL_ORO,
      giro: REGLA.giro,
      luz: con === null ? 0 : 1,
      impresos: [letra(String(previa), CUERPO)],
    }),
    ...(con === null
      ? []
      : flecha(
          'pregunta',
          'lider/previa',
          [alLado(previa), REGLA.y + 0.3, REGLA.z + 1],
          [
            alLado(previa),
            SUELO + (enfrente === undefined ? 0.1 : alto(enfrente)),
            FILA[con] - LADO / 2 + 0.1,
          ],
          { arco: con === 'corto' ? 1.2 : 1.8, radio: 0.12, tendida: compara, material: 'oro' },
          DEL_ORO,
        )),
  ];
}

/** Lo que el líder apunta de cada seguidor: la posición de la primera entrada que le va a mandar. */
function siguientes({ con, previa, siguiente = false, reparados }: Estado): readonly Solido[] {
  const desde = FILA.lider - LADO / 2 - 0.25;
  const hasta = FILA['de-mas'] + LADO / 2 + 0.25;
  return [
    caja(
      'libreta',
      'lider/siguiente',
      [LIBRETA.x, 0, (desde + hasta) / 2],
      [LIBRETA.ancho, SUELO, hasta - desde],
      'carton',
    ),
    tarjeta('titulo-de-la-libreta', 'lider/siguiente', [LIBRETA.x, SUELO, FILA.lider], {
      renglones: ['siguiente'],
      cuerpo: 1.25,
      ancho: LIBRETA.ancho - 0.5,
      fondo: 2,
      grosor: 0.15,
      letra: 'interfaz',
    }),
    ...NOMBRES.map((quien) => {
      const suya = reparados.includes(quien)
        ? LIDER.length + 1
        : quien === con
          ? previa + 1
          : PRIMERA_PRUEBA + 1;
      return caja(
        `siguiente-${quien}`,
        'lider/siguiente',
        [LIBRETA.x, SUELO, FILA[quien]],
        [3, 0.7, LADO],
        'oro',
        { ...DEL_ORO, luz: quien === con && siguiente ? 1 : 0, impresos: [letra(String(suya), CUERPO)] },
      );
    }),
  ];
}

/** De qué pieza es cada entrada de un seguidor. Las que no tienen pieza propia son de su registro. */
function piezaDe(quien: Seguidor, posicion: number): string {
  if (quien === 'corto' && posicion > SUYOS.corto.length) return 'corto/hueco';
  if (quien === 'otra-historia' && posicion > coinciden(quien)) return 'otra-historia/borra';
  if (quien === 'de-mas' && posicion === LIDER.length) return 'de-mas/ultima';
  return quien;
}

function seguidor(quien: Seguidor, estado: Estado): readonly Solido[] {
  const { con, previa, contesta, compara = false, reparados, todos = false } = estado;
  const suyo = SUYOS[quien];
  const z = FILA[quien];
  const iguales = coinciden(quien);
  const hablaConEl = con === quien;
  const yaReparado = reparados.includes(quien);
  const enPrueba = (posicion: number): boolean => hablaConEl && compara && posicion === previa;

  const suyas = suyo.flatMap((mandato, i) => {
    const posicion = i + 1;
    const choca = posicion > iguales;
    if (choca && todos) return [];
    const caida = choca && yaReparado;
    return [
      caja(
        `${quien}-${String(posicion)}`,
        piezaDe(quien, posicion),
        caida ? [enX(posicion), 0, z + CAIDO.a] : [enX(posicion), SUELO, z],
        caida ? [LADO, 0.25, CAIDO.fondo] : [LADO, alto(mandato), LADO],
        choca ? 'cobre' : 'papel',
        {
          ...DEL_SEGUIDOR,
          // Más claro que el cobre: en el suyo, según diera la luz, unos números salían negros y otros blancos.
          ...(choca && { tono: 0.3 }),
          luz: enPrueba(posicion) ? 1 : todos || (hablaConEl && !compara && contesta === 'no') ? 0.35 : 0,
          impresos: [letra(String(mandato), CUERPO)],
        },
      ),
    ];
  });

  // Lo que le falta para llegar hasta donde llega el líder: un cajón vacío, con un sitio para cada entrada.
  const faltan = LIDER.length - suyo.length;
  const huecos =
    faltan <= 0
      ? []
      : [
          caja(
            'cajon',
            piezaDe(quien, LIDER.length),
            [(enX(suyo.length + 1) + enX(LIDER.length)) / 2, SUELO, z],
            [faltan * PASO - 0.05, 0.06, LADO + 0.2],
            'resina',
            DEL_SEGUIDOR,
          ),
          ...Array.from({ length: faltan }, (_, i) => {
            const posicion = suyo.length + 1 + i;
            return caja(
              `hueco-${String(posicion)}`,
              piezaDe(quien, posicion),
              [enX(posicion), SUELO + 0.06, z],
              [LADO, 0.06, LADO],
              'vidrio',
              { ...DEL_SEGUIDOR, luz: enPrueba(posicion) ? 1 : 0 },
            );
          }),
        ];

  // Esperan dentro del bloque del líder del que son copia, y al mandarlas salen de él. Un hilo dice de cuál.
  const copias = LIDER.flatMap((mandato, i) => {
    const posicion = i + 1;
    if (posicion <= iguales) return [];
    const [x, encima] = [alLado(posicion), SUELO + alto(mandato)];
    return [
      ...(hablaConEl && yaReparado
        ? flecha(
            `viene-${quien}-${String(posicion)}`,
            piezaDe(quien, posicion),
            [x, encima, FILA.lider + LADO / 2 - 0.1],
            [x, encima, z - LADO / 2 + 0.1],
            { arco: quien === 'corto' ? 0.5 : 1.2, radio: 0.07, material: 'aluminio' },
            { ...DEL_SEGUIDOR, luz: 0.7 },
          )
        : []),
      caja(
        `copia-${quien}-${String(posicion)}`,
        yaReparado ? piezaDe(quien, posicion) : 'lider',
        [enX(posicion), SUELO + 0.08, yaReparado ? z : FILA.lider],
        yaReparado ? [LADO, alto(mandato), LADO] : [LADO * 0.8, alto(mandato) * 0.8, LADO * 0.8],
        'aluminio',
        yaReparado
          ? { ...DEL_SEGUIDOR, luz: todos ? 0.35 : 0.8, impresos: [letra(String(mandato), CUERPO)] }
          : DEL_LIDER,
      ),
    ];
  });

  // El nombre y, al lado, lo que contesta.
  const mitad = (NOMBRE.ancho - 0.2) / 2;
  const rotulo = (id: string, texto: string, lado: -1 | 1, luz: number): Solido =>
    tarjeta(
      id,
      quien,
      [NOMBRE.x + (lado * NOMBRE.ancho) / 4, 0, z],
      { renglones: [texto], cuerpo: CUERPO, ancho: mitad, fondo: 2.3, letra: 'interfaz' },
      { luz },
    );
  return [
    tabla(quien),
    rotulo(`nombre-${quien}`, EN_LA_FIGURA[quien], -1, hablaConEl ? 1 : 0),
    ...(hablaConEl && contesta !== undefined
      ? [rotulo(`respuesta-${quien}`, contesta, 1, contesta === 'sí' ? 1 : 0.3)]
      : []),
    ...suyas,
    ...huecos,
    ...copias,
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...lider(estado),
  ...anterior(estado),
  ...siguientes(estado),
  ...NOMBRES.flatMap((quien) => seguidor(quien, estado)),
];

const MIRAR = { grados: -8, altura: 52 } as const;
/** La misma en todos los pasos, y con sitio para lo que se cae: si no, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(reparado('de-mas')), MIRAR);

export function montaje(estado: Estado): Montaje {
  return { ...conCamara(solidosDe(estado), MIRAR), pose: POSE };
}
