/**
 * Un embudo, de detrás adelante. Al fondo está la llamada. Después, las cuatro que se llaman igual, cada una en el
 * espacio en el que se ha encontrado. Delante de cada una se ve cómo le llega el argumento: si puede recibirlo, su ficha
 * está en alto, sobre tantas placas como buena es la manera de llegar, y si no, tirada en la mesa con el motivo. En la
 * última fila cae la que gana. A su lado están las preguntas que se hacen por orden si hay empate, y la que se hace
 * cuando ya está elegida.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { COLUMNAS, LA_DEL_PAPEL, PLACAS, SITUACIONES } from './situaciones.ts';
import type { Argumento, Candidata, Columna, Cual, Desempate, Situacion } from './situaciones.ts';

type Hasta = 0 | 1 | 2 | 3 | 4;

export interface Estado extends Situacion {
  /** Cuántas de las cuatro se han buscado ya, y de cuántas se sabe si pueden, en el orden de `COLUMNAS`. */
  readonly reunidas: Hasta;
  readonly juzgadas: Hasta;
  /** Cuántos desempates se han preguntado. */
  readonly preguntados: 0 | 1 | 2 | 3;
  readonly elegida: boolean;
  /** Si ya se ha mirado que la elegida se pueda usar. */
  readonly mirada: boolean;
  readonly mira?: string;
}

type Avance = Pick<Estado, 'reunidas' | 'juzgadas' | 'preguntados' | 'elegida' | 'mirada'>;
const NADA: Avance = { reunidas: 0, juzgadas: 0, preguntados: 0, elegida: false, mirada: false };
const reunidas = (cuantas: Hasta): Avance => ({ ...NADA, reunidas: cuantas });
const juzgadas = (cuantas: Hasta, preguntados: Estado['preguntados'] = 0): Avance => ({
  ...NADA,
  reunidas: 4,
  juzgadas: cuantas,
  preguntados,
});
const elegida = (preguntados: Estado['preguntados'] = 0): Avance => ({
  ...juzgadas(4, preguntados),
  elegida: true,
});
const FIN: Avance = { ...elegida(), mirada: true };

export const REPOSO: Estado = { ...LA_DEL_PAPEL, ...elegida() };

type Paso = readonly [mira: string, avance: Avance];
const pasos = (cual: Cual, ...suyos: readonly Paso[]): readonly Estado[] =>
  suyos.map(([mira, avance]) => ({ ...SITUACIONES[cual], ...avance, mira }));

export const estadoDelPaso = pasosDe<Estado>({
  'una-carta': pasos(
    'una-carta',
    ['llamada', NADA],
    ['candidatas/numero', reunidas(1)],
    ['candidatas/texto', reunidas(2)],
    ['candidatas/carta', reunidas(3)],
    ['candidatas/copias', reunidas(4)],
    ['viables/numero', juzgadas(1)],
    ['viables/texto', juzgadas(2)],
    ['viables/carta', juzgadas(3)],
    ['viables/copias', juzgadas(4)],
    ['mejor', elegida()],
    ['despues', FIN],
  ),
  'con-copias': pasos(
    'con-copias',
    ['llamada', NADA],
    ['candidatas/copias', reunidas(4)],
    ['viables/carta', juzgadas(3)],
    ['viables/copias', juzgadas(4)],
    ['mejor', elegida()],
  ),
  'con-un-siete': pasos(
    'con-un-siete',
    ['llamada', NADA],
    ['candidatas/numero', reunidas(2)],
    ['candidatas/carta', reunidas(4)],
    ['viables/numero', juzgadas(4)],
    ['mejor', elegida()],
  ),
  'con-un-texto': pasos(
    'con-un-texto',
    ['llamada', reunidas(4)],
    ['viables/numero', juzgadas(1)],
    ['viables/texto', juzgadas(4)],
    ['mejor', elegida()],
  ),
  'con-un-bool': pasos(
    'con-un-bool',
    ['candidatas/numero', reunidas(4)],
    ['viables/numero', juzgadas(1)],
    ['viables/texto', juzgadas(4)],
    ['mejor', elegida()],
  ),
  'la-de-fuera': pasos(
    'la-de-fuera',
    ['llamada', NADA],
    ['candidatas/carta', reunidas(4)],
    ['viables/numero', juzgadas(4)],
    ['mejor', elegida()],
  ),
  'con-explicit': pasos(
    'con-explicit',
    ['llamada', reunidas(4)],
    ['viables/numero', juzgadas(4)],
    ['mejor', elegida()],
  ),
  'un-valor-por-defecto': pasos(
    'un-valor-por-defecto',
    ['candidatas/copias', reunidas(4)],
    ['viables/copias', juzgadas(4)],
    ['empate', juzgadas(4, 3)],
    ['mejor', elegida(3)],
  ),
  'cada-una-gana-en-uno': pasos(
    'cada-una-gana-en-uno',
    ['llamada', NADA],
    ['candidatas/numero', reunidas(4)],
    ['viables/numero', juzgadas(3)],
    ['viables/copias', juzgadas(4)],
    ['mejor', elegida()],
  ),
  'nadie-puede': pasos(
    'nadie-puede',
    ['llamada', NADA],
    ['candidatas/copias', reunidas(4)],
    ['viables/carta', juzgadas(3)],
    ['viables/copias', juzgadas(4)],
    ['mejor', elegida()],
  ),
  'la-mejor-borrada': pasos(
    'la-mejor-borrada',
    ['candidatas/carta', reunidas(4)],
    ['viables/carta', juzgadas(4)],
    ['mejor', elegida()],
    ['despues', FIN],
  ),
  'una-plantilla-que-empata': pasos(
    'una-plantilla-que-empata',
    ['candidatas/texto', reunidas(4)],
    ['viables/texto', juzgadas(4)],
    ['empate/corriente', juzgadas(4, 1)],
    ['mejor', elegida(1)],
  ),
  'una-plantilla-que-gana': pasos(
    'una-plantilla-que-gana',
    ['candidatas/texto', reunidas(4)],
    ['viables/texto', juzgadas(2)],
    ['viables/carta', juzgadas(4)],
    ['mejor', elegida()],
  ),
  'una-postal': pasos(
    'una-postal',
    ['llamada', NADA],
    ['candidatas/texto', reunidas(4)],
    ['viables/texto', juzgadas(2)],
    ['viables/carta', juzgadas(4)],
    ['mejor', elegida()],
  ),
  'dos-plantillas': pasos(
    'dos-plantillas',
    ['llamada', NADA],
    ['candidatas/numero', reunidas(4)],
    ['viables/numero', juzgadas(1)],
    ['viables/texto', juzgadas(4)],
    ['empate/corriente', juzgadas(4, 1)],
    ['empate/particular', juzgadas(4, 2)],
    ['mejor', elegida(2)],
  ),
  'la-que-exige-mas': pasos(
    'la-que-exige-mas',
    ['candidatas/numero', reunidas(4)],
    ['viables/numero', juzgadas(1)],
    ['viables/texto', juzgadas(4)],
    ['empate/particular', juzgadas(4, 2)],
    ['empate/exigente', juzgadas(4, 3)],
    ['mejor', elegida(3)],
  ),
  'la-que-no-cumple': pasos(
    'la-que-no-cumple',
    ['llamada', NADA],
    ['candidatas/numero', reunidas(1)],
    ['viables/texto', juzgadas(4)],
    ['mejor', elegida()],
  ),
  'una-plantilla-que-no-entra': pasos(
    'una-plantilla-que-no-entra',
    ['candidatas/numero', reunidas(1)],
    ['candidatas/texto', reunidas(2)],
    ['viables/carta', juzgadas(4)],
    ['mejor', elegida()],
  ),
  'una-letra': pasos(
    'una-letra',
    ['llamada', reunidas(4)],
    ['viables/numero', juzgadas(1)],
    ['viables/texto', juzgadas(4)],
    ['mejor', elegida()],
  ),
  'un-long': pasos(
    'un-long',
    ['llamada', reunidas(4)],
    ['viables/numero', juzgadas(1)],
    ['viables/texto', juzgadas(4)],
    ['empate', juzgadas(4, 3)],
    ['mejor', elegida(3)],
  ),
  'con-puntos-suspensivos': pasos(
    'con-puntos-suspensivos',
    ['candidatas/texto', reunidas(4)],
    ['viables/texto', juzgadas(2)],
    ['viables/numero', juzgadas(4)],
    ['mejor', elegida()],
  ),
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const CUERPO = 1.22;
const HONDO = 3.3;
/** Las de la lista quedan más lejos, y con la letra del mismo tamaño no se leerían en un teléfono. */
const CANDIDATA = { cuerpo: 1.38, hondo: 3.6 } as const;
/** Al tocar la fila entera se ven las cuatro a la vez, y con esta letra se leen en un teléfono de 390 píxeles. */
const VIABLE = { cuerpo: 1.4, hondo: 3.65 } as const;
/** Lo que baja de un renglón al siguiente, por cada unidad de cuerpo. */
const RENGLON = 1.19;
/** Un renglón de más atrás se ve más pequeño. Con esto los dos miden lo mismo, y el libro los enseña a la vez. */
const PARES = 0.025;
/** Las cuatro columnas: las dos del espacio global a la izquierda y las dos de `correo` a la derecha. */
const X: Readonly<Record<Columna, number>> = { texto: -15.8, numero: -5.2, carta: 5.3, copias: 16 };
const ANCHO: Readonly<Record<Columna, number>> = { texto: 10.6, numero: 10, carta: 10.2, copias: 10.4 };
/** De detrás adelante. */
const Z = { llamada: -10.6, candidatas: -6.3, espacio: -3.7, viables: 1.5, mejor: 6.6 } as const;

const SUBE: Mas = { aparte: [0, 1.2, 0], turno: 0.3 };
const luzDe = (mira: string | undefined, ...piezas: readonly string[]): number =>
  mira !== undefined && piezas.includes(mira) ? 1 : 0;

interface Ficha {
  readonly en: V3;
  readonly renglones: readonly string[];
  readonly ancho: number;
  readonly alto?: number;
  readonly hondo?: number;
  readonly material?: Material;
  readonly cuerpo?: number;
  readonly letra?: 'codigo' | 'interfaz';
  readonly tinta?: 'claro';
}
function ficha(id: string, pieza: string, que: Ficha, mas: Mas = {}): Solido {
  const { en, renglones, ancho, alto = 0.6, material = 'papel', cuerpo = CUERPO, tinta } = que;
  const hondo = que.hondo ?? (renglones.length === 1 ? 2.5 : HONDO);
  return caja(id, pieza, en, [ancho, alto, hondo], material, {
    impresos: renglones.map((texto, i) => {
      const baja = (i - (renglones.length - 1) / 2) * RENGLON * cuerpo;
      return letra(texto, cuerpo * (1 - PARES * baja), [0, baja], {
        letra: que.letra ?? 'codigo',
        ...(tinta !== undefined && { tinta }),
      });
    }),
    ...SUBE,
    ...mas,
  });
}
/** Lo que todavía no se sabe deja solo su huella. */
const huella = (id: string, pieza: string, en: V3, ancho: number): Solido =>
  caja(id, pieza, en, [ancho, 0.05, HONDO], 'papel', SUBE);

function laLlamada({ llamada, mira }: Estado): readonly Solido[] {
  return [
    caja('suelo-llamada', 'llamada', [0, 0, Z.llamada], [14, SUELO, 2.9], 'carton'),
    ficha(
      'llamada',
      'llamada',
      { en: [0, SUELO, Z.llamada], renglones: [llamada], ancho: 12.6, alto: 0.9, cuerpo: 1.52 },
      { luz: luzDe(mira, 'llamada') },
    ),
  ];
}

/** Las cuatro, cada una en el espacio en el que está, y el hilo que ha llegado hasta la que se ha encontrado. */
function lasCandidatas({ candidatas, reunidas: cuantas, mira }: Estado): readonly Solido[] {
  const fondo = 6;
  // El rótulo va entre las dos, para que no le pasen por encima los hilos que bajan de cada una.
  const espacio = (
    id: 'global' | 'correo',
    x: number,
    dice: string,
    tipo: 'codigo' | 'interfaz',
  ): readonly Solido[] => [
    caja(
      `suelo-${id}`,
      'candidatas',
      [x, 0, Z.candidatas - CANDIDATA.hondo / 2 - 0.3 + fondo / 2],
      [21.2, SUELO, fondo],
      'carton',
      { tono: id === 'global' ? 0 : -0.15, luz: luzDe(mira, 'candidatas') * 0.5 },
    ),
    caja(`espacio-${id}`, 'candidatas', [x, SUELO, Z.espacio], [9, 0.1, 1.7], 'carton', {
      tono: 0.3,
      impresos: [letra(dice, 1.28, [0, 0], { letra: tipo })],
      ...SUBE,
    }),
  ];
  return [
    ...espacio('global', -10.7, 'espacio global', 'interfaz'),
    ...espacio('correo', 10.7, 'correo', 'codigo'),
    ...COLUMNAS.flatMap((id, i) => {
      const pieza = `candidatas/${id}`;
      const { firma, entra } = candidatas[id];
      const luz = luzDe(mira, pieza, 'candidatas');
      const en: V3 = [X[id], SUELO, Z.candidatas];
      const vista = cuantas > i;
      return [
        !vista
          ? huella(`candidata-${id}`, pieza, en, ANCHO[id])
          : ficha(
              `candidata-${id}`,
              pieza,
              {
                en,
                renglones: firma,
                ancho: ANCHO[id],
                ...CANDIDATA,
                ...(!entra && { alto: 0.2, material: 'carton' }),
              },
              { luz: luz * (entra ? 1 : 0.4), ...(!entra && { tono: -0.45 }) },
            ),
        ...flecha(
          `llega-a-${id}`,
          pieza,
          [Math.sign(X[id]) * (Math.abs(X[id]) > 10 ? 5.4 : 2.4), SUELO + 0.9, Z.llamada + 1.1],
          [X[id], SUELO + 0.6, Z.candidatas - CANDIDATA.hondo / 2 + 0.1],
          { tendida: vista && entra, arco: 0.8 },
          { ...SUBE, luz },
        ),
      ];
    }),
  ];
}

const PLACA = 0.5;
const ENCIMA = 0.3;
const esMotivo = (recibe: Candidata['recibe']): recibe is readonly [string, string] =>
  typeof recibe[0] === 'string';
const altoDe = ({ manera, conAlgoMas }: Argumento): number =>
  PLACAS[manera] * PLACA - (conAlgoMas === true ? PLACA / 2 : 0);

/** Un montón de placas y, encima, la ficha que dice qué hay que hacer. */
function monton(
  id: string,
  columna: Columna,
  argumento: Argumento,
  [x, ancho]: readonly [number, number],
  mira: string | undefined,
): readonly Solido[] {
  const { dice, manera, conAlgoMas } = argumento;
  const cuantas = PLACAS[manera];
  return [
    ...Array.from({ length: cuantas }, (_, i) =>
      caja(
        `placa-${id}-${String(i)}`,
        'placas',
        [x, SUELO + i * PLACA, Z.viables],
        [ancho, i === cuantas - 1 && conAlgoMas === true ? PLACA / 2 : PLACA, VIABLE.hondo],
        'carton',
        { ...SUBE, tono: i % 2 === 0 ? 0.35 : -0.35, luz: luzDe(mira, 'placas') },
      ),
    ),
    ficha(
      `llega-${id}`,
      `viables/${columna}`,
      {
        en: [x, SUELO + altoDe(argumento), Z.viables],
        renglones: dice,
        ancho,
        alto: ENCIMA,
        letra: 'interfaz',
        ...VIABLE,
      },
      { luz: luzDe(mira, `viables/${columna}`, 'viables') },
    ),
  ];
}

/** Delante de cada candidata, cómo le llega lo que se le da. La que no puede se queda en la mesa, con el motivo. */
function lasViables({ candidatas, reunidas: buscadas, juzgadas: cuantas, mira }: Estado): readonly Solido[] {
  return COLUMNAS.flatMap((id, i) => {
    const pieza = `viables/${id}`;
    const { entra, recibe } = candidatas[id];
    // De la que no ha entrado en la lista se sabe desde que se busca.
    const sabida = (entra ? cuantas : buscadas) > i;
    const x = X[id];
    const puede = sabida && !esMotivo(recibe);
    const suelo = caja(
      `suelo-viable-${id}`,
      'viables',
      [x, 0, Z.viables],
      [ANCHO[id], puede ? SUELO : 0.06, VIABLE.hondo + 0.5],
      'carton',
      { tono: 0.15, luz: luzDe(mira, 'viables') * 0.5 },
    );
    const alto = esMotivo(recibe) ? 0 : altoDe(recibe[0]);
    const hilo = flecha(
      `pasa-${id}`,
      pieza,
      [x, SUELO + 0.6, Z.candidatas + CANDIDATA.hondo / 2 - 0.1],
      [x, SUELO + alto + ENCIMA, Z.viables - VIABLE.hondo / 2 + 0.1],
      { tendida: puede, arco: 0.6 },
      { ...SUBE, luz: luzDe(mira, pieza) },
    );
    if (!sabida) return [suelo, huella(`llega-${id}`, pieza, [x, 0.06, Z.viables], 9.6), ...hilo];
    if (esMotivo(recibe))
      return [
        suelo,
        ficha(
          `llega-${id}`,
          pieza,
          {
            en: [x, 0.06, Z.viables],
            renglones: recibe,
            ancho: 9.6,
            alto: 0.3,
            material: 'carton',
            letra: 'interfaz',
            ...VIABLE,
          },
          {
            ...(entra && { giro: [0, x < 0 ? 6 : -6, 0] }),
            tono: entra ? -0.4 : -0.2,
            luz: luzDe(mira, pieza, 'viables') * 0.6,
          },
        ),
        ...hilo,
      ];
    const [uno, otro] = recibe;
    const medio = (ANCHO[id] - 0.2) / 2;
    return [
      suelo,
      ...(otro === undefined
        ? monton(id, id, uno, [x, ANCHO[id] - 0.2], mira)
        : [
            ...monton(id, id, uno, [x - medio / 2 - 0.05, medio - 0.1], mira),
            ...monton(`${id}-2`, id, otro, [x + medio / 2 + 0.05, medio - 0.1], mira),
          ]),
      ...hilo,
    ];
  });
}

const DESEMPATES = [
  { id: 'corriente', renglones: ['1 función', 'corriente'], x: -17.6, ancho: 7.4 },
  { id: 'particular', renglones: ['2 la más', 'particular'], x: -9.8, ancho: 7.6 },
  { id: 'exigente', renglones: ['3 la que', 'más exige'], x: -2.1, ancho: 7.2 },
] as const satisfies readonly {
  readonly id: Desempate;
  readonly renglones: readonly [string, string];
  readonly x: number;
  readonly ancho: number;
}[];
const ELEGIDA = { x: 8, ancho: 11.8 } as const;
const DESPUES = { x: 17.9, ancho: 7.2 } as const;
const FILA = HONDO + 0.7;

/** Las preguntas que se hacen si hay empate. La que no decide se tumba, y la que decide se queda en alto. */
function losDesempates({ preguntados, decide, elegida: ya, mira }: Estado): readonly Solido[] {
  return [
    caja('suelo-empate', 'empate', [-9.95, 0, Z.mejor], [23.1, SUELO, FILA], 'carton', {
      luz: luzDe(mira, 'empate') * 0.5,
    }),
    ...DESEMPATES.flatMap(({ id, renglones, x, ancho }, i) => {
      const pieza = `empate/${id}`;
      const preguntado = preguntados > i;
      const este = preguntado && decide === id;
      const alto = este ? 1.7 : preguntado ? 0.15 : 0.7;
      return [
        ficha(
          `desempate-${id}`,
          pieza,
          {
            en: [x, SUELO, Z.mejor],
            renglones,
            ancho,
            alto,
            letra: 'interfaz',
            ...(preguntado && !este && { material: 'carton' }),
          },
          { luz: luzDe(mira, pieza), ...(preguntado && !este && { tono: -0.45 }) },
        ),
        ...flecha(
          `decide-${id}`,
          pieza,
          [x + ancho / 2 - 0.4, SUELO + alto, Z.mejor - 1.3],
          [ELEGIDA.x - ELEGIDA.ancho / 2 + 0.5, SUELO + (ya ? 1.4 : 0.05), Z.mejor - 1.3],
          { tendida: este, arco: 1.2 },
          SUBE,
        ),
      ];
    }),
  ];
}

/** Del pie de un montón. Desde lo alto, el hilo taparía lo que dicen las fichas de al lado. */
const salidaDe = (id: Columna): V3 => [X[id], SUELO + 0.25, Z.viables + VIABLE.hondo / 2];
/** Adónde llega cada una, para que dos a la vez no se crucen. */
const LLEGADA: Readonly<Record<Columna, number>> = { texto: -4, numero: -2, carta: 0, copias: 3.5 };

function laMejor(estado: Estado): readonly Solido[] {
  const { llegan, dice, elegida: ya, mirada, prohibida = false, mira } = estado;
  const gana = llegan.length === 1;
  const alto = ya && gana ? 1.4 : 0.5;
  const pregunta: readonly [string, string] = !mirada
    ? ['¿se puede', 'usar?']
    : prohibida
      ? ['no: está', 'borrada']
      : ['sí, se', 'puede usar'];
  return [
    caja('suelo-mejor', 'mejor', [ELEGIDA.x, 0, Z.mejor], [ELEGIDA.ancho + 0.6, SUELO, FILA], 'carton'),
    !ya
      ? huella('mejor', 'mejor', [ELEGIDA.x, SUELO, Z.mejor], ELEGIDA.ancho)
      : ficha(
          'mejor',
          'mejor',
          {
            en: [ELEGIDA.x, SUELO, Z.mejor],
            renglones: dice,
            ancho: ELEGIDA.ancho,
            alto,
            material: gana ? 'laca' : 'papel',
            letra: gana ? 'codigo' : 'interfaz',
            ...(gana && { tinta: 'claro' }),
          },
          { luz: luzDe(mira, 'mejor') },
        ),
    ...COLUMNAS.flatMap((id) =>
      flecha(
        `gana-${id}`,
        'mejor',
        salidaDe(id),
        [ELEGIDA.x + LLEGADA[id], SUELO + alto, Z.mejor - HONDO / 2 + 0.15],
        { tendida: ya && llegan.includes(id), arco: 0.5 },
        { ...SUBE, luz: luzDe(mira, 'mejor') },
      ),
    ),
    caja('suelo-despues', 'despues', [DESPUES.x, 0, Z.mejor], [DESPUES.ancho + 0.6, SUELO, FILA], 'carton'),
    ficha(
      'despues',
      'despues',
      {
        en: [DESPUES.x, SUELO, Z.mejor],
        renglones: pregunta,
        ancho: DESPUES.ancho,
        alto: mirada ? 0.9 : 0.5,
        letra: 'interfaz',
      },
      { luz: luzDe(mira, 'despues') },
    ),
    ...flecha(
      'se-mira',
      'despues',
      [ELEGIDA.x + ELEGIDA.ancho / 2 - 0.5, SUELO + alto, Z.mejor - 1.3],
      [DESPUES.x - DESPUES.ancho / 2 + 0.5, SUELO + 0.9, Z.mejor - 1.3],
      { tendida: mirada, arco: 0.8 },
      SUBE,
    ),
  ];
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...laLlamada(estado),
  ...lasCandidatas(estado),
  ...lasViables(estado),
  ...losDesempates(estado),
  ...laMejor(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(solidos(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidos(estado) });
