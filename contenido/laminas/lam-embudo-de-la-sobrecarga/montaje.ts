/**
 * Un embudo, de detrás adelante. Al fondo está la llamada. Después, las cuatro que se llaman igual, cada una en el
 * espacio en el que se ha encontrado, y las que no pueden recibir una carta se quedan a los lados, torcidas y con su
 * motivo. Por el centro pasan dos, y delante queda una. En la última fila están también las preguntas que hacen falta si
 * hay empate, por orden, y la que se hace cuando ya está elegida.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Cuántos pasos de los ocho se han dado: la llamada, cuatro candidatas, dos viables y la mejor. */
  readonly van: number;
  readonly mira?: string;
}

const [LLAMADA, NUMERO, TEXTO, CARTA, COPIAS, PUEDE_NUMERO, PUEDE_CARTA, MEJOR] = [
  1, 2, 3, 4, 5, 6, 7, 8,
] as const;

export const REPOSO: Estado = { van: MEJOR };
export const estadoDelPaso = pasosDe<Estado>({
  'una-carta': [
    { van: LLAMADA, mira: 'llamada' },
    { van: NUMERO, mira: 'candidatas/numero' },
    { van: TEXTO, mira: 'candidatas/texto' },
    { van: CARTA, mira: 'candidatas/carta' },
    { van: COPIAS, mira: 'candidatas/copias' },
    { van: PUEDE_NUMERO, mira: 'viables/numero' },
    { van: PUEDE_CARTA, mira: 'viables/carta' },
    { van: MEJOR, mira: 'mejor' },
  ],
  'si-hay-empate': [
    { van: MEJOR, mira: 'empate/corriente' },
    { van: MEJOR, mira: 'empate/particular' },
    { van: MEJOR, mira: 'empate/exigente' },
    { van: MEJOR, mira: 'despues' },
  ],
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const CUERPO = 1.2;
const RENGLON = 1.45;
const HONDO = 3.3;
/** Un renglón de más atrás se ve más pequeño. Con esto los dos miden lo mismo, y el libro los enseña a la vez. */
const PARES = 0.025;
/** Las cuatro columnas. Las dos que pasan están en medio. */
const X = { texto: -15.8, numero: -5.1, carta: 5.3, copias: 16.1 } as const;
/** De detrás adelante. */
const Z = { llamada: -9.4, candidatas: -5.4, espacio: -2.8, viables: 1, mejor: 5.4 } as const;

const SUBE: Mas = { aparte: [0, 1.2, 0], turno: 0.3 };

interface Ficha {
  readonly en: readonly [x: number, z: number];
  readonly renglones: readonly string[];
  readonly ancho: number;
  readonly alto?: number;
  readonly material?: Material;
  readonly cuerpo?: number;
  readonly letra?: 'codigo' | 'interfaz';
  readonly tinta?: 'claro';
  /** Lo que todavía no se ha encontrado deja solo su huella. */
  readonly hay?: boolean;
}
function ficha(id: string, pieza: string, que: Ficha, mas: Mas = {}): Solido {
  const { en, renglones, ancho, alto = 0.6, material = 'papel', cuerpo = CUERPO, hay = true, tinta } = que;
  return caja(
    id,
    pieza,
    [en[0], SUELO, en[1]],
    [ancho, hay ? alto : 0.05, renglones.length > 1 ? HONDO : 2.1],
    hay ? material : 'papel',
    {
      impresos: hay
        ? renglones.map((texto, i) => {
            const baja = (i - (renglones.length - 1) / 2) * RENGLON;
            return letra(texto, cuerpo * (1 - PARES * baja), [0, baja], {
              letra: que.letra ?? 'codigo',
              ...(tinta !== undefined && { tinta }),
            });
          })
        : [],
      ...SUBE,
      ...mas,
    },
  );
}

function llamada({ mira }: Estado): readonly Solido[] {
  return [
    caja('suelo-llamada', 'llamada', [0, 0, Z.llamada], [14, SUELO, 2.7], 'carton'),
    ficha(
      'llamada',
      'llamada',
      { en: [0, Z.llamada], renglones: ['enviar(carta)'], ancho: 12.6, alto: 0.9, cuerpo: 1.35 },
      { luz: mira === 'llamada' ? 1 : 0 },
    ),
  ];
}

const CANDIDATAS = [
  { id: 'texto', renglones: ['enviar(string', 'const&)'], ancho: 10.8, desde: TEXTO },
  { id: 'numero', renglones: ['enviar(int)'], ancho: 9.4, desde: NUMERO },
  { id: 'carta', renglones: ['enviar(Carta', 'const&)'], ancho: 10.2, desde: CARTA },
  { id: 'copias', renglones: ['enviar(Carta', 'const&, int)'], ancho: 10.2, desde: COPIAS },
] as const;

/** Las cuatro, cada una en el espacio en el que está, y el hilo que ha llegado hasta ella. */
function candidatas({ van, mira }: Estado): readonly Solido[] {
  const fondo = 6.2;
  const espacio = (id: 'global' | 'correo', x: number, texto: string, enX: number): readonly Solido[] => [
    caja(
      `suelo-${id}`,
      'candidatas',
      [x, 0, Z.candidatas - HONDO / 2 - 0.4 + fondo / 2],
      [21.4, SUELO, fondo],
      'carton',
      { tono: id === 'global' ? 0 : -0.15 },
    ),
    caja(`espacio-${id}`, 'candidatas', [enX, SUELO, Z.espacio], [10.2, 0.1, 1.7], 'carton', {
      tono: 0.3,
      impresos: [letra(texto, 1.2, [0, 0], { letra: id === 'global' ? 'interfaz' : 'codigo' })],
      ...SUBE,
    }),
  ];
  return [
    ...espacio('global', -10.8, 'espacio global', X.texto),
    ...espacio('correo', 10.8, 'correo', X.copias),
    ...CANDIDATAS.flatMap(({ id, renglones, ancho, desde }) => {
      const pieza = `candidatas/${id}`;
      const luz = mira === pieza ? 1 : 0;
      return [
        ficha(
          `candidata-${id}`,
          pieza,
          { en: [X[id], Z.candidatas], renglones, ancho, hay: van >= desde },
          { luz },
        ),
        ...flecha(
          `llega-a-${id}`,
          pieza,
          [Math.sign(X[id]) * (Math.abs(X[id]) > 10 ? 5.4 : 2.4), SUELO + 0.9, Z.llamada + 1],
          [X[id], SUELO + 0.6, Z.candidatas - HONDO / 2 + 0.1],
          { tendida: van >= desde, arco: 0.8 },
          { ...SUBE, luz: van >= desde ? 0.5 + luz / 2 : 0 },
        ),
      ];
    }),
  ];
}

const VIABLES = [
  { id: 'numero', renglones: ['Carta a int', 'operator int'], ancho: 10, desde: PUEDE_NUMERO },
  { id: 'carta', renglones: ['ya es Carta', 'sin convertir'], ancho: 10.4, desde: PUEDE_CARTA },
] as const;
const FUERA = [
  { id: 'texto', renglones: ['no hay camino', 'a un texto'], gira: 7 },
  { id: 'copias', renglones: ['le falta un', 'argumento'], gira: -7 },
] as const;

/** Las dos que pueden, en el centro. Las otras dos caen fuera de su bandeja. */
function viables({ van, mira }: Estado): readonly Solido[] {
  return [
    caja('suelo-viables', 'viables', [0.1, 0, Z.viables], [21.6, SUELO, HONDO + 0.7], 'carton', {
      tono: 0.15,
    }),
    ...VIABLES.flatMap(({ id, renglones, ancho, desde }) => {
      const pieza = `viables/${id}`;
      const luz = mira === pieza ? 1 : 0;
      const hay = van >= desde;
      return [
        ficha(`viable-${id}`, pieza, { en: [X[id], Z.viables], renglones, ancho, alto: 0.8, hay }, { luz }),
        ...flecha(
          `pasa-${id}`,
          pieza,
          [X[id], SUELO + 0.6, Z.candidatas + HONDO / 2 - 0.1],
          [X[id], SUELO + 0.8, Z.viables - HONDO / 2 + 0.1],
          { tendida: hay, arco: 0.7 },
          { ...SUBE, luz: hay ? 0.5 + luz / 2 : 0 },
        ),
      ];
    }),
    ...FUERA.map(({ id, renglones, gira }) =>
      ficha(
        `fuera-${id}`,
        `candidatas/${id}`,
        {
          en: [X[id], Z.viables],
          renglones,
          ancho: 9.6,
          alto: 0.4,
          material: 'carton',
          cuerpo: 1.15,
          letra: 'interfaz',
          hay: van >= PUEDE_CARTA,
        },
        { giro: [0, van >= PUEDE_CARTA ? gira : 0, 0], tono: van >= PUEDE_CARTA ? -0.4 : 0 },
      ),
    ),
  ];
}

const DESEMPATES = [
  { id: 'corriente', renglones: ['1 función', 'corriente'], x: -17.7, ancho: 7.4, alto: 1.1 },
  { id: 'particular', renglones: ['2 la más', 'particular'], x: -9.7, ancho: 8, alto: 0.8 },
  { id: 'exigente', renglones: ['3 la más', 'exigente'], x: -2.1, ancho: 6.6, alto: 0.5 },
] as const;
const ELEGIDA = { x: 7.7, ancho: 11.6, alto: 1.4 } as const;

/** La elegida, lo que se pregunta antes si hay empate y lo que se pregunta después. */
function final({ van, mira }: Estado): readonly Solido[] {
  const hay = van >= MEJOR;
  const luz = mira === 'mejor' ? 1 : 0;
  const detras = SUELO + ELEGIDA.alto;
  return [
    caja('suelo-empate', 'empate', [-10.1, 0, Z.mejor], [22.9, SUELO, HONDO + 0.7], 'carton'),
    ...DESEMPATES.flatMap(({ id, renglones, x, ancho, alto }) => {
      const pieza = `empate/${id}`;
      const suya = mira === pieza;
      return [
        ficha(
          `desempate-${id}`,
          pieza,
          { en: [x, Z.mejor], renglones, ancho, alto, cuerpo: 1.15, letra: 'interfaz' },
          { luz: suya ? 1 : 0 },
        ),
        ...flecha(
          `decide-${id}`,
          pieza,
          [x + ancho / 2 - 0.4, SUELO + alto, Z.mejor - 1.3],
          [ELEGIDA.x - ELEGIDA.ancho / 2 + 0.5, detras, Z.mejor - 1.3],
          { tendida: suya, arco: 1.4 },
          SUBE,
        ),
      ];
    }),
    caja(
      'suelo-mejor',
      'mejor',
      [ELEGIDA.x, 0, Z.mejor],
      [ELEGIDA.ancho + 0.6, SUELO, HONDO + 0.7],
      'carton',
    ),
    ficha(
      'mejor',
      'mejor',
      {
        en: [ELEGIDA.x, Z.mejor],
        renglones: ['correo::enviar', '(Carta const&)'],
        ancho: ELEGIDA.ancho,
        alto: ELEGIDA.alto,
        material: 'laca',
        tinta: 'claro',
        hay,
      },
      { luz },
    ),
    ...flecha(
      'gana',
      'mejor',
      [X.carta + 1, SUELO + 0.4, Z.viables + HONDO / 2 + 0.05],
      [ELEGIDA.x, detras, Z.mejor - HONDO / 2 + 0.1],
      { tendida: hay, arco: 0.2 },
      { ...SUBE, luz: hay ? 0.5 + luz / 2 : 0 },
    ),
    caja('suelo-despues', 'despues', [17.8, 0, Z.mejor], [7.8, SUELO, HONDO + 0.7], 'carton'),
    ficha(
      'despues',
      'despues',
      {
        en: [17.8, Z.mejor],
        renglones: ['¿se puede', 'usar?'],
        ancho: 7.2,
        alto: 0.5,
        cuerpo: 1.15,
        letra: 'interfaz',
      },
      { luz: mira === 'despues' ? 1 : 0 },
    ),
    ...flecha(
      'se-mira',
      'despues',
      [ELEGIDA.x + ELEGIDA.ancho / 2 - 0.5, detras, Z.mejor - 1.3],
      [14.8, SUELO + 0.5, Z.mejor - 1.3],
      { tendida: mira === 'despues', arco: 0.8 },
      SUBE,
    ),
  ];
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...llamada(estado),
  ...candidatas(estado),
  ...viables(estado),
  ...final(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(solidos(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidos(estado) });
