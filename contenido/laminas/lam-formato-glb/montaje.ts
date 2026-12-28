/**
 * El archivo entero extendido en una mesa. A la izquierda, el texto, cortado en tiras; a la derecha, los números, un dado
 * por byte. Los cables llevan de una lista a la siguiente y de la última al byte que se busca. Al fondo está la fachada
 * que sale de leerlo, con una plomada que cae del vértice de arriba hasta la regla.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { apoyado, cartel, enElCuadro, plancha, recorte } from '#dominio/montaje/cuadro.ts';
import type { Cuadro } from '#dominio/montaje/cuadro.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { pista } from '#dominio/montaje/pista.ts';
import {
  BINARIO,
  CABECERA,
  EL_DE_ARRIBA,
  INDICES,
  MARCO_DEL_BINARIO,
  MARCO_DEL_JSON,
  PASO,
  RENGLONES,
  TRIANGULOS,
  VERTICES,
} from './archivo.ts';
import type { Tira } from './archivo.ts';

/** Lo que se va leyendo, por orden. Lo que todavía no se ha leído no tiene nada escrito. */
const PASOS = ['cabecera', 'marco', 'primitiva', 'lista', 'tramo', 'vertice', 'todo'] as const;
type Paso = (typeof PASOS)[number];
export interface Estado {
  readonly lee: Paso;
}
export const REPOSO: Estado = { lee: 'todo' };
export const estadoDelPaso = pasosDe<Estado>({
  'hasta-un-vertice': PASOS.slice(0, -1).map((lee) => ({ lee })),
}) satisfies EstadoDelPaso<Estado>;

const haLlegado = (lee: Paso, a: Paso): boolean => PASOS.indexOf(lee) >= PASOS.indexOf(a);
/** El pie de todo lo que está sobre la mesa. */
const pie = (id: string, pieza: string, cuadro: Cuadro): Solido =>
  plancha(id, pieza, cuadro, 0.2, 'resina', { tono: 0.3 });

/* — El texto —————————————————————————————————————————————————————————————————————————— */

const CUERPO = 1.55;
const CARACTER = 0.62 * CUERPO;
const RENGLON = 1.5;
/** Los renglones que no hacen falta para llegar al vértice están en su sitio, pequeños y en blanco. */
const EN_PEQUENO = 0.45;
const seLee = ([primera]: readonly Tira[]): boolean => primera !== undefined && primera.de !== 'json';
const altoDe = (tiras: readonly Tira[]): number => (seLee(tiras) ? 1 : EN_PEQUENO) * RENGLON;
const largoDe = (tiras: readonly Tira[]): number =>
  tiras.reduce((suma, { texto, de }) => suma + texto.length * CARACTER * (de === 'json' ? EN_PEQUENO : 1), 0);
/** Lo que miden los renglones que hay antes que uno, o todos. */
const hasta = (renglon: number): number =>
  RENGLONES.slice(0, renglon).reduce((suma, tiras) => suma + altoDe(tiras), 0);

/** Los veinte primeros bytes van en una fila, encima del texto. */
const PRIMERA_FILA = 1.7;
/** El texto está en un atril. Tumbado en la mesa, lo de atrás no se leería. */
const ATRIL: Cuadro = apoyado([-12.2, 0.1, 13.6], {
  ancho: 28.6,
  alto: PRIMERA_FILA + hasta(RENGLONES.length) + 0.7,
  grados: 12,
});
const MARGEN = 1.6 - ATRIL.ancho / 2;
/** Un punto del atril: desde el margen hacia la derecha y desde el borde de atrás hacia delante. */
const enElAtril = (derecha: number, abajo: number, sale: number): V3 =>
  enElCuadro(ATRIL, MARGEN + derecha, abajo - ATRIL.alto / 2, sale);
/** A qué altura del atril está el centro de un renglón. */
const centroDe = (renglon: number): number =>
  PRIMERA_FILA + 0.35 + hasta(renglon) + altoDe(RENGLONES[renglon] ?? []) / 2;

const texto = (leido: boolean, ahora: Tira['de'] | null): readonly Solido[] => [
  pie('atril', 'json', ATRIL),
  ...RENGLONES.flatMap((tiras, renglon) =>
    tiras.map((tira, i) => {
      const [antes, ancho] = [largoDe(tiras.slice(0, i)), largoDe([tira])];
      const alto = altoDe(tiras);
      return caja(
        `texto/${String(renglon)}/${String(i)}`,
        tira.de,
        enElAtril(antes + ancho / 2, centroDe(renglon), 0.2),
        [ancho - 0.06, tira.clave ? 0.34 : 0.2, alto - 0.14],
        seLee(tiras) ? 'papel' : 'oxido',
        {
          tono: seLee(tiras) ? 0.3 : -0.35,
          giro: [ATRIL.grados, 0, 0],
          luz: tira.clave && tira.de === ahora ? 0.5 : 0,
          impresos: leido && seLee(tiras) ? [letra(tira.texto, CUERPO)] : [],
        },
      );
    }),
  ),
];

/* — Los bytes sueltos ————————————————————————————————————————————————————————————————— */

const DADO = { lado: 0.92, paso: 0.98, alto: 0.45 } as const;
interface Dado {
  readonly id: string;
  readonly pieza: string;
  readonly byte: number;
  /** Si está puesto para que se lea como una letra. */
  readonly esLetra?: boolean;
  readonly material: Material;
  readonly tono: number;
}
const unDado = (
  { id, pieza, byte, esLetra = false, material, tono }: Dado,
  en: V3,
  leido: boolean,
  mas: Mas,
) =>
  caja(id, pieza, en, [DADO.lado, DADO.alto, DADO.lado], material, {
    tono,
    impresos: leido
      ? [letra(esLetra && byte > 32 ? String.fromCharCode(byte) : byte.toString(16).padStart(2, '0'), 0.78)]
      : [],
    ...mas,
  });

const DE_LA_CABECERA = CABECERA.map((byte, i): Dado => {
  const cual = (['magia', 'version', 'largo'] as const)[Math.floor(i / 4)] ?? 'largo';
  return {
    id: `cabecera/${String(i)}`,
    pieza: `cabecera/${cual}`,
    byte,
    esLetra: cual === 'magia',
    material: 'oxido',
    tono: cual === 'version' ? -0.35 : 0.1,
  };
});
/** Cuatro bytes con lo que mide el trozo y cuatro letras con su tipo. */
const delMarco = (id: string, pieza: string, bytes: readonly number[]): readonly Dado[] =>
  bytes.map((byte, i) => ({
    id: `${id}/${String(i)}`,
    pieza,
    byte,
    esLetra: i >= 4,
    material: 'carton',
    tono: i < 4 ? 0.3 : -0.1,
  }));

/** Lo que hay desde la primera regleta hasta la segunda. */
const EL_MARCO_EN = 12.6;
/** Una regleta de dados en la primera fila del atril. */
const regleta = (
  id: string,
  pieza: string,
  dados: readonly Dado[],
  { desde, leida, luz }: { readonly desde: number; readonly leida: boolean; readonly luz: number },
): readonly Solido[] => {
  const giro: V3 = [ATRIL.grados, 0, 0];
  const ancho = dados.length * DADO.paso + 0.2;
  const en = (derecha: number, sale: number): V3 => enElAtril(desde + derecha, 0.95, sale);
  // Los dados de un mismo campo comparten base. Así se ve dónde acaba uno, y al acercarse cabe entero.
  const campos = [...new Set(dados.map((dado) => dado.pieza))].filter((campo) => campo !== pieza);
  return [
    caja(id, pieza, en(ancho / 2, 0.2), [ancho, 0.15, 1.2], 'plastico', { giro }),
    ...campos.map((campo) => {
      const [suyos, primero] = [
        dados.filter((dado) => dado.pieza === campo),
        dados.findIndex((dado) => dado.pieza === campo),
      ];
      const mide = suyos.length * DADO.paso - 0.06;
      return caja(
        `${campo}/base`,
        campo,
        en(0.1 + primero * DADO.paso + suyos.length * (DADO.paso / 2), 0.24),
        [mide, 0.15, 1.1],
        'resina',
        { giro, tono: -0.1 },
      );
    }),
    ...dados.map((dado, i) => unDado(dado, en(0.1 + (i + 0.5) * DADO.paso, 0.35), leida, { giro, luz })),
  ];
};
const cabecera = (lee: Paso): readonly Solido[] => [
  ...regleta('cabecera', 'cabecera', DE_LA_CABECERA, {
    desde: 0,
    leida: true,
    luz: lee === 'cabecera' ? 0.45 : 0,
  }),
  ...regleta('marco', 'json/marco', delMarco('marco', 'json/marco', MARCO_DEL_JSON), {
    desde: EL_MARCO_EN,
    leida: haLlegado(lee, 'marco'),
    luz: lee === 'marco' ? 0.45 : 0,
  }),
];

/* — El trozo binario —————————————————————————————————————————————————————————————————— */

/** De qué papel es cada triángulo de la fachada, y los dados de sus índices: dos de pared y uno de tejado. */
const DE_CADA_TRIANGULO: readonly (readonly [Material, number])[] = [
  ['ceramica', 0.45],
  ['ceramica', 0],
  ['carton', -0.45],
];
const DEL_BINARIO = BINARIO.map((byte, i): Dado => {
  const id = `binario/${String(i)}`;
  if (i < INDICES) {
    const [material, tono] = DE_CADA_TRIANGULO[Math.floor(i / 6)] ?? ['ceramica', 0];
    return { id, pieza: 'bin/indices', byte, material, tono };
  }
  if (i < PASO) return { id, pieza: 'bin/relleno', byte, material: 'plastico', tono: 0.1 };
  const numero = Math.floor((i % PASO) / 4);
  return {
    id,
    pieza: Math.floor(i / PASO) - 1 === EL_DE_ARRIBA ? 'bin/arriba' : 'bin/vertices',
    byte,
    // Tres números son la posición, y los otros dos, el sitio en la textura.
    material: numero < 3 ? 'papel' : 'oxido',
    tono: numero % 2 === 0 ? 0.3 : -0.15,
  };
});

/** Una fila para el marco, otra para los índices con su relleno y una por vértice: todas miden lo mismo. */
const FILAS = 2 + VERTICES.length;
const LA_BUSCADA = 2 + EL_DE_ARRIBA;
/** Donde empieza el trozo en el archivo, y donde empiezan sus datos. */
const [MARCO_EN, DATOS_EN] = [568, 576];
const TABLERO: Cuadro = apoyado([15, 0.1, 13.6], { ancho: 24.3, alto: 8.2, grados: 30 });
/** Desde la izquierda: en qué byte del archivo empieza la fila, en cuál del trozo, y los dados. */
const COLUMNAS = { archivo: 1.2, trozo: 3.25, dados: 4.4 } as const;
const enLaFila = (fila: number, desdeLaIzquierda: number, sale = 0.2): V3 =>
  enElCuadro(TABLERO, desdeLaIzquierda - TABLERO.ancho / 2, (fila - (FILAS - 1) / 2) * 1.12, sale);

function binario(lee: Paso): readonly Solido[] {
  const giro: V3 = [TABLERO.grados, 0, 0];
  const hallado = lee === 'vertice';
  const dados = [
    ...delMarco('marco-binario', 'bin', MARCO_DEL_BINARIO).map((dado, i) => ({ dado, fila: 0, columna: i })),
    ...DEL_BINARIO.map((dado, i) => ({ dado, fila: 1 + Math.floor(i / PASO), columna: i % PASO })),
  ];
  return [
    pie('tablero', 'bin', TABLERO),
    // Los índices comparten base, y se ve dónde acaban y empieza el relleno.
    caja(
      'indices/base',
      'bin/indices',
      enLaFila(1, COLUMNAS.dados + (INDICES * DADO.paso) / 2, 0.08),
      [INDICES * DADO.paso - 0.04, 0.14, 1.06],
      'resina',
      { giro, tono: -0.1 },
    ),
    ...dados.map(({ dado, fila, columna }) => {
      // La x son los cuatro primeros bytes de su fila. Es lo único que se lee del trozo.
      const esLaX = hallado && fila === LA_BUSCADA && columna < 4;
      const enX = COLUMNAS.dados + (columna + 0.5) * DADO.paso;
      return unDado(dado, enLaFila(fila, enX, esLaX ? 0.75 : 0.2), esLaX || lee === 'todo', {
        giro,
        luz: esLaX ? 0.6 : 0,
      });
    }),
    ...Array.from({ length: FILAS }, (_, fila) => {
      const pieza = fila < 2 ? 'bin' : fila === LA_BUSCADA ? 'bin/arriba' : 'bin/vertices';
      const enElTrozo = (fila - 1) * PASO;
      const numero = (columna: 'archivo' | 'trozo', cuanto: number): Solido =>
        caja(
          `${columna}/${String(fila)}`,
          pieza,
          enLaFila(fila, COLUMNAS[columna]),
          [1.95, 0.12, 0.96],
          'papel',
          {
            giro,
            tono: -0.2,
            luz: hallado && fila === LA_BUSCADA ? 0.45 : 0,
            impresos: [letra(String(cuanto), 0.98)],
          },
        );
      return fila === 0
        ? [numero('archivo', MARCO_EN)]
        : [numero('archivo', DATOS_EN + enElTrozo), numero('trozo', enElTrozo)];
    }).flat(),
  ];
}

/* — La fachada ———————————————————————————————————————————————————————————————————————— */

const METRO = 6.4;
const EN_MEDIO = 11.4;
const PEANA = 2.2;
const PARED: Cuadro = apoyado([EN_MEDIO, PEANA, 2.6], { ancho: 2 * METRO, alto: 1.75 * METRO, grados: 68 });
/** De los metros del archivo a su sitio en la pared, que tiene el suelo en su borde de abajo. */
const enLaPared = (x: number, y: number, sale: number): V3 =>
  enElCuadro(PARED, x * METRO, PARED.alto / 2 - y * METRO, sale);
const { x: SU_X, y: SU_Y } = VERTICES[EL_DE_ARRIBA] ?? { x: 0, y: 0 };

function fachada(lee: Paso): readonly Solido[] {
  const luz = lee === 'vertice' ? 0.6 : 0;
  const seSabe = haLlegado(lee, 'vertice');
  const suelo = enLaPared(SU_X, 0.05, 0.7);
  return [
    caja('peana', 'fachada', [EN_MEDIO, 0.1, 3.4], [15.4, PEANA - 0.1, 3.4], 'resina', { tono: 0.3 }),
    ...TRIANGULOS.map((esquinas, i) => {
      const [material, tono] = DE_CADA_TRIANGULO[i] ?? (['ceramica', 0] as const);
      return recorte(`triangulo/${String(i)}`, 'fachada', PARED, {
        contorno: esquinas.map((cual) => {
          const { x = 0, y = 0 } = VERTICES[cual] ?? {};
          return [x * METRO, PARED.alto / 2 - y * METRO];
        }),
        material,
        tono,
        sale: 0,
        grosor: 0.3,
      });
    }),
    ...VERTICES.map(({ x, y }, cual): Solido => ({
      id: `vertice/${String(cual)}`,
      pieza: cual === EL_DE_ARRIBA ? 'bin/arriba' : 'fachada',
      forma: 'cilindro',
      en: enLaPared(x, y, 0.3),
      mide: [2.2, 0.35, 2.2],
      giro: [PARED.grados, 0, 0],
      material: 'papel',
      tono: 0.3,
      luz: cual === EL_DE_ARRIBA ? luz : 0,
      impresos: [letra(String(cual), 2.05)],
    })),
    // La plomada: cae recta desde el vértice y dice cuál es su x.
    {
      id: 'plomada',
      pieza: 'bin/arriba',
      forma: 'hilo',
      en: enLaPared(SU_X, SU_Y, 0.7),
      hasta: suelo,
      radio: 0.07,
      material: 'cobre',
      luz,
    },
    {
      id: 'plomada/peso',
      pieza: 'bin/arriba',
      forma: 'esfera',
      en: [suelo[0], suelo[1] - 0.2, suelo[2]],
      mide: [0.6, 0.6, 0.6],
      material: 'cobre',
      luz,
    },
    // La regla, con el cero en medio de la casa y una marca cada medio metro.
    ...[-1, -0.5, 0, 0.5, 1].map((marca) =>
      caja(
        `regla/${String(marca)}`,
        'fachada',
        [EN_MEDIO + marca * METRO, PEANA, 3.4],
        [0.14, 0.12, marca === 0 ? 1.2 : 0.6],
        'papel',
      ),
    ),
    cartel(
      'x',
      'bin/arriba',
      [EN_MEDIO + SU_X * METRO, PEANA, 4.8],
      { renglones: [seSabe ? String(SU_X).replace('.', ',') : '¿x?'], cuerpo: 2.1, grados: 60 },
      { luz: luz * 0.6 },
    ),
    cartel(
      'byte',
      'bin/arriba',
      [23.6, 0.1, 3.2],
      {
        renglones: ['byte', seSabe ? String(DATOS_EN + PASO + EL_DE_ARRIBA * PASO) : '¿?'],
        cuerpo: 2.1,
      },
      { luz: luz * 0.6 },
    ),
  ];
}

/* — Los cables ————————————————————————————————————————————————————————————————————————— */

function cables(lee: Paso): readonly Solido[] {
  const luz = (cual: Paso): number => (lee === cual ? 0.8 : 0);
  /** Por el margen del texto, de quien nombra algo por su número a lo que nombra. */
  const alMargen = (id: string, pieza: string, de: number, a: number, cual: Paso): readonly Solido[] => {
    const [cerca, lejos] = [MARGEN - 0.1, MARGEN - 1];
    const enZ = (renglon: number, corre: number): number => centroDe(renglon) + corre - ATRIL.alto / 2;
    const [sale, llega] = [enZ(de, 0.25), enZ(a, -0.2)];
    return haLlegado(lee, cual)
      ? pista(
          id,
          pieza,
          {
            camino: [cerca, sale, lejos, sale, lejos, llega, cerca, llega],
            sobre: { en: enElCuadro(ATRIL, 0, 0, 0.2), grados: ATRIL.grados },
            material: 'cobre',
          },
          { luz: luz(cual) },
        )
      : [];
  };
  /** Por el aire, de un sitio a otro. No es de ninguna pieza: al señalarla habría que verlo entero. */
  const alAire = (id: string, de: V3, a: V3, arco: number, cual: Paso): readonly Solido[] =>
    flecha(id, null, de, a, { radio: 0.09, arco, tendida: haLlegado(lee, cual) }, { luz: luz(cual) });
  /** El primer renglón que empieza así. */
  const donde = (empieza: string): number =>
    RENGLONES.findIndex(([primera]) => primera?.texto.startsWith(empieza) === true);
  const [laPosicion, laLista, elTramo] = [
    donde('"POSITION"'),
    donde('{"bufferView":1,'),
    donde('{"buffer":0,'),
  ];
  return [
    ...alAire('mide', enElAtril(EL_MARCO_EN + 8.1, 0.95, 0.6), enLaFila(0, 0.2, 0.4), 4, 'marco'),
    ...alMargen('a-la-lista', 'json/primitiva', laPosicion, laLista, 'primitiva'),
    ...alMargen('al-tramo', 'json/lista', laLista, elTramo, 'lista'),
    ...alAire(
      'al-byte',
      enElAtril(largoDe(RENGLONES[elTramo] ?? []), centroDe(elTramo), 0.4),
      enLaFila(2, 0.2, 0.4),
      1.2,
      'tramo',
    ),
    // De 20 en 20, tres veces.
    ...Array.from({ length: EL_DE_ARRIBA }, (_, salto) =>
      alAire(
        `salto/${String(salto)}`,
        enLaFila(2 + salto, COLUMNAS.trozo - 0.88, 0.35),
        enLaFila(3 + salto, COLUMNAS.trozo - 0.88, 0.35),
        0.7,
        'tramo',
      ),
    ).flat(),
    ...alAire(
      'su-x',
      enLaFila(LA_BUSCADA, COLUMNAS.dados + 2 * DADO.paso, 0.9),
      [EN_MEDIO + SU_X * METRO - 3.2, PEANA + 1.2, 4.7],
      2,
      'vertice',
    ),
  ];
}

/* — Todo junto ————————————————————————————————————————————————————————————————————————— */

/** Qué parte del texto se está leyendo en cada paso. */
const SE_LEE: Partial<Record<Paso, Tira['de']>> = {
  primitiva: 'json/primitiva',
  lista: 'json/lista',
  tramo: 'json/tramo',
};

export const montaje = ({ lee }: Estado): Montaje =>
  conCamara(
    [
      caja('mesa', 'archivo', [0.2, -0.4, 1.4], [55, 0.5, 26], 'carton', { tono: 0.2 }),
      ...cabecera(lee),
      ...texto(haLlegado(lee, 'primitiva'), SE_LEE[lee] ?? null),
      ...binario(lee),
      ...fachada(lee),
      ...cables(lee),
    ],
    { grados: -6, altura: 42 },
  );
