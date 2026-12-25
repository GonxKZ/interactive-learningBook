/**
 * El archivo, al fondo, es un cajón de fichas. Delante hay un armario con tres marcos en escalera, y en cada uno está la
 * página que se ha copiado. A la izquierda, la tabla dice qué página hay en cada marco, y cada renglón queda al lado del
 * suyo.
 *
 * De la raíz y del nodo se ven los hijos, uno por casilla. La hoja está a escala byte a byte, en ocho líneas de 512, y las
 * filas miden lo que miden en el archivo que escribe `reservas.py`. Lo que se encuentra en cada página se saca en grande.
 *
 * Una unidad es un centímetro de papel.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, medidaDe, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Marco = 0 | 1 | 2;

export interface Estado {
  readonly busca: keyof typeof BUSQUEDAS;
  /** Cuántas páginas se han traído ya: primero la raíz, después el nodo y al final la hoja. */
  readonly traidas: 0 | 1 | 2 | 3;
  /** La que se está leyendo del disco. */
  readonly trae?: Marco;
  readonly usan: readonly [number, number, number];
  /** La hoja se ha sacado de su marco, y luego ya no está. */
  readonly echada: 'no' | 'fuera' | 'ida';
  /** Si se ha llegado a la fila dentro de la hoja. */
  readonly encontrada: boolean;
  readonly luces: readonly string[];
}

/** Lo que se pide y por dónde se baja: el hijo que toca y las dos claves que tiene a los lados. */
export const BUSQUEDAS = {
  una: {
    clave: 738_214,
    raiz: { hijo: 16, claves: [737_632, 783_584], pagina: 6572 },
    ranura: 3,
    fila: ['EX3520 23E', 'Pablo Gil'],
  },
  otra: {
    clave: 738_220,
    raiz: { hijo: 16, claves: [737_632, 783_584], pagina: 6572 },
    ranura: 9,
    fila: ['EX5319 19D', 'Hugo Ibáñez'],
  },
  nueva: {
    clave: 691_225,
    raiz: { hijo: 14, claves: [645_699, 691_684], pagina: 5774 },
    ranura: 3,
    fila: ['', ''],
  },
} as const;
const EN_EL_NODO = { hijo: 3, claves: [738_210, 738_323], pagina: 6408 } as const;

/** La reserva 738 214 se acaba de encontrar, y su hoja sigue fijada. */
export const REPOSO: Estado = {
  busca: 'una',
  traidas: 3,
  usan: [0, 0, 1],
  echada: 'no',
  encontrada: true,
  luces: [],
};
const BUSCANDO: Estado = { ...REPOSO, encontrada: false };
const LLENOS: Estado = { ...REPOSO, busca: 'nueva', usan: [1, 1, 0], encontrada: false };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'la-primera-vez': [
    { ...BUSCANDO, traidas: 0, usan: [0, 0, 0], luces: ['consulta'] },
    { ...BUSCANDO, traidas: 1, trae: 0, usan: [1, 0, 0], luces: ['tabla-0', 'disco-0'] },
    { ...BUSCANDO, traidas: 1, usan: [1, 0, 0], luces: ['pagina-0'] },
    { ...BUSCANDO, traidas: 2, trae: 1, usan: [0, 1, 0], luces: ['pagina-1', 'tabla-1', 'disco-1'] },
    { ...BUSCANDO, traidas: 3, trae: 2, luces: ['pagina-2', 'tabla-2', 'disco-2'] },
    { ...REPOSO, luces: ['ranura'] },
    { ...REPOSO, luces: ['fila'] },
  ],
  'la-segunda': [
    { ...BUSCANDO, busca: 'otra', usan: [0, 0, 0], luces: ['consulta'] },
    { ...BUSCANDO, busca: 'otra', usan: [0, 0, 0], luces: ['tabla-0', 'tabla-1', 'tabla-2'] },
    { ...REPOSO, busca: 'otra', luces: ['ranura'] },
  ],
  echarla: [
    { ...LLENOS, luces: ['tabla-0', 'tabla-1', 'tabla-2'] },
    { ...LLENOS, luces: ['usan'] },
    { ...LLENOS, echada: 'fuera', luces: ['pagina-2'] },
    { ...LLENOS, echada: 'ida', luces: ['disco-2'] },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

// — La página 6408 ————————————————————————————————————————————————————————————————————————————————————————————

const PAGINA = 4096;
/** Lo que ocupa cada fila, por su ranura. La primera está al final de la página, y las demás, delante de ella. */
const LARGOS = [
  29, 37, 33, 28, 28, 31, 41, 31, 40, 42, 32, 34, 35, 39, 36, 30, 28, 29, 31, 41, 37, 31, 32, 35, 37, 30, 33,
  39, 32, 28, 39, 40, 30, 31, 39, 32, 39, 33, 30, 42, 37, 32, 33, 30, 33, 31, 32, 29, 35, 32, 32, 34, 31, 30,
  27, 36, 30, 31, 36, 31, 42, 39, 32, 35, 38, 29, 43, 37, 33, 31, 42, 33, 39, 30, 31, 36, 41, 35, 31, 31, 35,
  28, 33, 40, 32, 28, 39, 31, 28, 30, 31, 30, 30, 38, 29, 38, 34, 29, 30, 39, 40, 30, 30, 35, 41, 36, 30, 42,
  39, 31, 36, 40, 29,
] as const;
const CABECERA = 8;
const FIN_DE_LAS_RANURAS = CABECERA + 2 * LARGOS.length;

/** En qué byte empieza cada fila, que es lo que dice su ranura. */
export const RANURAS: readonly number[] = LARGOS.map(
  (_, i) => PAGINA - LARGOS.slice(0, i + 1).reduce((suma, uno) => suma + uno, 0),
);
/** Los bytes que quedan libres, entre las ranuras y la última fila. */
export const HUECO = { desde: FIN_DE_LAS_RANURAS, hasta: (RANURAS.at(-1) ?? PAGINA) - 1 } as const;

// — Dónde va cada cosa ————————————————————————————————————————————————————————————————————————————————————————

const HOJA = { x: 6.6, ancho: 24.3, fondo: 4 } as const;
const LINEA = 512;
const LINEAS = PAGINA / LINEA;
const POR_BYTE = HOJA.ancho / LINEA;
const MARCOS = [0, 1, 2] as const satisfies readonly Marco[];
const ENTRE_MARCOS = 4.75;
const SUBE = 0.75;

/** El centro de un marco, con la altura de su suelo. */
const marcoEn = (marco: Marco): V3 => [HOJA.x, 0.45 + SUBE * (2 - marco), ENTRE_MARCOS * (marco - 1) - 0.2];
const LEJOS = 3.9;
const FICHERO = { x: 3.7, z: -9.3, fichas: 193, paso: 0.179, alto: 2 } as const;
const TABLA = { x: -10.9, ancho: 5.6 } as const;
const REPISA = { z: 8.75, alto: 0.3 } as const;

const luzDe = ({ luces }: Estado, ...nombres: readonly string[]): number =>
  nombres.some((uno) => luces.includes(uno)) ? 1 : 0;
const estaEn = ({ traidas, echada }: Estado, marco: Marco): boolean =>
  marco < traidas && !(marco === 2 && echada === 'ida');

/** Lo que mide una ficha de un renglón, con el margen justo. */
const CUERPO = 1.15;
const FONDO = 1.9;
/** Al fondo la letra va algo mayor, porque desde delante se ve más pequeña. */
const CUERPO_AL_FONDO = 1.42;
const anchoDe = (texto: string, cuerpo = CUERPO): number =>
  medidaDe({ renglones: [texto], cuerpo })[0] - 0.65 * cuerpo;

/** Una ficha. Si no hay nada que decir se queda en blanco, y es más fina. */
function ficha(
  id: string,
  pieza: IdPieza,
  en: V3,
  texto: string,
  {
    cuerpo = CUERPO,
    ancho = anchoDe(texto, cuerpo),
    material = 'papel',
    ...mas
  }: Mas & { cuerpo?: number; ancho?: number; material?: Material } = {},
): Solido {
  const vacia = texto === '';
  return caja(id, pieza, en, [ancho, vacia ? 0.08 : 0.3, FONDO], vacia ? 'carton' : material, {
    impresos: vacia ? [] : [letra(texto, cuerpo)],
    ...mas,
    luz: vacia ? 0 : (mas.luz ?? 0),
  });
}

// — El archivo —————————————————————————————————————————————————————————————————————————————————————————————————

const PAGINAS = [2, 6572, 6408] as const;
/** Cuántas páginas junta cada ficha del cajón: 193 por 64 son las 12 352. */
const POR_FICHA = 64;
const enElFichero = (pagina: number): number =>
  FICHERO.x + (Math.floor((pagina - 1) / POR_FICHA) - (FICHERO.fichas - 1) / 2) * FICHERO.paso;

function disco(estado: Estado): readonly Solido[] {
  const pieza = 'disco';
  const ancho = FICHERO.fichas * FICHERO.paso + 0.5;
  const alMarco = (marco: Marco): readonly Solido[] => {
    const pagina = PAGINAS[marco];
    const [x, y, z] = marcoEn(marco);
    const luz = luzDe(estado, `disco-${String(marco)}`);
    const desde: V3 = [
      enElFichero(pagina),
      0.45 + FICHERO.alto * (marco === 0 ? 0.8 : 1.25),
      FICHERO.z + 1.1,
    ];
    // Las dos de la derecha están juntas, y sus nombres van uno a cada lado.
    const corre = marco === 2 ? -2.05 : 2.05;
    return [
      caja(
        `disco-ficha-${String(marco)}`,
        pieza,
        [desde[0], 0.45, FICHERO.z],
        [0.16, FICHERO.alto + 0.5, 2.2],
        'cobre',
        { luz, aparte: [0, 1.2, 0], turno: 0.2 },
      ),
      ficha(
        `disco-numero-${String(marco)}`,
        pieza,
        [desde[0] + corre, 0.45 + FICHERO.alto, FICHERO.z],
        String(pagina),
        { luz, aparte: [0, 1.2, 0], turno: 0.2, cuerpo: CUERPO_AL_FONDO, ancho: 3.6 },
      ),
      ...flecha(
        `disco-lee-${String(marco)}`,
        pieza,
        desde,
        [x + (marco === 0 ? -9 : -2.4), y + 0.4, z - HOJA.fondo / 2 + 0.3],
        { arco: [0.2, 2, 2.9][marco] ?? 0, radio: 0.11, tendida: estado.trae === marco },
        { luz, turno: 0 },
      ),
    ];
  };
  return [
    caja('disco-suelo', pieza, [FICHERO.x, 0, FICHERO.z], [ancho, 0.45, 2.8], 'oxido', {
      tono: -0.7,
      turno: 0,
    }),
    caja('disco-delante', pieza, [FICHERO.x, 0.45, FICHERO.z + 1.3], [ancho, 0.9, 0.2], 'oxido', {
      tono: -0.6,
      turno: 0,
    }),
    {
      ...caja(
        'disco-fichas',
        pieza,
        [FICHERO.x - ((FICHERO.fichas - 1) / 2) * FICHERO.paso, 0.45, FICHERO.z],
        [0.1, FICHERO.alto, 2],
        'papel',
        { tono: 0.1, turno: 0 },
      ),
      copias: { cuantas: [FICHERO.fichas, 1, 1], paso: [FICHERO.paso, 0, 0] },
    },
    // Tumbado encima de las fichas, entre la de la raíz y las otras dos.
    ficha('disco-nombre', pieza, [-5.2, 0.45 + FICHERO.alto, FICHERO.z], 'reservas.db', {
      material: 'carton',
      cuerpo: CUERPO_AL_FONDO,
      aparte: [0, 1.2, 0],
      turno: 0.2,
    }),
    ...MARCOS.flatMap(alMarco),
  ];
}

// — La consulta y la tabla ————————————————————————————————————————————————————————————————————————————————————

function consulta(estado: Estado): readonly Solido[] {
  const pieza = 'consulta';
  const luz = luzDe(estado, 'consulta');
  const [x, z] = [-17.8, 5];
  const [ancho] = medidaDe({ renglones: ['reserva'], cuerpo: CUERPO });
  return [
    {
      id: 'consulta-pie',
      pieza,
      forma: 'cilindro',
      en: [x, 0, z - 2.9],
      mide: [2.4, 0.45, 2.4],
      material: 'cobre',
    },
    {
      id: 'consulta-cuerpo',
      pieza,
      forma: 'cilindro',
      en: [x, 0.45, z - 2.9],
      mide: [1.3, 1.6, 1.3],
      material: 'cobre',
    },
    {
      id: 'consulta-cabeza',
      pieza,
      forma: 'esfera',
      en: [x, 1.8, z - 2.9],
      mide: [1.55, 1.55, 1.55],
      material: 'cobre',
      tono: 0.15,
    },
    tarjeta(
      'consulta-dice',
      pieza,
      [x, 0, z + 0.4],
      { renglones: ['reserva', String(BUSQUEDAS[estado.busca].clave)], cuerpo: CUERPO, grosor: 0.35 },
      { luz },
    ),
    ...flecha(
      'consulta-pregunta',
      pieza,
      [x + ancho / 2, 0.3, z + 0.4],
      [TABLA.x - TABLA.ancho / 2 - 0.15, 0.55, z + 0.4],
      { arco: 0.4, radio: 0.11 },
      { luz },
    ),
  ];
}

/** Lo que suben las fichas de la tabla al despiezarla. */
const ALZA = { aparte: [0, 0.8, 0], turno: 0.3 } as const;

/** Un renglón por marco, a su altura: a la izquierda la página, y a la derecha el marco en el que está. */
function tabla(estado: Estado): readonly Solido[] {
  const pieza = 'tabla';
  const [grosor, z0, z1] = [0.45, -8.3, 6.9];
  return [
    caja('tabla', pieza, [TABLA.x, 0, (z0 + z1) / 2], [TABLA.ancho, grosor, z1 - z0], 'laca', {
      tono: 0.15,
      turno: 0,
    }),
    ficha('tabla-nombre', pieza, [TABLA.x - 0.2, grosor, z0 + 1.2], 'página', {
      cuerpo: CUERPO_AL_FONDO,
      ...ALZA,
    }),
    ...MARCOS.flatMap((marco): readonly Solido[] => {
      const [, y, z] = marcoEn(marco);
      const esta = estaEn(estado, marco);
      const luz = luzDe(estado, `tabla-${String(marco)}`);
      const mas = { luz, ...ALZA } as const;
      return [
        ficha(
          `tabla-pagina-${String(marco)}`,
          pieza,
          [TABLA.x - 0.95, grosor, z],
          esta ? String(PAGINAS[marco]) : '',
          { ancho: 3.4, ...mas },
        ),
        ficha(`tabla-marco-${String(marco)}`, pieza, [TABLA.x + 1.8, grosor, z], esta ? String(marco) : '', {
          ancho: 1.7,
          ...mas,
        }),
        ...flecha(
          `tabla-apunta-${String(marco)}`,
          pieza,
          [TABLA.x + 2.7, grosor + 0.25, z],
          [HOJA.x - HOJA.ancho / 2 - 2.05, y + 0.45, z],
          { arco: 0.5, radio: 0.09, tendida: esta },
          { luz, turno: 0.3 },
        ),
      ];
    }),
  ];
}

// — Los marcos —————————————————————————————————————————————————————————————————————————————————————————————————

/** El armario, con sus tres cajones abiertos en escalera. Cada uno lleva su número a la izquierda. */
const armario = MARCOS.flatMap((marco): readonly Solido[] => {
  const pieza = 'marcos';
  const [x, y, z] = marcoEn(marco);
  const [ancho, fondo] = [HOJA.ancho + 4.3, HOJA.fondo + 0.7];
  const borde = 0.3;
  return [
    caja(`marco-${String(marco)}`, pieza, [x, 0, z], [ancho, y, fondo], 'plastico', { tono: 0.35, turno: 0 }),
    ...[-1, 1].map((lado) =>
      caja(
        `marco-${String(marco)}-borde-${lado < 0 ? 'atras' : 'delante'}`,
        pieza,
        [x, y, z + lado * (fondo / 2 - 0.12)],
        [ancho, borde, 0.24],
        'plastico',
        { tono: 0.6, turno: 0 },
      ),
    ),
    ...[-1, 1].map((lado) =>
      caja(
        `marco-${String(marco)}-lado-${lado < 0 ? 'izquierdo' : 'derecho'}`,
        pieza,
        [x + lado * (HOJA.ancho / 2 + 0.12), y, z],
        [0.24, borde, fondo - 0.48],
        'plastico',
        { tono: 0.6, turno: 0 },
      ),
    ),
    ficha(`marco-${String(marco)}-numero`, pieza, [x - HOJA.ancho / 2 - 1.2, y, z], String(marco), {
      ancho: 1.7,
      turno: 0,
    }),
  ];
});

/** Cuántos la usan, y mientras no sea cero, una chincheta que la sujeta. */
const contadores = (estado: Estado): readonly Solido[] =>
  MARCOS.flatMap((marco): readonly Solido[] => {
    const pieza = 'marcos/fijada';
    const [x0, y, z] = marcoEn(marco);
    const x = x0 + HOJA.ancho / 2 + 1.2;
    const cuantos = estado.usan[marco];
    const luz = luzDe(estado, 'usan');
    const alfiler = (cual: string, sube: number, ancho: number, alto: number): Solido => ({
      id: `usan-${String(marco)}-${cual}`,
      pieza,
      forma: 'cilindro',
      en: [x, cuantos > 0 ? y + sube : 0.05, z - 1.05],
      mide: cuantos > 0 ? [ancho, alto, ancho] : [0.1, 0.1, 0.1],
      material: 'cobre',
      luz: cuantos > 0 ? luz : 0,
      turno: 0.3,
    });
    return [
      ficha(`usan-${String(marco)}`, pieza, [x, y, z + 0.95], String(cuantos), {
        ancho: 1.7,
        luz,
        turno: 0.3,
      }),
      alfiler('punta', 0, 0.25, 0.6),
      alfiler('plato', 0.5, 1.2, 0.2),
      alfiler('mango', 0.7, 0.65, 0.75),
      alfiler('cabeza', 1.45, 1.05, 0.22),
    ];
  });

/** Dónde está una página: en su marco, fuera de él o guardada en el fondo del armario, donde no se ve. */
function sitioDe(estado: Estado, marco: Marco): { readonly en: V3; readonly esta: boolean } {
  const [x, y, z] = marcoEn(marco);
  if (!estaEn(estado, marco)) return { en: [x, 0.05, z], esta: false };
  const fuera = marco === 2 && estado.echada === 'fuera';
  return { en: fuera ? [x, y + 0.7, z + LEJOS] : [x, y, z], esta: true };
}

/** Un nodo del árbol: sus hijos, uno por casilla, y en grande el que toca, entre las dos claves que lo eligen. */
function nodo(
  estado: Estado,
  marco: 0 | 1,
  {
    hijos,
    columnas,
    toca,
    claves,
    pagina,
  }: {
    hijos: number;
    columnas: number;
    toca: number;
    claves: readonly [number, number];
    pagina: number;
  },
): readonly Solido[] {
  const pieza = marco === 0 ? 'marcos/raiz' : 'marcos/nodo';
  const id = marco === 0 ? 'raiz' : 'nodo';
  const { en, esta } = sitioDe(estado, marco);
  const [x, y, z] = en;
  const luz = luzDe(estado, `pagina-${String(marco)}`);
  const alto = esta ? 0.2 : 0.02;
  const mas = { aparte: [0, 1.5 + SUBE * (1 - marco), 0], turno: 0.4 } as const;
  const lineas = Math.ceil(hijos / columnas);
  const [ancho, fondo] = [9.9 / columnas, (HOJA.fondo - 0.4) / lineas];
  const casillaEn = (cual: number): V3 => [
    x - HOJA.ancho / 2 + 0.3 + ((cual % columnas) + 0.5) * ancho,
    y + 0.1,
    z - HOJA.fondo / 2 + 0.2 + (Math.floor(cual / columnas) + 0.5) * fondo,
  ];
  /** Las casillas seguidas de una línea, o de varias enteras. */
  const casillas = (desde: number, cuantas: number): Solido => ({
    ...caja(
      `${id}-casillas-${String(desde)}`,
      pieza,
      casillaEn(desde),
      [ancho - 0.07, alto, fondo - 0.08],
      'carton',
      { tono: -0.05, ...mas },
    ),
    copias: {
      cuantas: [Math.min(cuantas, columnas), 1, Math.max(1, Math.floor(cuantas / columnas))],
      paso: [ancho, 0, fondo],
    },
  });
  const linea = Math.floor(toca / columnas);
  const [antes, despues] = [toca - linea * columnas, (linea + 1) * columnas - toca - 1];
  const enteras = Math.floor(hijos / columnas) - linea - 1;
  const sobran = hijos - Math.floor(hijos / columnas) * columnas;
  const trozos: readonly (readonly [number, number])[] = [
    [0, linea * columnas],
    [linea * columnas, antes],
    [toca + 1, Math.min(despues, hijos - toca - 1)],
    [(linea + 1) * columnas, Math.max(0, enteras) * columnas],
    [hijos - sobran, linea * columnas < hijos - sobran ? sobran : 0],
  ];
  const [anchoDeClave, anchoDeHijo] = [anchoDe('000000'), 3.4];
  const enElMedio = x + HOJA.ancho / 2 - 0.3 - anchoDeClave - 0.1 - anchoDeHijo / 2;
  // Las fichas van delante, y por detrás pasa el hilo. Si pasara por encima, su sombra tacharía los números.
  const delante = z + HOJA.fondo / 2 - 0.3 - FONDO / 2;
  const alLado = (lado: number): number => enElMedio + lado * (anchoDeHijo / 2 + 0.1 + anchoDeClave / 2);
  const [cx, cy, cz] = casillaEn(toca);
  return [
    caja(id, pieza, en, [HOJA.ancho, esta ? 0.1 : 0.02, HOJA.fondo], 'papel', { ...mas }),
    ...trozos.filter(([, cuantas]) => cuantas > 0).map(([desde, cuantas]) => casillas(desde, cuantas)),
    caja(`${id}-toca`, pieza, [cx, cy, cz], [ancho - 0.07, esta ? 0.4 : 0.02, fondo - 0.08], 'cobre', {
      luz: esta ? luz : 0,
      ...mas,
    }),
    ...claves.map((clave, i) =>
      ficha(
        `${id}-clave-${String(i)}`,
        pieza,
        [alLado(i === 0 ? -1 : 1), esta ? y + 0.1 : 0.05, delante],
        esta ? String(clave) : '',
        { ancho: anchoDeClave, luz, ...mas },
      ),
    ),
    ficha(`${id}-hijo`, pieza, [enElMedio, esta ? y + 0.1 : 0.05, delante], esta ? String(pagina) : '', {
      ancho: anchoDeHijo,
      material: 'cobre',
      luz,
      tono: 0.4,
      ...mas,
    }),
    ...flecha(
      `${id}-elige`,
      pieza,
      [cx, y + 0.5, cz - fondo / 2 + 0.2],
      [enElMedio, y + 0.45, delante - FONDO / 2 + 0.1],
      { arco: 1, radio: 0.08, tendida: esta },
      { luz: esta ? luz : 0, ...mas },
    ),
  ];
}

/** Los trozos en los que se parte lo que va de un byte a otro, uno por línea. */
function enLineas(desde: number, hasta: number): readonly (readonly [number, number])[] {
  const trozos: (readonly [number, number])[] = [];
  for (let byte = desde; byte < hasta;) {
    const fin = Math.min(hasta, (Math.floor(byte / LINEA) + 1) * LINEA);
    trozos.push([byte, fin]);
    byte = fin;
  }
  return trozos;
}

/** La hoja, a escala. Las ranuras crecen desde el principio y las filas desde el final. */
function hoja(estado: Estado): readonly Solido[] {
  const { en, esta } = sitioDe(estado, 2);
  const [x, y, z] = en;
  const { ranura, fila } = BUSQUEDAS[estado.busca];
  const { encontrada } = estado;
  // Encendida del todo, una página entera no deja ver sus filas.
  const luz = 0.45 * luzDe(estado, 'pagina-2');
  const fondo = HOJA.fondo / LINEAS;
  const xDe = (byte: number): number => x - HOJA.ancho / 2 + (byte % LINEA) * POR_BYTE;
  const zDe = (byte: number): number => z - HOJA.fondo / 2 + (Math.floor(byte / LINEA) + 0.5) * fondo;
  const suelo = y + (esta ? 0.1 : 0);
  const trozo = (
    id: string,
    pieza: IdPieza,
    [desde, hasta]: readonly [number, number],
    alto: number,
    material: Material,
    mas: Mas,
  ): Solido =>
    caja(
      id,
      pieza,
      [(xDe(desde) + xDe(hasta - 1) + POR_BYTE) / 2, suelo, zDe(desde)],
      [(hasta - desde) * POR_BYTE - 0.05, esta ? alto : 0.02, fondo - 0.06],
      material,
      mas,
    );
  const alPaginar: Mas = { aparte: [0, 0.9, 0], turno: 0.4 };
  const deFilas: Mas = { aparte: [0, 1.5, 0], turno: 0.6 };
  const deRanuras: Mas = { aparte: [0, 2.1, 0], turno: 0.6 };
  const empieza = RANURAS[ranura] ?? 0;
  const laRanura = CABECERA + 2 * ranura;
  const elegida: V3 = [xDe(laRanura) + POR_BYTE, suelo + 0.5, zDe(laRanura)];
  const laFila: V3 = [xDe(empieza) + 0.6, suelo + 0.45, zDe(empieza)];

  // Lo que se saca en grande, en la repisa de delante.
  const enLaRepisa = (lado: number): V3 => [HOJA.x + lado, REPISA.alto, REPISA.z];
  const dice = (
    id: string,
    pieza: IdPieza,
    lado: number,
    renglones: readonly string[],
    ancho: number,
    encendida: number,
  ): Solido => {
    const vacia = !encontrada;
    return tarjeta(
      id,
      pieza,
      enLaRepisa(lado),
      {
        renglones: vacia ? ['', ''] : renglones,
        cuerpo: CUERPO,
        ancho,
        grosor: vacia ? 0.08 : 0.3,
        material: vacia ? 'carton' : 'papel',
      },
      { luz: vacia ? 0 : encendida, aparte: [0, 0.6, 0], turno: 0.6 },
    );
  };
  const hasta = (lado: number): V3 => [HOJA.x + lado, REPISA.alto + 0.3, REPISA.z - 1.75];
  const sale = (id: string, pieza: IdPieza, de: V3, lado: number, encendida: number, mas: Mas) =>
    flecha(
      id,
      pieza,
      de,
      hasta(lado),
      { arco: 0.9, radio: 0.07, tendida: encontrada },
      { luz: encontrada ? encendida : 0, ...mas },
    );
  const [deLaRanura, delHueco, deLaFila] = [-7.6, 0.4, 8];
  const medio = (HUECO.desde + HUECO.hasta) / 2;
  const enElHueco: V3 = [xDe(medio), suelo + 0.12, zDe(medio)];

  return [
    caja('hoja', 'marcos/hoja', en, [HOJA.ancho, esta ? 0.1 : 0.02, HOJA.fondo], 'papel', {
      luz,
      ...alPaginar,
    }),
    trozo('hoja-cabecera', 'marcos/hoja', [0, CABECERA], 0.3, 'plastico', { tono: 0.6, ...alPaginar }),
    {
      ...caja(
        'hoja-ranuras',
        'marcos/hoja/ranuras',
        [xDe(CABECERA) + POR_BYTE, suelo, zDe(CABECERA)],
        [2 * POR_BYTE - 0.03, esta ? 0.3 : 0.02, fondo - 0.06],
        'laca',
        { tono: 0.7, ...deRanuras },
      ),
      copias: { cuantas: [LARGOS.length, 1, 1], paso: [2 * POR_BYTE, 0, 0] },
    },
    caja(
      'hoja-ranura',
      'marcos/hoja/ranuras',
      [xDe(laRanura) + POR_BYTE, suelo, zDe(laRanura)],
      [2 * POR_BYTE, esta && encontrada ? 0.5 : 0.02, fondo - 0.04],
      'cobre',
      { luz: encontrada ? luzDe(estado, 'ranura') : 0, ...deRanuras },
    ),
    trozo('hoja-hueco', 'marcos/hoja/hueco', [HUECO.desde, HUECO.hasta + 1], 0.04, 'oro', { ...alPaginar }),
    ...LARGOS.flatMap((largo, i) => {
      const desde = RANURAS[i] ?? 0;
      const esLaBuscada = encontrada && i === ranura;
      return enLineas(desde, desde + largo).map((tramo, parte) =>
        trozo(
          `fila-${String(i)}-${String(parte)}`,
          esLaBuscada ? 'marcos/hoja/fila' : 'marcos/hoja',
          tramo,
          esLaBuscada ? 0.42 : 0.24,
          esLaBuscada ? 'cobre' : 'carton',
          {
            tono: esLaBuscada ? 0.2 : i % 2 === 0 ? -0.05 : 0.25,
            luz: Math.max(luz, esLaBuscada ? luzDe(estado, 'fila') : 0),
            ...deFilas,
          },
        ),
      );
    }),
    ...flecha(
      'ranura-apunta',
      'marcos/hoja/ranuras',
      elegida,
      laFila,
      { arco: 1.5, radio: 0.09, tendida: encontrada },
      { luz: encontrada ? luzDe(estado, 'ranura') : 0, ...deRanuras },
    ),
    ...sale('ranura-sale', 'marcos/hoja/ranuras', elegida, deLaRanura, luzDe(estado, 'ranura'), deRanuras),
    ...sale('hueco-sale', 'marcos/hoja/hueco', enElHueco, delHueco, 0, alPaginar),
    ...sale('fila-sale', 'marcos/hoja/fila', laFila, deLaFila, luzDe(estado, 'fila'), deFilas),
    dice(
      'ranura-dice',
      'marcos/hoja/ranuras',
      deLaRanura,
      [`ranura ${String(ranura)}`, String(empieza)],
      7,
      luzDe(estado, 'ranura'),
    ),
    dice(
      'hueco-dice',
      'marcos/hoja/hueco',
      delHueco,
      ['libres', String(HUECO.hasta - HUECO.desde + 1)],
      5.6,
      0,
    ),
    dice('fila-dice', 'marcos/hoja/fila', deLaFila, fila, 8.3, luzDe(estado, 'fila')),
  ];
}

function solidosDe(estado: Estado): readonly Solido[] {
  const { raiz } = BUSQUEDAS[estado.busca];
  return [
    ...disco(estado),
    ...consulta(estado),
    ...tabla(estado),
    ...armario,
    ...contadores(estado),
    caja('repisa', 'marcos', [HOJA.x, 0, REPISA.z], [HOJA.ancho + 4.3, REPISA.alto, 3.9], 'plastico', {
      tono: 0.6,
      turno: 0,
    }),
    ...nodo(estado, 0, {
      hijos: 22,
      columnas: 22,
      toca: raiz.hijo,
      claves: raiz.claves,
      pagina: raiz.pagina,
    }),
    ...nodo(estado, 1, {
      hijos: 398,
      columnas: 40,
      toca: EN_EL_NODO.hijo,
      claves: EN_EL_NODO.claves,
      pagina: EN_EL_NODO.pagina,
    }),
    ...hoja(estado),
  ];
}

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: 0, altura: 50 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: POSE,
  solidos: solidosDe(estado),
});
