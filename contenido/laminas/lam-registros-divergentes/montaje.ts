/**
 * Los cuatro registros, uno detrás de otro y con las posiciones alineadas. Cada entrada es un bloque tan alto como su
 * mandato: como los mandatos no bajan nunca, cada registro es una escalera, y dos registros iguales tienen el mismo
 * perfil. En oro va lo que el líder apunta de los demás. Al reparar uno, lo que choca se cae hacia delante y las copias
 * salen de los bloques del líder. El registro del que manda es de metal, y el de quien está apagado, de cartón.
 *
 * Lo que contesta cada uno en cada historia es lo que contesta el servidor de `ejemplos/raft/servidor`.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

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
/** Una máquina recién añadida. La figura llega hasta la «f», y esta es la siguiente. */
const NUEVA = 'g';
const POSICIONES = 12;
/** El líder prueba primero con la última que tenía antes de poner la suya. */
const PRIMERA_PRUEBA = 10;

/** La última posición en la que un seguidor coincide con el líder. */
const coinciden = (quien: Seguidor, suyo = SUYOS[quien]): number =>
  LIDER.findIndex((mandato, i) => suyo[i] !== mandato);

type Tramo = readonly [desde: number, hasta: number];

export interface Estado {
  /** Con quién está hablando el líder. */
  readonly con: readonly Seguidor[];
  /** La posición de la entrada anterior que manda. */
  readonly previa: number;
  /** Las que ya ha probado con el mismo. Sin decirlo, todas las que hay entre la primera prueba y esta. */
  readonly probadas?: readonly number[];
  readonly contesta?: 'sí' | 'no';
  /** Se comparan las dos entradas de esa posición. */
  readonly compara?: boolean;
  /** Se habla del número de la siguiente. */
  readonly siguiente?: boolean;
  /** Las entradas que el líder ha copiado a cada uno. Al ponerlas se le cae lo que chocaba y lo que iba detrás. */
  readonly copiado: Readonly<Partial<Record<Seguidor, Tramo>>>;
  /** Las entradas que se están mandando ahora mismo, con un hilo cada una. */
  readonly viajan?: Tramo;
  /** Hasta dónde llega el registro del líder. Pasa de once a doce cuando le piden otra cosa. */
  readonly largo?: number;
  /** De lo que se cayó no queda nada. */
  readonly recogido?: boolean;
  /** Se miran los cuatro a la vez. */
  readonly todos?: boolean;
  /** El que está apagado. */
  readonly apagado?: Seguidor;
  /** «d» sigue creyendo que manda: al otro lado de un corte, o con la red ya arreglada. */
  readonly mandaElOtro?: 'sin red' | 'con red';
  /** La copia que perdería el primero si cortara por donde acaba un mensaje. */
  readonly pierde?: number;
  /** En el sitio de «b» hay una máquina recién añadida, con el registro vacío. */
  readonly recienAnadida?: boolean;
}

const ONCE = LIDER.length;
/** La que apunta el líder cuando un cliente le pide otra cosa. */
const OTRA = 8;

export const REPOSO: Estado = { con: [], previa: PRIMERA_PRUEBA, copiado: {} };
const hablando = (con: Seguidor, resto: Partial<Estado>): Estado => ({ ...REPOSO, con: [con], ...resto });
const desdeDondeChocan = (quien: Seguidor, hasta = ONCE): Tramo => [coinciden(quien) + 1, hasta];
const reparado = (con: Seguidor): Estado => {
  const tramo = desdeDondeChocan(con);
  return hablando(con, {
    previa: coinciden(con),
    contesta: 'sí',
    copiado: { [con]: tramo },
    viajan: tramo,
  });
};
/** Todos iguales, y sin nada tirado por el suelo. */
const arreglados = (hasta: number): Estado => ({
  ...REPOSO,
  previa: ONCE,
  copiado: {
    corto: desdeDondeChocan('corto', hasta),
    'otra-historia': desdeDondeChocan('otra-historia', hasta),
    'de-mas': desdeDondeChocan('de-mas', hasta),
  },
  largo: hasta,
  recogido: true,
});
const LA_ULTIMA: Tramo = [ONCE, ONCE];
/** El líder ha arreglado a los otros dos y ha apuntado una orden más. «b» sigue como estaba. */
const SIN_EL_CORTO: Estado = {
  ...REPOSO,
  copiado: {
    'otra-historia': desdeDondeChocan('otra-historia', POSICIONES),
    'de-mas': desdeDondeChocan('de-mas', POSICIONES),
  },
  largo: POSICIONES,
  recogido: true,
};
const CON_LAS_DOCE: Estado = { ...arreglados(POSICIONES), con: ['corto'], previa: coinciden('corto') };
/** El líder ha bajado hasta el principio, y ahí no hay ninguna entrada que comparar. */
const DESDE_EL_PRINCIPIO: Estado = { ...REPOSO, con: ['corto'], previa: 0, recienAnadida: true };
const LAS_ONCE: Tramo = [1, ONCE];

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
    { ...arreglados(ONCE), todos: true },
  ],
  'la-siguiente-orden': [
    { ...arreglados(ONCE), largo: POSICIONES, siguiente: true },
    {
      ...arreglados(POSICIONES),
      con: NOMBRES,
      contesta: 'sí',
      viajan: [POSICIONES, POSICIONES],
    },
  ],
  'saltar-mandatos': [
    hablando('otra-historia', { contesta: 'no', compara: true }),
    hablando('otra-historia', { previa: 6, probadas: [10], contesta: 'no', compara: true }),
    { ...reparado('otra-historia'), probadas: [10, 6] },
  ],
  'sin-comprobar': [
    hablando('corto', { copiado: { corto: LA_ULTIMA }, viajan: LA_ULTIMA }),
    hablando('otra-historia', {
      copiado: { corto: LA_ULTIMA, 'otra-historia': LA_ULTIMA },
      viajan: LA_ULTIMA,
    }),
    hablando('de-mas', {
      copiado: { corto: LA_ULTIMA, 'otra-historia': LA_ULTIMA, 'de-mas': LA_ULTIMA },
      viajan: LA_ULTIMA,
    }),
  ],
  'se-apaga-b': [
    hablando('corto', { apagado: 'corto' }),
    { ...SIN_EL_CORTO, con: ['otra-historia', 'de-mas'], previa: ONCE, contesta: 'sí', apagado: 'corto' },
    { ...SIN_EL_CORTO, con: ['corto'], contesta: 'no', compara: true },
    {
      ...arreglados(POSICIONES),
      con: ['corto'],
      previa: coinciden('corto'),
      contesta: 'sí',
      viajan: desdeDondeChocan('corto', POSICIONES),
    },
  ],
  'una-nueva': [
    hablando('corto', { recienAnadida: true, contesta: 'no', compara: true }),
    DESDE_EL_PRINCIPIO,
    { ...DESDE_EL_PRINCIPIO, contesta: 'sí', copiado: { corto: LAS_ONCE }, viajan: LAS_ONCE },
  ],
  'llega-tarde': [
    { ...CON_LAS_DOCE, viajan: desdeDondeChocan('corto') },
    { ...CON_LAS_DOCE, contesta: 'sí' },
    { ...CON_LAS_DOCE, pierde: POSICIONES },
  ],
  'se-queda-sin-red': [
    { ...REPOSO, mandaElOtro: 'sin red' },
    { ...REPOSO, mandaElOtro: 'con red', con: ['de-mas'], contesta: 'no' },
    reparado('de-mas'),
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
/** El corte va por el suelo, entre «f» y «d». */
const CORTE = { z: 10.75, fondo: 1.3 } as const;
/** Los hilos van por el borde de los bloques que queda más lejos del centro, para no pasar por encima de sus números. */
const alLado = (posicion: number): number => enX(posicion) + (posicion < 7 ? -0.86 : 0.86);
/** Las posiciones, detrás del registro del líder y echadas hacia quien lee: así ninguna queda tapada. */
const REGLA = { y: 2.45, z: -3.2, fondo: 1.7, grosor: 0.16, giro: [34, 0, 0] } as const;
const alto = (mandato: number): number => 0.35 + mandato * 0.3;
const enX = (posicion: number): number => (posicion - (POSICIONES + 1) / 2) * PASO;
const NOMBRE = { ancho: 4.8, x: enX(1) - PASO / 2 - 2.8 } as const;
const LIBRETA = { ancho: 7.7, x: enX(POSICIONES) + PASO / 2 + 0.7 + 3.85 } as const;

const DEL_LIDER = { aparte: [0, 1.4, 0], turno: 0.2 } as const;
const DE_LA_REGLA = { aparte: [0, 1.4, 0], turno: 0.4 } as const;
const DEL_ORO = { aparte: [0, 1.2, 0], turno: 0.5, tono: 0.25 } as const;
const DEL_SEGUIDOR = { aparte: [0, 1.4, 0], turno: 0.7 } as const;

/** La tabla sobre la que está cada registro. */
const tabla = (quien: Seguidor | 'lider'): Solido =>
  caja(`tabla-${quien}`, quien, [0, 0, FILA[quien]], [POSICIONES * PASO + 0.5, SUELO, LADO + 0.5], 'carton');

/** Lo que tenía un seguidor en su registro antes de hablar con el líder. */
const registroDe = (quien: Seguidor, { recienAnadida = false }: Estado): readonly number[] =>
  recienAnadida && quien === 'corto' ? [] : SUYOS[quien];

/** Los mandatos del líder hasta esa posición. */
const delLider = (largo = ONCE): readonly number[] =>
  Array.from({ length: largo }, (_, i) => LIDER[i] ?? OTRA);
const estaEn = (posicion: number, tramo?: Tramo): boolean =>
  tramo !== undefined && posicion >= tramo[0] && posicion <= tramo[1];

function lider(estado: Estado): readonly Solido[] {
  const { previa, compara = false, siguiente = false, todos = false, viajan, largo } = estado;
  return [
    tabla('lider'),
    tarjeta(
      'nombre-lider',
      'lider',
      [NOMBRE.x, 0, FILA.lider],
      { renglones: ['líder'], cuerpo: CUERPO, ancho: NOMBRE.ancho, fondo: 2.3, letra: 'interfaz' },
      { luz: todos ? 1 : 0 },
    ),
    ...delLider(largo).map((mandato, i) => {
      const posicion = i + 1;
      const seNombra = (compara && posicion === previa) || (siguiente && posicion === previa + 1);
      return caja(
        `lider-${String(posicion)}`,
        'lider',
        [enX(posicion), SUELO, FILA.lider],
        [LADO, alto(mandato), LADO],
        'aluminio',
        {
          ...DEL_LIDER,
          luz: seNombra || todos ? 1 : estaEn(posicion, viajan) ? 0.4 : 0,
          impresos: [letra(String(mandato), CUERPO)],
        },
      );
    }),
  ];
}

/** El tope que baja por las posiciones del líder. Las que ya ha probado se quedan en oro. */
function anterior(estado: Estado): readonly Solido[] {
  const { previa, probadas, con, compara = false, copiado, mandaElOtro } = estado;
  // Si «d» cree que manda, el que pregunta es él. Y antes de la 1 no hay ninguna por la que preguntar.
  const pregunta = mandaElOtro === undefined && previa > 0 ? con : [];
  // El atril llega hasta el 0 solo cuando el tope ha bajado hasta ahí.
  const [izquierda, derecha] = [enX(Math.min(previa, 1)) - PASO / 2, enX(POSICIONES) + PASO / 2];
  return [
    caja(
      'atril',
      'lider/previa',
      [(izquierda + derecha) / 2, 0, REGLA.z - 0.3],
      [derecha - izquierda, REGLA.y - 0.15, 0.9],
      'carton',
    ),
    ...Array.from({ length: POSICIONES }, (_, i) => {
      const posicion = i + 1;
      const probada = probadas?.includes(posicion) ?? (posicion > previa && posicion <= PRIMERA_PRUEBA);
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
      luz: pregunta.length === 0 && previa > 0 ? 0 : 1,
      impresos: [letra(String(previa), CUERPO)],
    }),
    ...pregunta.flatMap((quien) => {
      const suya = estaEn(previa, copiado[quien])
        ? delLider(previa).at(-1)
        : registroDe(quien, estado)[previa - 1];
      return flecha(
        `pregunta-${quien}`,
        'lider/previa',
        [alLado(previa), REGLA.y + 0.3, REGLA.z + 1],
        [alLado(previa), SUELO + (suya === undefined ? 0.1 : alto(suya)), FILA[quien] - LADO / 2 + 0.1],
        { arco: quien === 'corto' ? 1.2 : 1.8, radio: 0.12, tendida: compara, material: 'oro' },
        DEL_ORO,
      );
    }),
  ];
}

/** Lo que el líder apunta de cada seguidor: la posición de la primera entrada que le va a mandar. */
function siguientes({ con, previa, siguiente = false, copiado, mandaElOtro }: Estado): readonly Solido[] {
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
      const [, hasta] = copiado[quien] ?? [0, 0];
      const hablaConEl = con.includes(quien) && mandaElOtro === undefined;
      const suya = hasta > 0 ? hasta + 1 : hablaConEl ? previa + 1 : PRIMERA_PRUEBA + 1;
      return caja(
        `siguiente-${quien}`,
        'lider/siguiente',
        [LIBRETA.x, SUELO, FILA[quien]],
        [3, 0.7, LADO],
        'oro',
        {
          ...DEL_ORO,
          luz: siguiente && (hablaConEl || con.length === 0) ? 1 : 0,
          impresos: [letra(String(suya), CUERPO)],
        },
      );
    }),
  ];
}

/** De qué pieza es cada entrada de un seguidor. Las que no tienen pieza propia son de su registro. */
function piezaDe(quien: Seguidor, posicion: number, suyo = SUYOS[quien]): string {
  if (posicion > ONCE) return quien;
  if (quien === 'corto' && posicion > suyo.length) return 'corto/hueco';
  if (quien === 'otra-historia' && posicion > coinciden(quien)) return 'otra-historia/borra';
  if (quien === 'de-mas' && posicion === ONCE) return 'de-mas/ultima';
  return quien;
}

function seguidor(quien: Seguidor, estado: Estado): readonly Solido[] {
  const { con, previa, contesta, compara = false, copiado, viajan, largo } = estado;
  const { recogido = false, todos = false, apagado, mandaElOtro, pierde } = estado;
  const suyo = registroDe(quien, estado);
  const z = FILA[quien];
  const iguales = coinciden(quien, suyo);
  const tramo = copiado[quien];
  const hablaConEl = con.includes(quien);
  const estaApagado = apagado === quien;
  const creeQueManda = quien === 'de-mas' && mandaElOtro !== undefined;
  const enPrueba = (posicion: number): boolean => hablaConEl && compara && posicion === previa;

  const suyas = suyo.flatMap((mandato, i) => {
    const posicion = i + 1;
    const choca = posicion > iguales;
    const caida = tramo !== undefined && posicion >= tramo[0];
    if (caida && recogido) return [];
    return [
      caja(
        `${quien}-${String(posicion)}`,
        piezaDe(quien, posicion),
        caida ? [enX(posicion), 0, z + CAIDO.a] : [enX(posicion), SUELO, z],
        caida ? [LADO, 0.25, CAIDO.fondo] : [LADO, alto(mandato), LADO],
        estaApagado ? 'carton' : creeQueManda ? 'aluminio' : choca ? 'cobre' : 'papel',
        {
          ...DEL_SEGUIDOR,
          // Más claro que el cobre: en el suyo, según diera la luz, unos números salían negros y otros blancos.
          ...(choca && !creeQueManda && { tono: 0.3 }),
          ...(estaApagado && { tono: -0.25 }),
          luz: enPrueba(posicion) ? 1 : todos || (hablaConEl && !compara && contesta === 'no') ? 0.35 : 0,
          impresos: [letra(String(mandato), CUERPO)],
        },
      ),
    ];
  });

  // Lo que le falta para llegar hasta donde llega el líder: un cajón vacío, con un sitio para cada entrada.
  const faltan = ONCE - suyo.length;
  const huecos =
    faltan <= 0
      ? []
      : [
          caja(
            'cajon',
            piezaDe(quien, ONCE),
            [(enX(suyo.length + 1) + enX(ONCE)) / 2, SUELO, z],
            [faltan * PASO - 0.05, 0.06, LADO + 0.2],
            'resina',
            DEL_SEGUIDOR,
          ),
          ...Array.from({ length: faltan }, (_, i) => {
            const posicion = suyo.length + 1 + i;
            return caja(
              `hueco-${String(posicion)}`,
              piezaDe(quien, posicion, suyo),
              [enX(posicion), SUELO + 0.06, z],
              [LADO, 0.06, LADO],
              'vidrio',
              { ...DEL_SEGUIDOR, luz: enPrueba(posicion) ? 1 : 0 },
            );
          }),
        ];

  // Esperan dentro del bloque del líder del que son copia, y al mandarlas salen de él. Un hilo dice de cuál.
  const copias = delLider(largo).flatMap((mandato, i) => {
    const posicion = i + 1;
    if (posicion <= iguales) return [];
    const llego = estaEn(posicion, tramo);
    const seCae = llego && quien === 'corto' && pierde !== undefined && posicion >= pierde;
    const [x, encima] = [alLado(posicion), SUELO + alto(mandato)];
    // La que perdería «b» se queda tumbada en su sitio: delante de su registro la taparían los bloques de «f».
    const donde: V3 = [enX(posicion), SUELO + 0.08, llego ? (seCae ? z - 0.45 : z) : FILA.lider];
    const mide: V3 = seCae
      ? [LADO, 0.25, CAIDO.fondo]
      : llego
        ? [LADO, alto(mandato), LADO]
        : [LADO * 0.8, alto(mandato) * 0.8, LADO * 0.8];
    return [
      ...(hablaConEl && llego && estaEn(posicion, viajan)
        ? flecha(
            `viene-${quien}-${String(posicion)}`,
            piezaDe(quien, posicion, suyo),
            [x, encima, FILA.lider + LADO / 2 - 0.1],
            [x, encima, z - LADO / 2 + 0.1],
            { arco: quien === 'corto' ? 0.5 : 1.2, radio: 0.07, material: 'aluminio' },
            { ...DEL_SEGUIDOR, luz: 0.7 },
          )
        : []),
      caja(
        `copia-${quien}-${String(posicion)}`,
        llego ? piezaDe(quien, posicion, suyo) : 'lider',
        donde,
        mide,
        'aluminio',
        llego
          ? {
              ...DEL_SEGUIDOR,
              ...(seCae && { giro: [0, -14, 0] as const }),
              luz: seCae || estaEn(posicion, viajan) ? 0.8 : todos ? 0.35 : 0,
              impresos: [letra(String(mandato), CUERPO)],
            }
          : DEL_LIDER,
      ),
    ];
  });

  // El nombre y, al lado, lo que contesta. A «d», cuando cree que manda, le contestan a él.
  const mitad = (NOMBRE.ancho - 0.2) / 2;
  const rotulo = (id: string, texto: string, lado: -1 | 1, luz: number): Solido =>
    tarjeta(
      id,
      quien,
      [NOMBRE.x + (lado * NOMBRE.ancho) / 4, 0, z],
      {
        renglones: [texto],
        cuerpo: CUERPO,
        ancho: mitad,
        fondo: 2.3,
        letra: 'interfaz',
        ...(estaApagado && { material: 'carton' as const }),
      },
      { luz },
    );
  return [
    tabla(quien),
    rotulo(
      `nombre-${quien}`,
      suyo.length === 0 ? NUEVA : EN_LA_FIGURA[quien],
      -1,
      (hablaConEl && !estaApagado) || creeQueManda ? 1 : 0,
    ),
    ...(hablaConEl && contesta !== undefined
      ? [rotulo(`respuesta-${quien}`, contesta, 1, contesta === 'sí' ? 1 : 0.3)]
      : []),
    ...suyas,
    ...huecos,
    ...copias,
  ];
}

/** «d» manda con un 7: primero al otro lado de un corte, y después a un líder que va por el 8. */
function elOtroLider({ mandaElOtro }: Estado): readonly Solido[] {
  if (mandaElOtro === undefined) return [];
  if (mandaElOtro === 'sin red')
    return [
      caja('corte', 'de-mas', [0, 0, CORTE.z], [POSICIONES * PASO + 0.5, 0.7, CORTE.fondo], 'laca', {
        luz: 0,
        // Junto a las tres primeras, que son las más bajas: más a la derecha lo taparían los bloques de «d».
        impresos: [letra('sin red', CUERPO, [enX(2), 0], { letra: 'interfaz' })],
      }),
    ];
  const x = alLado(POSICIONES);
  return flecha(
    'latido-del-siete',
    'de-mas',
    [x, SUELO + alto(7), FILA['de-mas'] - LADO / 2 + 0.1],
    [alLado(ONCE), SUELO + alto(8), FILA.lider + LADO / 2 - 0.1],
    { arco: 1.8, radio: 0.12, material: 'aluminio' },
    { ...DEL_SEGUIDOR, luz: 1 },
  );
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...lider(estado),
  ...anterior(estado),
  ...siguientes(estado),
  ...NOMBRES.flatMap((quien) => seguidor(quien, estado)),
  ...elOtroLider(estado),
];

const MIRAR = { grados: -8, altura: 52 } as const;
/** La misma en todos los pasos, y con sitio para lo que se cae: si no, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(reparado('de-mas')), MIRAR);

export function montaje(estado: Estado): Montaje {
  return { ...conCamara(solidosDe(estado), MIRAR), pose: POSE };
}
