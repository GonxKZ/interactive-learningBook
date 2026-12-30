/**
 * Todo está ordenado por la clave, de izquierda a derecha, y el cursor cruza la mesa por donde va la mezcla. A su derecha
 * está lo viejo, y a su izquierda, lo que ya se ha escrito de nuevo. Al fondo, la memoria: C₀, y en la mesa la hoja que
 * se lee y la que se escribe, cada una con su bloque. Delante, el disco.
 *
 * Un estado dice por qué bloque va el cursor, y de ahí salen lo que espera en C₀ y lo que hay en cada sitio del disco.
 * Cuando el cursor va por una punta, o cuando se ha ido la luz, en la mesa no hay nada.
 */
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { apoyado, cartel, enElCuadro, plancha } from '#dominio/montaje/cuadro.ts';
import type { Cuadro } from '#dominio/montaje/cuadro.ts';
import { caja, flecha, letra, pasosDe, tarjeta, verTodo } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import {
  BLOQUES,
  bolitas,
  CUAL_SE_BORRA,
  DEL_PUNTO,
  DESDE_EL_PUNTO,
  enTresCifras,
  GASTADAS,
  HOJAS,
  juntasCon,
  MEZCLADAS,
  POR_HOJA,
  salenDe,
  SIN_LA_BORRADA,
  SOLO_DOS,
  TRAMO,
  TROZOS,
} from './mezcla.ts';
import type { EnC0, Entrada } from './mezcla.ts';

/* — Lo que puede cambiar ———————————————————————————————————————————————————————————————— */

type Fila = 'detras' | 'delante';
/** Las dos personas que pagan a la vez, y por dónde va la fila de cada una. */
type Lugar = 'registro' | 'c0' | 'hoja' | 'disco';
type Luz =
  | 'cursor'
  | 'vieja'
  | 'tramo'
  | 'nueva'
  | 'c0'
  | 'se-vacia'
  | 'se-llena'
  | 'por-mezclar'
  | 'escrito'
  | 'viejo'
  | 'registro'
  | 'punto';

interface Mesa {
  /** De la hoja vieja, las filas que quedan por juntar. */
  readonly vieja: number;
  /** Las que hay en la ventana del cursor. */
  readonly tramo: 'nada' | 'diez' | 'con-la-marca' | 'dos';
  /** De la hoja nueva, las casillas que ya están escritas. */
  readonly nueva: number;
  /** Las hojas que le quedan a un cajón y las que lleva el otro. */
  readonly quedan: number;
  readonly lleva: number;
  /** Nadie más puede leer ni cambiar las dos hojas. */
  readonly cerradas?: true;
}

interface Disco {
  /** La fila de la que se lee en esta vuelta. Lo nuevo se escribe en la otra. */
  readonly lee: Fila;
  /** Los bloques nuevos que hay escritos. */
  readonly nuevos: number;
  /** El primero de los viejos que todavía harían falta después de un corte. */
  readonly guarda: number;
  /** El último de los nuevos se ha quedado a medio escribir. */
  readonly roto?: true;
  /** Lo nuevo se escribe en el sitio de lo viejo, y no hay otra fila. */
  readonly encima?: true;
  /** Los dos bloques de la mesa, escritos como estaban. */
  readonly medios?: true;
  /** Lleva una parte pequeña de filas nuevas. */
  readonly pocas?: true;
  /** El último de los viejos lleva la fila que se ha borrado. */
  readonly conLaBorrada?: true;
}

interface Punto {
  /** La copia de C₀, tal como estaba cuando el cursor iba por ese bloque. */
  readonly copia: number;
  /** El bloque por el que se apuntó que iba el cursor. */
  readonly cursor: number;
  /** Los apuntes del registro que no están en la copia. */
  readonly despues: number;
}

interface Busca {
  readonly quien: string;
  /** Hasta dónde ha llegado la pregunta. */
  readonly hasta: 'c0' | 'por-mezclar' | 'nuevo' | 'marca' | 'candado' | 'hoja' | 'cajon';
}

export interface Estado {
  /** Los bloques que el cursor ha dejado atrás en esta vuelta. */
  readonly va: number;
  /** Se ha ido la luz. */
  readonly apagada?: true;
  readonly c0: EnC0 | null;
  /** El tramo ya se ha quitado de C₀. */
  readonly sinTramo?: true;
  readonly mesa: Mesa | null;
  readonly disco: Disco;
  readonly punto: Punto;
  readonly eva?: Lugar;
  readonly leo?: Lugar;
  /** En C₀ hay una marca que borra una fila del disco. */
  readonly marca?: true;
  readonly busca?: Busca;
  readonly luz?: Luz;
}

const MEDIA = BLOQUES / 2;
const MESA: Mesa = {
  vieja: POR_HOJA,
  tramo: 'diez',
  nueva: POR_HOJA,
  quedan: HOJAS - GASTADAS - 1,
  lleva: salenDe(GASTADAS),
};
const DISCO: Disco = { lee: 'detras', nuevos: MEDIA, guarda: DEL_PUNTO };
const PUNTO: Punto = { copia: DEL_PUNTO, cursor: DEL_PUNTO, despues: DESDE_EL_PUNTO };
export const REPOSO: Estado = { va: MEDIA, c0: { va: MEDIA }, mesa: MESA, disco: DISCO, punto: PUNTO };

/** A mitad de la vuelta, con lo que cambie en la mesa y lo demás. */
const conLaMesa = (mesa: Partial<Mesa>, resto: Partial<Estado> = {}): Estado => ({
  ...REPOSO,
  mesa: { ...MESA, ...mesa },
  ...resto,
});
/** Antes de coger la hoja vieja que toca, que sigue en su cajón. */
const SIN_COGERLA = { vieja: 0, tramo: 'nada', nueva: 0, quedan: MESA.quedan + 1 } as const;
/** Con la mitad de la hoja vieja ya en la nueva, que nadie más puede leer todavía. */
const A_MEDIAS = { vieja: POR_HOJA / 2, nueva: juntasCon(POR_HOJA / 2), cerradas: true } as const;
/** Mientras se vacía un bloque y se llena otro, el nuevo no está en el disco. */
const SIN_ESCRIBIR: Disco = { ...DISCO, nuevos: MEDIA - 1 };
/** El cursor, en una punta. Hace un rato que se hizo el último punto de control. */
const AL_FINAL: Estado = {
  va: BLOQUES,
  c0: { va: BLOQUES },
  mesa: null,
  disco: { lee: 'detras', nuevos: BLOQUES, guarda: BLOQUES - 2 },
  punto: { copia: BLOQUES - 2, cursor: BLOQUES - 2, despues: DESDE_EL_PUNTO },
};
/** Recién hecho: no hay nada en el registro que no esté en la copia, y ningún viejo hace falta. */
const recienHecho = (va: number): Punto => ({ copia: va, cursor: va, despues: 0 });
/** Con la memoria perdida, y el cursor otra vez donde decía el punto de control. */
const DESDE_LA_COPIA: Estado = { ...REPOSO, va: DEL_PUNTO, c0: { va: DEL_PUNTO }, mesa: null };
const LO_DE_DESPUES = { va: DEL_PUNTO, despues: MEDIA - DEL_PUNTO } as const;
const SIN_LUZ = { apagada: true, c0: null, mesa: null } as const;
/** Con la quinta parte de memoria, dos bloques se mezclan en la quinta parte del tiempo. */
const CON_MENOS = {
  c0: { va: MEDIA, entre: 5 },
  punto: { ...PUNTO, despues: Math.round(DESDE_EL_PUNTO / 5) },
} as const;
/** De dos en dos, con las filas nuevas de 25 hojas no se llena todavía ninguna más. */
const CON_DOS = { tramo: 'dos', lleva: GASTADAS } as const;

export const estadoDelPaso = pasosDe<Estado>({
  'un-paso': [
    conLaMesa(SIN_COGERLA, { luz: 'cursor' }),
    conLaMesa({ tramo: 'nada', nueva: 0 }, { luz: 'vieja' }),
    conLaMesa({ nueva: 0 }, { luz: 'tramo' }),
    conLaMesa({}, { luz: 'nueva' }),
    conLaMesa({}, { sinTramo: true, luz: 'c0' }),
  ],
  'un-bloque': [
    conLaMesa({ quedan: 0, lleva: HOJAS - 1 }, { disco: SIN_ESCRIBIR, luz: 'por-mezclar' }),
    conLaMesa({ quedan: HOJAS - 1, lleva: 1 }, { disco: SIN_ESCRIBIR, luz: 'se-vacia' }),
    conLaMesa({ quedan: 4, lleva: HOJAS - 2 }, { disco: SIN_ESCRIBIR, luz: 'se-llena' }),
    conLaMesa({ quedan: 2, lleva: 0 }, { luz: 'escrito' }),
    conLaMesa({ quedan: 0, lleva: 2 }, { luz: 'viejo' }),
  ],
  'dos-filas': [
    conLaMesa({}, { eva: 'registro', leo: 'registro', disco: SIN_ESCRIBIR, luz: 'registro' }),
    conLaMesa({}, { eva: 'c0', leo: 'c0', disco: SIN_ESCRIBIR }),
    conLaMesa(
      { quedan: HOJAS - 1, lleva: salenDe(HOJAS) - HOJAS },
      { eva: 'hoja', leo: 'c0', disco: SIN_ESCRIBIR },
    ),
    conLaMesa({ quedan: 3, lleva: 0 }, { eva: 'disco', leo: 'c0' }),
    { ...AL_FINAL, eva: 'disco', leo: 'c0' },
  ],
  'fin-de-vuelta': [
    { ...AL_FINAL, luz: 'cursor' },
    { ...AL_FINAL, disco: { ...AL_FINAL.disco, guarda: BLOQUES }, punto: recienHecho(BLOQUES) },
    {
      ...AL_FINAL,
      va: 0,
      c0: { va: 0 },
      disco: { lee: 'delante', nuevos: 0, guarda: 0 },
      punto: recienHecho(0),
      luz: 'cursor',
    },
    { ...REPOSO, disco: { ...DISCO, lee: 'delante' } },
  ],
  buscar: [
    { ...REPOSO, busca: { quien: 'Ada', hasta: 'c0' } },
    { ...REPOSO, busca: { quien: 'Ada', hasta: 'por-mezclar' } },
    { ...AL_FINAL, busca: { quien: 'Ada', hasta: 'c0' } },
    { ...AL_FINAL, busca: { quien: 'Ada', hasta: 'nuevo' } },
  ],
  'buscar-en-la-hoja': [
    conLaMesa(A_MEDIAS),
    conLaMesa(A_MEDIAS, { busca: { quien: 'Noa', hasta: 'candado' } }),
    conLaMesa({ vieja: 0 }, { sinTramo: true, busca: { quien: 'Noa', hasta: 'hoja' } }),
    // La siguiente hoja nueva empieza con las que no cabían en la de Noa.
    conLaMesa(
      { tramo: 'nada', nueva: MEZCLADAS.length - POR_HOJA, quedan: MESA.quedan - 1, lleva: MESA.lleva + 1 },
      { busca: { quien: 'Noa', hasta: 'cajon' } },
    ),
  ],
  borrar: [
    conLaMesa(SIN_COGERLA, { marca: true }),
    conLaMesa(SIN_COGERLA, { marca: true, busca: { quien: 'Sara', hasta: 'marca' } }),
    conLaMesa({ tramo: 'con-la-marca', nueva: 0 }, { luz: 'tramo' }),
    conLaMesa({ tramo: 'con-la-marca' }, { sinTramo: true, luz: 'nueva' }),
    conLaMesa({ tramo: 'nada', quedan: 0, lleva: 2 }, { disco: { ...DISCO, conLaBorrada: true } }),
  ],
  guardar: [
    { ...REPOSO, punto: { ...PUNTO, copia: MEDIA } },
    { ...REPOSO, punto: { ...PUNTO, copia: MEDIA }, disco: { ...DISCO, medios: true } },
    { ...REPOSO, punto: recienHecho(MEDIA), disco: { ...DISCO, medios: true }, luz: 'punto' },
    { ...REPOSO, punto: recienHecho(MEDIA), disco: { ...DISCO, medios: true, guarda: MEDIA } },
  ],
  'se-va-la-luz': [
    { ...REPOSO, ...SIN_LUZ },
    { ...DESDE_LA_COPIA, luz: 'punto' },
    { ...DESDE_LA_COPIA, c0: LO_DE_DESPUES, luz: 'registro' },
    { ...DESDE_LA_COPIA, c0: LO_DE_DESPUES, disco: { ...DISCO, nuevos: DEL_PUNTO } },
    { ...REPOSO, luz: 'cursor' },
  ],
  'encima-de-lo-viejo': [
    { ...REPOSO, disco: { ...SIN_ESCRIBIR, encima: true } },
    { ...REPOSO, ...SIN_LUZ, disco: { ...DISCO, encima: true, roto: true } },
    { ...DESDE_LA_COPIA, c0: LO_DE_DESPUES, disco: { ...DISCO, encima: true, roto: true }, luz: 'registro' },
    { ...REPOSO, ...SIN_LUZ, disco: { ...DISCO, roto: true }, luz: 'viejo' },
  ],
  'menos-memoria': [
    conLaMesa({ ...SIN_COGERLA, lleva: GASTADAS }, { ...CON_MENOS, luz: 'c0' }),
    conLaMesa({ ...CON_DOS, nueva: 0 }, { ...CON_MENOS, luz: 'tramo' }),
    conLaMesa(CON_DOS, { ...CON_MENOS, luz: 'nueva' }),
    conLaMesa(CON_DOS, { ...CON_MENOS, disco: { ...DISCO, pocas: true } }),
  ],
}) satisfies EstadoDelPaso<Estado>;

/** Lo de C₁ es de papel, y lo que llega de C₀, de cobre. También cuando ya están en la misma hoja. */
const VIEJO = ['ceramica', 0.35] as const satisfies readonly [Material, number];
const NUEVO = ['cobre', 0.1] as const satisfies readonly [Material, number];
/** Lo que se borra y la marca que lo borra van del mismo negro. */
const BORRADO = ['resina', 0.1] as const satisfies readonly [Material, number];

/* — Dónde cae cada cosa ——————————————————————————————————————————————————————————————————— */

const ANCHO = 46;
const LARGO = 1.86;
/** El hueco que deja el cursor entre lo que ha pasado y lo que le queda. */
const HUECO = 2.6;
const IZQUIERDA = -(BLOQUES * LARGO + HUECO) / 2;
const xDelCursor = (va: number): number => IZQUIERDA + va * LARGO + HUECO / 2;
const xDelBloque = (cual: number, va: number): number =>
  IZQUIERDA + (cual + 0.5) * LARGO + (cual >= va ? HUECO : 0);
const xDelTrozo = (i: number): number => -ANCHO / 2 + ((i + 0.5) * ANCHO) / TROZOS;
const Z = { detras: 6.2, delante: 9, registro: 11.4, punto: 14.2 } as const;
const laOtra = (fila: Fila): Fila => (fila === 'detras' ? 'delante' : 'detras');

/* — C₀ ———————————————————————————————————————————————————————————————————————————————— */

const GRANO = 0.42;
const C0 = { delante: -4.8, fondo: 5.2, alto: 0.45 } as const;
/** El trozo en el que están las que toca coger ahora. */
const EL_TRAMO = TROZOS / 2;
/** Dónde caen las filas de Eva y de Leo: a un bloque del cursor, una por cada lado. Y la que busca Ada, más lejos. */
const TROZO = { eva: EL_TRAMO + 3, leo: EL_TRAMO - 4, ada: 70 } as const;

/** Unas bolitas puestas en columnas, una por trozo. El dibujo solo vuelve a leerlas si cambia el número de edición. */
function granos(
  id: string,
  pieza: string,
  cuantas: readonly number[],
  { x0 = 0, y, z, escala = 1 }: { x0?: number; y: number; z: number; escala?: number },
  luz = 0,
): Solido {
  const diametro = GRANO * escala;
  const puntos = cuantas.flatMap((unas, i) =>
    Array.from({ length: unas }, (_, j) => [
      x0 + xDelTrozo(i) * escala,
      y + diametro / 2,
      z - j * diametro * 1.05,
      1,
    ]).flat(),
  );
  return {
    id,
    pieza,
    forma: 'nube',
    en: [0, 0, 0],
    diametro,
    material: NUEVO[0],
    tono: NUEVO[1],
    luz,
    puntos: Float32Array.from(puntos),
    edicion: cuantas.reduce((suma, unas, i) => suma + unas * (i + 1) * (i + 7), 1),
  };
}
/** Una fila que no hay que perder de vista entre las demás. */
const granoSuelto = (id: string, trozo: number, [material, tono]: readonly [Material, number], luz: number) =>
  ({
    id,
    pieza: 'memoria/c0',
    forma: 'esfera',
    en: [xDelTrozo(trozo), C0.alto, C0.delante - 0.6],
    mide: [0.95, 0.95, 0.95],
    material,
    tono,
    luz,
  }) as const satisfies Solido;

function c0({ c0: hay, mesa, sinTramo, luz, eva, leo, marca, busca, apagada }: Estado): readonly Solido[] {
  const entre = hay?.entre ?? 1;
  const cuantas = hay === null ? [] : bolitas(hay);
  const aparte = mesa === null ? -1 : EL_TRAMO;
  const elTramo = cuantas.map((unas, i) => (i === aparte ? unas : 0));
  const fondo = entre === 1 ? C0.fondo : 1.3;
  const encendido = luz === 'c0' ? 0.25 : 0;
  return [
    caja('c0', 'memoria/c0', [0, 0, C0.delante - fondo / 2], [ANCHO + 0.8, C0.alto, fondo], 'resina', {
      tono: apagada === true ? 0 : 0.3,
    }),
    ...(hay === null
      ? []
      : [
          granos(
            'c0/filas',
            'memoria/c0',
            cuantas.map((unas, i) => (i === aparte ? 0 : unas)),
            { y: C0.alto, z: C0.delante - 0.6 },
            encendido,
          ),
        ]),
    ...(aparte < 0 || sinTramo === true
      ? []
      : [
          granos(
            'c0/tramo',
            'memoria/c0/tramo',
            elTramo,
            { y: C0.alto, z: C0.delante - 0.6 },
            luz === 'tramo' ? 0.6 : 0,
          ),
        ]),
    ...(eva === 'c0' ? [granoSuelto('c0/eva', TROZO.eva, NUEVO, 0.9)] : []),
    ...(leo === 'c0' ? [granoSuelto('c0/leo', TROZO.leo, NUEVO, 0.9)] : []),
    ...(marca === true
      ? [
          granoSuelto('c0/marca', TROZO.eva, BORRADO, 0),
          cartel(
            'c0/marca/rotulo',
            'memoria/c0',
            [4.4, 0, -10.3],
            { renglones: ['−035'], cuerpo: 1.5, material: BORRADO[0], tinta: 'claro' },
            { tono: BORRADO[1] },
          ),
        ]
      : []),
    ...(busca?.quien === 'Ada' && busca.hasta === 'c0' ? [granoSuelto('c0/ada', TROZO.ada, NUEVO, 0.9)] : []),
    cartel('c0/rotulo', 'memoria/c0', [17.4, 0, -11.2], { renglones: ['C₀'], cuerpo: 1.9 }),
  ];
}

/* — La mesa ——————————————————————————————————————————————————————————————————————————— */

const COLUMNAS = 25;
const CELDA = 0.36;
const HOJA = {
  ancho: COLUMNAS * CELDA + 0.7,
  alto: (POR_HOJA / COLUMNAS) * CELDA + 1.9,
  grados: 34,
} as const;
const LA_VIEJA: Cuadro = apoyado([6.6, 0, 2.6], HOJA);
const LA_NUEVA: Cuadro = apoyado([-6.6, 0, 2.6], HOJA);
const enLaCasilla = (cuadro: Cuadro, i: number, sale = 0.2): V3 =>
  enElCuadro(
    cuadro,
    (-(COLUMNAS - 1) / 2 + (i % COLUMNAS)) * CELDA,
    -HOJA.alto / 2 + 1.55 + CELDA / 2 + Math.floor(i / COLUMNAS) * CELDA,
    sale,
  );

type Casilla = 'vieja' | 'nueva' | 'borrada' | null;

/** Una hoja con sus 250 entradas. `cuales` dice qué hay en cada casilla, y `null` es que ahí no hay nada. */
function hoja(
  id: string,
  pieza: string,
  cuadro: Cuadro,
  titulo: string,
  cuales: readonly Casilla[],
  luz: number,
): readonly Solido[] {
  const giro: V3 = [cuadro.grados, 0, 0];
  const casilla = (
    cual: string,
    en: V3,
    [material, tono]: readonly [Material, number],
    abulta: number,
    suya: number,
  ) =>
    caja(`${id}/${cual}`, pieza, en, [CELDA * 0.86, abulta, CELDA * 0.86], material, {
      giro,
      tono,
      canto: 0,
      luz: suya,
    });
  /** Las viejas llenan los renglones. Las demás abultan más, y cada una tapa la casilla en la que ha caído. */
  const renglones: readonly Solido[] = Array.from({ length: POR_HOJA / COLUMNAS }, (_, fila) => {
    const suyas = cuales.slice(fila * COLUMNAS, (fila + 1) * COLUMNAS);
    const primera = suyas.findIndex((una) => una !== null);
    const cuantas = suyas.filter((una) => una !== null).length;
    return cuantas === 0
      ? []
      : [
          {
            ...casilla(
              `viejas/${String(fila)}`,
              enLaCasilla(cuadro, fila * COLUMNAS + primera),
              VIEJO,
              0.08,
              luz * 0.4,
            ),
            copias: { cuantas: [cuantas, 1, 1] as const, paso: [CELDA, 0, 0] as const },
          },
        ];
  }).flat();
  return [
    plancha(id, pieza, cuadro, 0.2, 'papel', { tono: 0.35, luz: luz * 0.3 }),
    caja(
      `${id}/titulo`,
      pieza,
      enElCuadro(cuadro, 0, -HOJA.alto / 2 + 0.72, 0.2),
      [HOJA.ancho, 0.1, 1.25],
      'carton',
      { giro, tono: 0.15, impresos: [letra(titulo, 0.96)] },
    ),
    ...renglones,
    ...cuales.flatMap((una, i) => {
      if (una === 'nueva') return [casilla(`nuevas/${String(i)}`, enLaCasilla(cuadro, i), NUEVO, 0.26, luz)];
      return una === 'borrada'
        ? [casilla(`borrada/${String(i)}`, enLaCasilla(cuadro, i), BORRADO, 0.26, 0)]
        : [];
    }),
  ];
}

/** Un candado en la esquina de una hoja: mientras está, no la puede tocar nadie más. */
function candado(id: string, pieza: string, cuadro: Cuadro): readonly Solido[] {
  const giro: V3 = [cuadro.grados, 0, 0];
  const [x, y] = [HOJA.ancho / 2 - 1.1, -HOJA.alto / 2 + 0.85];
  return [
    caja(`${id}/candado`, pieza, enElCuadro(cuadro, x, y, 0.3), [1.3, 0.5, 0.95], 'oro', { giro }),
    {
      id: `${id}/candado/arco`,
      pieza,
      forma: 'hilo',
      en: enElCuadro(cuadro, x - 0.42, y - 0.45, 0.55),
      hasta: enElCuadro(cuadro, x + 0.42, y - 0.45, 0.55),
      radio: 0.13,
      arco: 0.95,
      material: 'aluminio',
      tono: 0.2,
    },
  ];
}

/** Un bloque en la memoria: un cajón de 64 fichas, con las que quedan o las que lleva. */
function cajon(
  id: string,
  pieza: string,
  x: number,
  fichas: number,
  lado: 'izquierda' | 'derecha',
  luz: number,
): readonly Solido[] {
  const [largo, hondo] = [10.6, 4.4];
  const paso = (largo - 1) / HOJAS;
  const primera = lado === 'derecha' ? largo / 2 - 0.5 - (fichas - 0.5) * paso : -largo / 2 + 0.5 + paso / 2;
  const pared = (cual: string, en: V3, mide: V3): Solido =>
    caja(`${id}/${cual}`, pieza, en, mide, 'carton', { tono: -0.25 });
  return [
    caja(id, pieza, [x, 0, 0], [largo, 0.3, hondo], 'carton', { tono: -0.25 }),
    pared('fondo', [x, 0, -hondo / 2], [largo, 1.9, 0.25]),
    pared('izquierda', [x - largo / 2, 0, 0], [0.25, 1.9, hondo]),
    pared('derecha', [x + largo / 2, 0, 0], [0.25, 1.9, hondo]),
    caja(`${id}/frente`, pieza, [x, 0, hondo / 2 + 0.1], [largo + 0.25, 1.5, 0.3], 'carton', { tono: -0.1 }),
    cartel(`${id}/rotulo`, pieza, [x, 0, hondo / 2 + 1.8], {
      renglones: ['64 hojas'],
      cuerpo: 0.95,
      grados: 40,
    }),
    ...(fichas === 0
      ? []
      : [
          {
            ...caja(
              `${id}/fichas`,
              pieza,
              [x + primera, 0.3, -0.1],
              [paso * 0.55, 2.7, hondo - 0.7],
              'papel',
              { tono: 0.3, canto: 0, luz },
            ),
            copias: { cuantas: [fichas, 1, 1] as const, paso: [paso, 0, 0] as const },
          },
        ]),
  ];
}

/** Las que se están juntando ahora. Cuando se quitan de C₀ dejan también la ventana. */
const enLaVentana = ({ mesa, sinTramo }: Estado): Mesa['tramo'] =>
  mesa === null || sinTramo === true ? 'nada' : mesa.tramo;

/** La ventana del cursor: una bandeja con sitio para diez fichas, que llevan las tres últimas cifras de su cuenta. */
function ventana(estado: Estado): readonly Solido[] {
  const pieza = 'memoria/c0/tramo';
  const tramo = enLaVentana(estado);
  const luz = estado.luz === 'tramo' ? 0.6 : 0;
  const suyas = tramo === 'nada' ? [] : tramo === 'dos' ? SOLO_DOS : TRAMO;
  const [primera, paso] = [-3.6, 0.72];
  return [
    caja('tramo', pieza, [0, 0.95, primera + 4.5 * paso], [1.7, 0.1, 10 * paso + 0.1], 'aluminio', {
      tono: -0.1,
    }),
    ...suyas.map((cuenta, i) => {
      const esLaMarca = tramo === 'con-la-marca' && i === 5;
      const [material, tono] = esLaMarca ? BORRADO : [NUEVO[0], 0.35];
      const sitio = tramo === 'dos' ? 4 + i : i;
      return caja(
        `tramo/${String(sitio)}`,
        pieza,
        [0, 1.05, primera + sitio * paso],
        [1.5, 0.35, 0.62],
        material,
        {
          tono,
          luz: esLaMarca ? 0 : luz,
          impresos: [
            esLaMarca ? letra('−035', 0.5, [0, 0], { tinta: 'claro' }) : letra(enTresCifras(cuenta), 0.5),
          ],
        },
      );
    }),
  ];
}

/** Lo que hay escrito en las dos hojas. De la vieja se van gastando las primeras, y la nueva se llena por el principio. */
function lasDosHojas(estado: Estado, mesa: Mesa): readonly Solido[] {
  const { tramo, vieja, nueva, cerradas } = mesa;
  const { luz } = estado;
  const caben = (juntas: readonly Entrada[]): readonly Casilla[] =>
    juntas.slice(0, POR_HOJA).map((una, i): Casilla => {
      if (i >= nueva) return null;
      return una.nueva && (tramo !== 'dos' || SOLO_DOS.includes(una.cuenta)) ? 'nueva' : 'vieja';
    });
  /** La que se borra se queda en la vieja: lo que hace la mezcla es no copiarla. */
  const deLaVieja = Array.from({ length: POR_HOJA }, (_, i): Casilla => {
    if (i < POR_HOJA - vieja) return null;
    return i === CUAL_SE_BORRA && tramo === 'con-la-marca' ? 'borrada' : 'vieja';
  });
  return [
    ...hoja('vieja', 'memoria/se-vacia/hoja', LA_VIEJA, 'la vieja', deLaVieja, luz === 'vieja' ? 0.6 : 0),
    ...hoja(
      'nueva',
      'memoria/se-llena/hoja',
      LA_NUEVA,
      'la nueva',
      caben(tramo === 'con-la-marca' ? SIN_LA_BORRADA : MEZCLADAS),
      luz === 'nueva' ? 0.8 : 0,
    ),
    ...(cerradas === true
      ? [
          ...candado('vieja', 'memoria/se-vacia/hoja', LA_VIEJA),
          ...candado('nueva', 'memoria/se-llena/hoja', LA_NUEVA),
        ]
      : []),
  ];
}

function laMesa(estado: Estado): readonly Solido[] {
  const { mesa, luz, disco } = estado;
  if (mesa === null) return [];
  const lee = disco.lee;
  const escribe = disco.encima === true ? lee : laOtra(lee);
  return [
    ...cajon('se-vacia', 'memoria/se-vacia', 17.8, mesa.quedan, 'derecha', luz === 'se-vacia' ? 0.45 : 0),
    ...cajon('se-llena', 'memoria/se-llena', -17.8, mesa.lleva, 'izquierda', luz === 'se-llena' ? 0.45 : 0),
    ...lasDosHojas(estado, mesa),
    ...ventana(estado),
    ...flecha(
      'se-lee',
      'disco/por-mezclar',
      [xDelBloque(MEDIA, MEDIA), 1, Z[lee] - 0.9],
      [12.9, 1, 2.6],
      { radio: 0.14, arco: lee === 'detras' ? 0.5 : 1.4 },
      { luz: luz === 'se-vacia' ? 0.8 : 0 },
    ),
    ...flecha(
      'se-escribe',
      'memoria/se-llena',
      [-12.9, 1, 2.6],
      [xDelBloque(MEDIA - 1, MEDIA), 1, Z[escribe] - 0.7],
      { radio: 0.14, arco: escribe === 'delante' ? 1.2 : 0.6 },
      { luz: luz === 'escrito' ? 0.8 : 0 },
    ),
  ];
}

/* — El disco —————————————————————————————————————————————————————————————————————————— */

const MIDE: V3 = [LARGO - 0.22, 0.9, 2.1];

/** Un bloque escrito, con las filas que le llegaron de C₀. Si se ha quedado a medias, solo tiene la primera mitad. */
function bloque(
  id: string,
  pieza: string,
  [x, , z]: V3,
  { franjas, mitad = false, luz = 0 }: { franjas: 0 | 1 | 4; mitad?: boolean; luz?: number },
): readonly Solido[] {
  const largo = mitad ? MIDE[0] * 0.46 : MIDE[0];
  const centro = mitad ? x - (MIDE[0] - largo) / 2 : x;
  const cuantas = mitad ? Math.ceil(franjas / 2) : franjas;
  return [
    caja(id, pieza, [centro, 0, z], [largo, MIDE[1], MIDE[2]], VIEJO[0], { tono: VIEJO[1], luz }),
    ...(cuantas === 0
      ? []
      : [
          {
            ...caja(`${id}/lo-nuevo`, pieza, [x - 0.5, MIDE[1], z], [0.1, 0.07, MIDE[2]], NUEVO[0], {
              tono: NUEVO[1],
              luz,
            }),
            copias: { cuantas: [cuantas, 1, 1] as const, paso: [0.33, 0, 0] as const },
          },
        ]),
  ];
}

/** Lo que hay en un sitio de la fila de la que se lee: un bloque sin mezclar, uno que ya no vale, o nada. */
function delQueSeLee({ va, disco, luz }: Estado, i: number): readonly Solido[] {
  const { lee, guarda, encima, roto, conLaBorrada, pocas } = disco;
  const [id, en] = [`bloque/${lee}/${String(i)}`, [xDelBloque(i, va), 0, Z[lee]] as const];
  if (encima === true && i < disco.nuevos) {
    const aMedias = roto === true && i === disco.nuevos - 1;
    return [
      ...bloque(id, 'disco/recien-escritos', en, { franjas: pocas === true ? 1 : 4, mitad: aMedias }),
      ...(aMedias
        ? [
            caja(
              `${id}/resto`,
              'disco/viejos',
              [en[0] + MIDE[0] * 0.27, 0, en[2]],
              [MIDE[0] * 0.46, MIDE[1], MIDE[2]],
              VIEJO[0],
              { tono: -0.3 },
            ),
          ]
        : []),
    ];
  }
  if (i >= va)
    return bloque(id, 'disco/por-mezclar', en, {
      franjas: 0,
      luz: luz === 'por-mezclar' && i === va ? 0.6 : 0,
    });
  if (i < guarda) return [libre(lee, i, en)];
  return [
    caja(id, 'disco/viejos', en, [MIDE[0], 0.4, MIDE[2]], VIEJO[0], {
      tono: -0.6,
      luz: luz === 'viejo' && i === va - 1 ? 0.6 : 0,
    }),
    ...(conLaBorrada === true && i === va - 1
      ? [
          caja(`${id}/borrada`, 'disco/viejos', [en[0], 0.4, en[2]], [0.16, 0.12, MIDE[2]], BORRADO[0], {
            tono: BORRADO[1],
          }),
        ]
      : []),
  ];
}
/** Un sitio en el que se puede escribir. */
const libre = (fila: Fila, i: number, en: V3): Solido =>
  caja(`sitio/${fila}/${String(i)}`, 'disco', en, [MIDE[0], 0.06, MIDE[2]], 'resina', { tono: 0.45 });

/** Y en la fila en la que se escribe: uno nuevo, o el sitio que lo espera. */
function delQueSeEscribe({ va, disco, luz }: Estado, i: number): readonly Solido[] {
  const { lee, nuevos, roto, medios, pocas } = disco;
  const fila = laOtra(lee);
  const [id, en] = [`bloque/${fila}/${String(i)}`, [xDelBloque(i, va), 0, Z[fila]] as const];
  if (i < nuevos)
    return bloque(id, 'disco/recien-escritos', en, {
      franjas: pocas === true ? 1 : 4,
      mitad: roto === true && i === nuevos - 1,
      luz: luz === 'escrito' && i === nuevos - 1 ? 0.6 : 0,
    });
  // Los dos de la mesa, escritos a medias en sitios nuevos: el que se llenaba, y lo que quedaba del que se vaciaba.
  if (medios === true && i < nuevos + 2)
    return [
      libre(fila, i, en),
      ...bloque(id, 'disco/recien-escritos', en, { franjas: i === nuevos ? 4 : 0, mitad: true }),
    ];
  return [libre(fila, i, en)];
}

const APUNTES = TROZOS;
const PASO_DEL_APUNTE = 0.36;
const xDelApunte = (i: number): number => -22.7 + i * PASO_DEL_APUNTE;

/** Unos apuntes seguidos del registro. */
const apuntes = (id: string, desde: number, cuantos: number, tono: number, luz: number): readonly Solido[] =>
  cuantos === 0
    ? []
    : [
        {
          ...caja(
            `registro/${id}`,
            'disco/registro',
            [xDelApunte(desde), 0.35, Z.registro],
            [0.24, 0.1, 1],
            NUEVO[0],
            { tono, canto: 0, luz },
          ),
          copias: { cuantas: [cuantos, 1, 1], paso: [PASO_DEL_APUNTE, 0, 0] },
        },
      ];

/** El registro no está ordenado por la clave. Va creciendo por el final. */
function registro({ punto, luz, eva, leo }: Estado): readonly Solido[] {
  const guardados = APUNTES - punto.despues;
  return [
    caja('registro', 'disco/registro', [-6, 0, Z.registro], [34, 0.35, 1.3], 'papel', { tono: 0.1 }),
    ...apuntes('guardadas', 0, guardados, 0.75, 0),
    ...apuntes(
      'filas',
      guardados,
      punto.despues,
      NUEVO[1],
      luz === 'registro' && eva === undefined && leo === undefined ? 0.7 : 0,
    ),
    ...(eva === undefined ? [] : apuntes('eva', APUNTES, 1, NUEVO[1], eva === 'registro' ? 0.9 : 0)),
    ...(leo === undefined ? [] : apuntes('leo', APUNTES + 1, 1, NUEVO[1], leo === 'registro' ? 0.9 : 0)),
    cartel('registro/rotulo', 'disco/registro', [15.2, 0, Z.registro + 2.2], {
      renglones: ['registro'],
      cuerpo: 1.3,
    }),
  ];
}

/** La copia de C₀, en pequeño, con el cursor donde estaba entonces, y hasta dónde del registro llega. */
function puntoDeControl({ punto, luz, c0: hay }: Estado): readonly Solido[] {
  const escala = 0.38;
  const x0 = 1.2;
  const pieza = 'disco/punto-de-control';
  const encendido = luz === 'punto' ? 0.8 : 0.35;
  return [
    caja('punto', pieza, [x0, 0, Z.punto], [ANCHO * escala + 0.5, 0.25, 2.3], 'resina', { tono: 0.3 }),
    granos('punto/copia', pieza, bolitas({ va: punto.copia, entre: hay?.entre ?? 1 }), {
      x0,
      y: 0.25,
      z: Z.punto + 0.95,
      escala,
    }),
    caja(
      'punto/cursor',
      pieza,
      [x0 + xDelTrozo((punto.cursor / BLOQUES) * TROZOS - 0.5) * escala, 0.25, Z.punto],
      [0.12, 0.5, 2.3],
      'dato',
      { luz: encendido },
    ),
    caja(
      'punto/hasta',
      pieza,
      [xDelApunte(APUNTES - punto.despues) - PASO_DEL_APUNTE / 2, 0.35, Z.registro],
      [0.12, 0.9, 1.5],
      'dato',
      { luz: encendido },
    ),
    cartel('punto/rotulo', pieza, [-11.7, 0, Z.punto + 1.95], {
      renglones: ['punto de', 'control'],
      cuerpo: 1.05,
    }),
  ];
}

function elDisco(estado: Estado): readonly Solido[] {
  const sitios = Array.from({ length: BLOQUES }, (_, i) => i);
  return [
    ...sitios.flatMap((i) => delQueSeLee(estado, i)),
    ...(estado.disco.encima === true ? [] : sitios.flatMap((i) => delQueSeEscribe(estado, i))),
    ...registro(estado),
    ...puntoDeControl(estado),
    cartel('c1/rotulo', 'disco', [21.6, 0, Z.registro + 3], { renglones: ['C₁'], cuerpo: 1.9 }),
  ];
}

/* — El cursor ————————————————————————————————————————————————————————————————————————— */

/** Como el de una regla de cálculo: un marco que se desliza por encima, con la línea en medio. */
function cursor(estado: Estado): readonly Solido[] {
  const { va, apagada, luz } = estado;
  if (apagada === true) return [];
  const [x, suya] = [xDelCursor(va), luz === 'cursor' ? 0.6 : 0];
  const [atras, delante] = [-10.6, 10.4];
  const [z, largo] = [(atras + delante) / 2, delante - atras];
  const lado = (id: string, aparta: number): Solido =>
    caja(`cursor/${id}`, 'cursor', [x + aparta, 1.45, z], [0.2, 0.3, largo], 'aluminio', {
      tono: 0.2,
      luz: suya,
    });
  const travesano = (id: string, donde: number): Solido =>
    caja(`cursor/${id}`, 'cursor', [x, 0, donde], [2.5, 1.9, 0.6], 'aluminio', { tono: 0.2, luz: suya });
  const linea = (id: string, de: number, a: number): Solido =>
    caja(`cursor/linea/${id}`, 'cursor', [x, 1.5, (de + a) / 2], [0.09, 0.12, a - de], 'dato', {
      luz: Math.max(0.6, suya),
    });
  // Donde están las fichas del tramo no hay línea: taparía sus cifras.
  const conFichas = enLaVentana(estado) !== 'nada';
  return [
    lado('izquierda', -1),
    lado('derecha', 1),
    travesano('atras', atras),
    travesano('delante', delante),
    linea('atras', -10.3, conFichas ? -4.5 : 3.8),
    linea('delante', 3.8, 10),
  ];
}

/* — Quien paga y quien pregunta ———————————————————————————————————————————————————————————— */

/** La fila de cada persona lleva su nombre, y va por donde va su fila. */
function susFilas({ eva, leo }: Estado): readonly Solido[] {
  const cuerpo = 1.5;
  const suBloque = xDelBloque(MEDIA - 1, MEDIA);
  const fila = (id: 'eva' | 'leo', nombre: string, donde: Lugar | undefined): readonly Solido[] => {
    const lado = id === 'eva' ? 1 : -1;
    const que = { renglones: [nombre], cuerpo, material: NUEVO[0] } as const;
    if (donde === undefined) return [];
    if (donde === 'hoja') {
      const cuadro = LA_NUEVA;
      const [cual] = MEZCLADAS.flatMap((una, i) =>
        una.nueva && enTresCifras(una.cuenta) === '043' ? [i] : [],
      );
      return [
        tarjeta(
          `fila/${id}`,
          'memoria/se-llena/hoja',
          enElCuadro(cuadro, -2.2, -HOJA.alto / 2 - 1.2),
          { ...que, cuerpo: 1.2, grosor: 0.2 },
          { tono: 0.35, giro: [cuadro.grados, 0, 0] },
        ),
        caja(
          `fila/${id}/casilla`,
          'memoria/se-llena/hoja',
          enLaCasilla(cuadro, cual ?? 0, 0.3),
          [CELDA * 1.3, 0.3, CELDA * 1.3],
          'dato',
          { giro: [cuadro.grados, 0, 0], luz: 1 },
        ),
      ];
    }
    const sitio: Readonly<Record<Exclude<Lugar, 'hoja'>, readonly [string, V3]>> = {
      registro: ['disco/registro', [8.2 - lado * 2.7, 0, 10.65]],
      c0: ['memoria/c0', [lado * 4.4, 0, -10.3]],
      disco: ['disco/recien-escritos', [suBloque - 0.9, 1.8, Z.delante - 0.2]],
    };
    const [pieza, en] = sitio[donde];
    return [
      cartel(`fila/${id}`, pieza, en, que, { tono: 0.35 }),
      // En el disco es una bandera, que deja ver el bloque en el que se ha clavado.
      ...(donde === 'disco'
        ? [
            caja(
              `fila/${id}/mastil`,
              pieza,
              [suBloque, MIDE[1], Z.delante - 0.2],
              [0.16, 1, 0.16],
              'aluminio',
              { tono: 0.2 },
            ),
          ]
        : []),
    ];
  };
  return [...fila('eva', 'Eva', eva), ...fila('leo', 'Leo', leo)];
}

/** Una pregunta: quién la hace, y el camino hasta donde se ha mirado. */
function pregunta({ busca, va }: Estado): readonly Solido[] {
  if (busca === undefined) return [];
  const { quien, hasta } = busca;
  const deLejos = hasta === 'c0' || hasta === 'por-mezclar' || hasta === 'nuevo';
  const deAda = xDelTrozo(TROZO.ada);
  const x = deLejos ? 11.2 : hasta === 'marca' ? -4.6 : 4.6;
  const bloqueDeAda = Math.floor((TROZO.ada / TROZOS) * BLOQUES) - 1;
  const xDeAda = xDelBloque(bloqueDeAda, va);
  const enC0 = C0.delante - 0.6;
  const acaba: Readonly<Record<Busca['hasta'], readonly [pieza: string, donde: V3, arco: number]>> = {
    c0: ['memoria/c0', [deAda, 1.75, enC0], 1.2],
    marca: ['memoria/c0', [xDelTrozo(TROZO.eva), 1.75, enC0], 1.2],
    'por-mezclar': ['disco/por-mezclar', [xDeAda, 2.9, Z.detras], 3.4],
    nuevo: ['disco/recien-escritos', [xDeAda, 2.9, Z.delante], 3.4],
    candado: [
      'memoria/se-vacia/hoja',
      enElCuadro(LA_VIEJA, HOJA.ancho / 2 - 1.1, -HOJA.alto / 2 + 0.5, 1.1),
      2,
    ],
    hoja: ['memoria/se-llena/hoja', enLaCasilla(LA_NUEVA, 121, 0.7), 2.4],
    cajon: ['memoria/se-llena', [-17.8 - 2.4, 3.4, -0.1], 3],
  };
  const [pieza, donde, arco] = acaba[hasta];
  const unaHoja = hasta === 'por-mezclar' || hasta === 'nuevo';
  // El camino sale de al lado del cartel, por la parte que le pilla de paso: encima taparía el nombre.
  const deUnLado = x + (donde[0] < x - 3 ? -1 : 1) * (anchoDeLetra(quien, 1.5) / 2 + 0.75);
  return [
    cartel('pregunta', pieza, [x, 0, -10.3], { renglones: [quien], cuerpo: 1.5 }, { tono: 0.35 }),
    ...flecha('pregunta/camino', pieza, [deUnLado, 0.7, -10.6], donde, {
      radio: 0.13,
      arco,
      material: 'dato',
    }),
    // Del disco se trae una hoja suelta, que asoma del bloque en el que está.
    ...(unaHoja
      ? [
          caja('pregunta/hoja', pieza, [xDeAda, 0.95, donde[2]], [0.16, 1.7, 1.9], 'papel', {
            tono: 0.4,
            luz: 0.5,
          }),
        ]
      : []),
  ];
}

/* — Todo junto ————————————————————————————————————————————————————————————————————————— */

const solidosDe = (estado: Estado): readonly Solido[] => [
  caja('memoria', 'memoria', [0, -0.35, -5.7], [48, 0.35, 18.2], 'laca', {
    tono: estado.apagada === true ? -0.8 : -0.15,
    impresos: [letra('memoria', 3, [-20.6 + anchoDeLetra('memoria', 3) / 2, -7.3], { tinta: 'claro' })],
  }),
  // Asoma por detrás de los bloques del fondo: si no, su contorno se metería entre uno y otro.
  caja('disco', 'disco', [0, -0.35, 10.25], [48, 0.35, 12.3], 'resina', {
    tono: 0.1,
    impresos: [letra('disco', 2.7, [-23.4 + anchoDeLetra('disco', 2.7) / 2, 3.95], { tinta: 'claro' })],
  }),
  ...c0(estado),
  ...laMesa(estado),
  ...elDisco(estado),
  ...cursor(estado),
  ...susFilas(estado),
  ...pregunta(estado),
];

/** Siempre se mira desde el mismo sitio, pase lo que pase en la mesa. */
const POSE = verTodo(solidosDe(REPOSO), { grados: 0, altura: 46 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
