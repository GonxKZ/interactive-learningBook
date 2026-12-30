/**
 * Tres mesas con las mismas cinco notas. Cada una es una grada de tres escalones: delante, las notas; detrás, los nombres
 * por los que se llega a ellas; y en medio, el sitio de lo que se va haciendo nuevo. En cobre van las direcciones, cada
 * una con su hilo hasta lo que señala, y lo que lleva una chincheta no se puede cambiar. En la primera mesa la lleva el
 * nombre; en la segunda, los huecos de la tupla; y en la tercera, todos los nodos.
 *
 * Las notas son fichas con su propio `id`, así que al ordenar una lista se las ve cruzarse. El banderín que dice «Ana» no
 * se mueve del primer sitio, y por él se ve quién se ha quedado con su nota y quién con la de otro.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { caja, conCamara, dePie, enCuesta, enFila, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas, Placa } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/* ---- Lo que hay en cada mesa ---- */

type Notas = readonly number[];

interface MesaDelNombre {
  /** Con `final`, la dirección que guarda `notas` está sujeta. */
  readonly conFinal: boolean;
  readonly senala: 'lista' | 'otra';
  readonly lista: Notas;
  /** Una segunda lista, y el nombre por el que se llega a ella. */
  readonly otra: { readonly nombre: string; readonly notas: Notas } | null;
  /** Mientras se ejecuta `mediana`, la función tiene su propio nombre para la misma lista. */
  readonly mediana: boolean;
  readonly contesta: string | null;
}

interface MesaDelObjeto {
  /** Las tuplas que hay, y a cuál señala `clase`. */
  readonly tuplas: readonly ('corta' | 'larga')[];
  readonly senala: 'corta' | 'larga';
  readonly notas: Notas;
  /** Si las notas van en otra tupla, tampoco se pueden cambiar. */
  readonly notasSujetas: boolean;
  /** Si la variable con la que se hizo la lista sigue teniendo su dirección. */
  readonly porFuera: boolean;
  readonly contesta: string | null;
}

type Version = 'version-vieja' | 'version-nueva' | 'comun';
interface Nodo {
  readonly vale: number;
  readonly sigue: string | null;
  readonly pieza: Version;
  readonly escalon: 'notas' | 'nuevo';
  /** De izquierda a derecha, desde 0. */
  readonly puesto: number;
  /** Si se pudiera escribir en él. */
  readonly sinChincheta?: boolean;
}
type Nombre = 'antes' | 'ahora' | 'otra';
interface MesaDeLaEstructura {
  readonly nodos: Readonly<Record<string, Nodo>>;
  /** A qué nodo señala cada nombre. */
  readonly nombres: Readonly<Partial<Record<Nombre, string>>>;
}

export interface Estado {
  readonly nombre: MesaDelNombre;
  readonly objeto: MesaDelObjeto;
  readonly estructura: MesaDeLaEstructura;
  readonly luce: readonly string[];
}

/** Ana, Leo, Eva, Iris y Hugo, como en `mediana` del capítulo. */
export const NOTAS: Notas = [7, 4, 9, 5, 8];
const JUNIO: Notas = [6, 8, 7, 5, 9];
const deMenorAMayor = (notas: Notas): Notas => notas.toSorted((a, b) => a - b);
const EN_ORDEN = deMenorAMayor(NOTAS);

/* ---- La tercera mesa: una lista en la que cada nodo señala al siguiente ---- */

type Nodos = Readonly<Record<string, Nodo>>;
/** Una fila de nodos, cada uno señalando al de su derecha, y el último, a donde se diga. */
const enlazados = (
  id: string,
  notas: Notas,
  comun: Pick<Nodo, 'pieza' | 'escalon'>,
  final: string | null = null,
): Nodos =>
  Object.fromEntries(
    notas.map((vale, puesto): [string, Nodo] => [
      `${id}/${String(puesto)}`,
      {
        vale,
        puesto,
        sigue: puesto === notas.length - 1 ? final : `${id}/${String(puesto + 1)}`,
        ...comun,
      },
    ]),
  );
const NUEVOS = { pieza: 'version-nueva', escalon: 'nuevo' } as const;
const VIEJOS = enlazados('viejo', NOTAS, { pieza: 'comun', escalon: 'notas' });
const PRIMERO = 'viejo/0';
/** El 6 de quien acaba de llegar, delante de los demás. */
const CON_UNO_MAS: Nodos = { ...VIEJOS, ...enlazados('nuevo', [6], NUEVOS, PRIMERO) };
/** Las dos versiones, si en el nodo de Ana se pudiera escribir. */
const conElDeAnaSinSujetar = (vale: number): Nodos => ({
  ...CON_UNO_MAS,
  [PRIMERO]: { vale, puesto: 0, sigue: 'viejo/1', pieza: 'comun', escalon: 'notas', sinChincheta: true },
});
/** El 6 que hace un hilo y el 10 que hace otro a la vez, los dos a partir de la misma lista. */
const EL_SEIS: Nodos = { ...VIEJOS, 'nuevo/1': { ...NUEVOS, vale: 6, puesto: 1, sigue: PRIMERO } };
const DE_DOS_HILOS: Nodos = { ...EL_SEIS, 'nuevo/0': { ...NUEVOS, vale: 10, puesto: 0, sigue: PRIMERO } };
/** El segundo hilo ha tirado su 10 y ha hecho otro, que va delante del 6. */
const CON_LAS_DOS: Nodos = { ...EL_SEIS, 'nuevo/2': { ...NUEVOS, vale: 10, puesto: 0, sigue: 'nuevo/1' } };
/** La nota de Eva pasa de 9 a 10, y se rehacen los nodos que hay hasta ella. */
const DE_EVA: Nodos = enlazados('nuevo', [7, 4, 10], NUEVOS, 'viejo/3');
const CORREGIDA: MesaDeLaEstructura = {
  nodos: { ...VIEJOS, ...DE_EVA },
  nombres: { antes: PRIMERO, ahora: 'nuevo/0' },
};
const UNA_VERSION: MesaDeLaEstructura = { nodos: VIEJOS, nombres: { antes: PRIMERO, ahora: PRIMERO } };
const DOS_VERSIONES: MesaDeLaEstructura = {
  nodos: CON_UNO_MAS,
  nombres: { antes: PRIMERO, ahora: 'nuevo/0' },
};

export const REPOSO: Estado = {
  nombre: { conFinal: true, senala: 'lista', lista: NOTAS, otra: null, mediana: false, contesta: null },
  objeto: {
    tuplas: ['corta'],
    senala: 'corta',
    notas: NOTAS,
    notasSujetas: false,
    porFuera: false,
    contesta: null,
  },
  estructura: DOS_VERSIONES,
  luce: [],
};

/* ---- Los casos ---- */

interface Cambio {
  readonly nombre?: Partial<MesaDelNombre>;
  readonly objeto?: Partial<MesaDelObjeto>;
  readonly estructura?: MesaDeLaEstructura;
  readonly luce: readonly string[];
}
/** Lo que hay después de cada paso, si en cada uno solo cambia lo que se dice. La luz no se hereda. */
function seguir(desde: Estado, ...cambios: readonly Cambio[]): readonly Estado[] {
  let va = desde;
  return cambios.map(({ nombre, objeto, estructura, luce }) => {
    va = {
      nombre: { ...va.nombre, ...nombre },
      objeto: { ...va.objeto, ...objeto },
      estructura: estructura ?? va.estructura,
      luce,
    };
    return va;
  });
}
const DESDE_UNA: Estado = { ...REPOSO, estructura: UNA_VERSION };
const LA_COPIA = { nombre: 'copia', notas: NOTAS } as const;
const LA_DE_JUNIO = { nombre: 'junio', notas: JUNIO } as const;

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'ordenar-en-las-tres': seguir(
    DESDE_UNA,
    { nombre: { lista: EN_ORDEN }, luce: ['notas'] },
    { objeto: { notas: EN_ORDEN }, luce: ['corta/direccion'] },
    {
      estructura: {
        nodos: { ...VIEJOS, ...enlazados('nuevo', EN_ORDEN, NUEVOS) },
        nombres: { antes: PRIMERO, ahora: 'nuevo/0' },
      },
      luce: ['ahora', 'nuevo'],
    },
  ),
  'otra-lista-para-el-nombre': seguir(
    REPOSO,
    { nombre: { otra: LA_DE_JUNIO }, luce: ['notas'] },
    { nombre: { contesta: 'no compila' }, luce: ['notas', 'contesta'] },
    { nombre: { conFinal: false, senala: 'otra', contesta: null }, luce: ['notas'] },
  ),
  'la-funcion-ordena': seguir(
    REPOSO,
    { nombre: { mediana: true }, luce: ['mediana'] },
    { nombre: { lista: EN_ORDEN }, luce: ['lista'] },
    { nombre: { mediana: false }, luce: ['notas'] },
  ),
  'ordenar-una-copia': seguir(
    REPOSO,
    { nombre: { otra: LA_COPIA }, luce: ['otra'] },
    { nombre: { otra: { ...LA_COPIA, notas: EN_ORDEN } }, luce: ['otra'] },
    { nombre: { otra: null }, luce: ['lista'] },
  ),
  'sumar-desde-el-hueco': seguir(
    REPOSO,
    { objeto: { notas: [...NOTAS, 6] }, luce: ['dentro/6'] },
    { objeto: { contesta: 'TypeError' }, luce: ['corta', 'responde'] },
  ),
  'ordenarla-por-fuera': seguir(
    REPOSO,
    { objeto: { porFuera: true }, luce: ['de-fuera'] },
    { objeto: { notas: EN_ORDEN }, luce: ['de-fuera', 'dentro'] },
  ),
  'notas-en-otra-tupla': seguir(
    REPOSO,
    { objeto: { notasSujetas: true }, luce: ['dentro'] },
    { objeto: { contesta: 'AttributeError' }, luce: ['dentro', 'responde'] },
  ),
  'una-tupla-mas-larga': seguir(
    REPOSO,
    { objeto: { tuplas: ['corta', 'larga'] }, luce: ['larga'] },
    { objeto: { senala: 'larga' }, luce: ['clase'] },
    { objeto: { tuplas: ['larga'] }, luce: ['larga/direccion', 'dentro'] },
  ),
  'una-nota-mas': seguir(
    DESDE_UNA,
    { luce: ['antes', 'ahora'] },
    { estructura: { nodos: CON_UNO_MAS, nombres: UNA_VERSION.nombres }, luce: ['nuevo'] },
    { estructura: DOS_VERSIONES, luce: ['ahora'] },
  ),
  'corregir-la-tercera': seguir(
    DESDE_UNA,
    {
      estructura: {
        nodos: { ...VIEJOS, 'nuevo/2': { ...NUEVOS, vale: 10, puesto: 2, sigue: 'viejo/3' } },
        nombres: UNA_VERSION.nombres,
      },
      luce: ['nuevo/2'],
    },
    {
      estructura: { nodos: { ...VIEJOS, ...DE_EVA }, nombres: UNA_VERSION.nombres },
      luce: ['nuevo/0', 'nuevo/1'],
    },
    { estructura: CORREGIDA, luce: ['ahora'] },
  ),
  deshacer: seguir(
    REPOSO,
    { estructura: { nodos: CON_UNO_MAS, nombres: UNA_VERSION.nombres }, luce: ['ahora'] },
    { estructura: UNA_VERSION, luce: ['antes', 'ahora'] },
  ),
  'soltar-la-de-antes': seguir(
    { ...REPOSO, estructura: CORREGIDA },
    {
      estructura: { ...CORREGIDA, nombres: { ahora: 'nuevo/0' } },
      luce: ['viejo/0', 'viejo/1', 'viejo/2'],
    },
    {
      estructura: {
        nodos: Object.fromEntries(
          Object.entries(CORREGIDA.nodos).filter(
            ([, { escalon, puesto }]) => escalon === 'nuevo' || puesto > 2,
          ),
        ),
        nombres: { ahora: 'nuevo/0' },
      },
      luce: ['viejo/3', 'viejo/4'],
    },
  ),
  'dos-siguientes': seguir(
    DESDE_UNA,
    { estructura: DOS_VERSIONES, luce: ['ahora', 'nuevo/0'] },
    {
      estructura: {
        nodos: { ...CON_UNO_MAS, 'nuevo/1': { ...NUEVOS, vale: 10, puesto: 1, sigue: PRIMERO } },
        nombres: { ...DOS_VERSIONES.nombres, otra: 'nuevo/1' },
      },
      luce: ['otra-version', 'nuevo/1'],
    },
  ),
  'dos-hilos-a-la-vez': seguir(
    DESDE_UNA,
    { estructura: { nodos: DE_DOS_HILOS, nombres: UNA_VERSION.nombres }, luce: ['nuevo'] },
    {
      estructura: { nodos: DE_DOS_HILOS, nombres: { antes: PRIMERO, ahora: 'nuevo/1' } },
      luce: ['ahora', 'nuevo/1'],
    },
    {
      estructura: { nodos: DE_DOS_HILOS, nombres: { antes: PRIMERO, ahora: 'nuevo/0' } },
      luce: ['ahora', 'nuevo/0'],
    },
  ),
  'mirar-antes-de-guardar': seguir(
    DESDE_UNA,
    {
      estructura: { nodos: DE_DOS_HILOS, nombres: { antes: PRIMERO, ahora: 'nuevo/1' } },
      luce: ['ahora'],
    },
    {
      estructura: { nodos: CON_LAS_DOS, nombres: { antes: PRIMERO, ahora: 'nuevo/2' } },
      luce: ['ahora', 'nuevo'],
    },
  ),
  'escribir-en-un-nodo': seguir(
    REPOSO,
    { estructura: { ...DOS_VERSIONES, nodos: conElDeAnaSinSujetar(7) }, luce: [PRIMERO] },
    { estructura: { ...DOS_VERSIONES, nodos: conElDeAnaSinSujetar(4) }, luce: [PRIMERO] },
  ),
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/** Los nodos a los que se llega desde alguno de los nombres que hay. A los demás no los puede leer nadie. */
function alcanzados({ nodos, nombres }: MesaDeLaEstructura): ReadonlySet<string> {
  const vistos = new Set<string>();
  for (const primero of Object.values(nombres)) {
    let va: string | null = primero;
    while (va !== null && !vistos.has(va)) {
      vistos.add(va);
      va = nodos[va]?.sigue ?? null;
    }
  }
  return vistos;
}

/* ---- Las gradas ---- */

type Escalon = 'notas' | 'nuevo' | 'nombres';
/** De cada escalón, su alto, por dónde empieza por detrás del de delante, y dónde se apoya lo que lleva. */
const GRADA: Readonly<
  Record<Escalon, { readonly y: number; readonly empieza: number; readonly pie: number }>
> = {
  notas: { y: 1.55, empieza: 5, pie: 4.4 },
  nuevo: { y: 3.65, empieza: 1.3, pie: 0.8 },
  nombres: { y: 5.05, empieza: -2.1, pie: -2.38 },
};
const DETRAS = -4.7;
type Mesa = 'nombre' | 'objeto' | 'estructura';
/** Las dos primeras van detrás de la tercera y más altas, como si la grada siguiera. */
const MESAS: Readonly<
  Record<Mesa, { x: number; ancho: number; y: number; z: number; dice: string; pieza: string | null }>
> = {
  nombre: { x: -7.85, ancho: 13.2, y: 5.7, z: -9.9, dice: 'el nombre', pieza: null },
  objeto: { x: 7, ancho: 14.9, y: 5.7, z: -9.9, dice: 'el objeto', pieza: null },
  estructura: { x: 0, ancho: 28.9, y: 0, z: 0, dice: 'la estructura', pieza: 'version-nueva' },
};
/** Un sitio de una mesa, en el borde de delante de lo que se ponga en él. */
const sitio = (mesa: Mesa, escalon: Escalon, x: number, sube = 0): V3 => [
  MESAS[mesa].x + x,
  MESAS[mesa].y + GRADA[escalon].y + sube,
  MESAS[mesa].z + GRADA[escalon].pie,
];

interface EnLaContrahuella {
  readonly mesa: Mesa;
  readonly escalon: Escalon;
  readonly x: number;
  readonly ancho: number;
}
const PLACA = { alto: 1.4, grueso: 0.12, echada: 15 } as const;
const ATRAS = (PLACA.echada * Math.PI) / 180;
/** Una placa apoyada en la contrahuella de un escalón, un poco echada hacia atrás para que se lea desde arriba. */
function placa(
  id: string,
  pieza: string | null,
  { mesa, escalon, x, ancho }: EnLaContrahuella,
  dice: string,
  mas: Pick<Placa, 'cuerpo' | 'letra' | 'luz'>,
): Solido {
  const { x: medio, y, z } = MESAS[mesa];
  const { y: arriba, empieza } = GRADA[escalon];
  const pie: V3 = [
    medio + x,
    y + arriba - 0.06 - PLACA.alto * Math.cos(ATRAS),
    z + empieza + PLACA.alto * Math.sin(ATRAS),
  ];
  return dePie(id, pieza, pie, [ancho, PLACA.alto, PLACA.grueso], 'resina', {
    ...mas,
    renglones: [dice],
    tinta: 'claro',
    echada: PLACA.echada,
  });
}

const lasMesas: readonly Solido[] = (['nombre', 'objeto', 'estructura'] as const).flatMap((mesa) => {
  const { x, ancho, y, z, dice, pieza } = MESAS[mesa];
  const escalones = (['notas', 'nuevo', 'nombres'] as const).map((escalon, i) => {
    const { y: arriba, empieza } = GRADA[escalon];
    const suelo = i === 0 ? 0 : y + GRADA[i === 1 ? 'notas' : 'nuevo'].y;
    return caja(
      `mesa/${mesa}/${escalon}`,
      null,
      [x, suelo, z + (empieza + DETRAS) / 2],
      [ancho, y + arriba - suelo, empieza - DETRAS],
      'carton',
      { canto: 0.1, tono: i * 0.08 },
    );
  });
  return [
    ...escalones,
    placa(
      `mesa/${mesa}/rotulo`,
      pieza,
      { mesa, escalon: 'notas', x: 0, ancho: anchoDeLetra(dice, 1.4) + 0.5 },
      dice,
      { cuerpo: 1.4, letra: 'interfaz' },
    ),
  ];
});

/* ---- Fichas, direcciones y chinchetas ---- */

const FICHA = { alto: 1.75, grueso: 0.35, cuesta: 35, cuerpo: 1.35 } as const;
const EN_CUESTA = (FICHA.cuesta * Math.PI) / 180;
const [SENO, COSENO] = [Math.sin(EN_CUESTA), Math.cos(EN_CUESTA)] as const;
/** Un punto de la cara de una ficha que se apoya en `pie`: cuánto se corre y cuánto sube desde su centro. */
const enLaCara = ([x, y, z]: V3, corre: number, sube = 0, encima = 0): V3 => {
  const [largo, fuera] = [FICHA.alto / 2 + sube, FICHA.grueso + encima];
  return [x + corre, y + largo * SENO + fuera * COSENO, z - largo * COSENO + fuera * SENO];
};
const TUMBADA = { giro: [FICHA.cuesta, 0, 0] } as const;

const ficha = (
  id: string,
  pieza: string | null,
  pie: V3,
  ancho: number,
  material: Material,
  mas: Mas = {},
): Solido => enCuesta(caja(id, pieza, pie, [ancho, FICHA.grueso, FICHA.alto], material, mas), FICHA.cuesta);

const DIRECCION = { ancho: 0.85, grueso: 0.3 } as const;
/** Una dirección: el taco de cobre del que sale el hilo. */
const direccion = (id: string, pieza: string | null, pie: V3, corre: number, mas: Mas): Solido =>
  caja(id, pieza, enLaCara(pie, corre), [DIRECCION.ancho, DIRECCION.grueso, DIRECCION.ancho], 'cobre', {
    ...mas,
    ...TUMBADA,
  });
/** De dónde sale el hilo de una dirección. */
const saleDe = (pie: V3, corre: number): V3 => enLaCara(pie, corre, -0.2, DIRECCION.grueso);

/** Una chincheta clavada en la cara de una ficha. */
const chincheta = (id: string, pieza: string | null, en: V3, mas: Mas): readonly Solido[] =>
  (
    [
      ['', [0.68, 0.14, 0.68], 0],
      ['/cabeza', [0.4, 0.3, 0.4], 0.14],
    ] as const
  ).map(([cual, mide, sube]) => ({
    ...mas,
    ...TUMBADA,
    ...(pieza !== null && { pieza }),
    id: `${id}/chincheta${cual}`,
    forma: 'cilindro',
    en: [en[0], en[1] + sube * COSENO, en[2] + sube * SENO],
    mide,
    material: 'aluminio',
  }));

const HILO = { radio: 0.13, arco: 0.7 } as const;
const SUELTA = -0.35;

/** Un nombre: su letra y, en una punta, la dirección que guarda. */
function nombre(
  id: string,
  pieza: string,
  pie: V3,
  { dice, ancho, punta, sujeta = false, ...mas }: Mas & Etiqueta,
): readonly Solido[] {
  const corre = (punta === 'izquierda' ? -1 : 1) * (ancho / 2 - 0.65);
  return [
    ficha(id, pieza, pie, ancho, 'papel', {
      ...mas,
      impresos: [letra(dice, 1.15, [punta === 'izquierda' ? 0.5 : -0.5, 0])],
    }),
    direccion(`${id}/direccion`, pieza, pie, corre, mas),
    ...(sujeta ? chincheta(id, pieza, enLaCara(pie, corre, 0.05, DIRECCION.grueso), mas) : []),
  ];
}
interface Etiqueta {
  readonly dice: string;
  readonly ancho: number;
  /** En qué punta está la dirección. */
  readonly punta: 'izquierda' | 'derecha';
  readonly sujeta?: boolean;
}
const saleDelNombre = (pie: V3, { ancho, punta }: Pick<Etiqueta, 'ancho' | 'punta'>): V3 =>
  saleDe(pie, (punta === 'izquierda' ? -1 : 1) * (ancho / 2 - 0.65));

/* ---- Las bandejas: listas y tuplas ---- */

const BANDEJA = { suelo: 0.25, lomo: 1.65, grueso: 0.35 } as const;
const PASO = 2.1;
const ANCHO_DE_NOTA = 1.9;
/** El suelo de la bandeja y, detrás, un lomo que asoma por encima de las fichas, que es donde llegan los hilos. */
function bandejaDe(
  id: string,
  pieza: string,
  [x, y, z]: V3,
  [desde, hasta]: readonly [number, number],
  mas: Mas,
): readonly Solido[] {
  const [medio, ancho] = [x + (desde + hasta) / 2, hasta - desde];
  const atras = z - FICHA.alto * COSENO - 0.35;
  return [
    caja(
      `${id}/bandeja`,
      pieza,
      [medio, y, (z + 0.2 + atras) / 2],
      [ancho, BANDEJA.suelo, z + 0.2 - atras],
      'plastico',
      mas,
    ),
    caja(`${id}/lomo`, pieza, [medio, y, atras], [ancho, BANDEJA.lomo, BANDEJA.grueso], 'plastico', mas),
  ];
}
/** Lo alto del lomo de una bandeja, a tanto de su centro. */
const alLomo = ([x, y, z]: V3, corre: number): V3 => [
  x + corre,
  y + BANDEJA.lomo + HILO.radio * 2,
  z - FICHA.alto * COSENO - 0.35,
];

interface EnFila {
  readonly notas: Notas;
  /** Cuántos sitios tiene, haya nota en ellos o no. */
  readonly sitios: number;
  readonly sujetas?: boolean;
  readonly suelta?: boolean;
  /** Lo que se alarga la bandeja por la izquierda, para que llegue el hilo. */
  readonly sobra?: number;
  /** Las notas que ya estaban en el programa. Las demás son de otro color. */
  readonly deAntes?: Notas;
}
function filaDeNotas(
  id: string,
  pieza: string,
  pie: V3,
  { notas, sitios, sujetas = false, suelta = false, sobra = 0, deAntes = NOTAS }: EnFila,
  luz: Luz,
): readonly Solido[] {
  const mide = (sitios * PASO) / 2 + 0.2;
  const tono = suelta ? { tono: SUELTA } : {};
  const encima: V3 = [pie[0], pie[1] + BANDEJA.suelo, pie[2]];
  const huecos = enFila(sitios, PASO, encima);
  return [
    ...bandejaDe(id, pieza, pie, [-mide - sobra, mide], {
      luz: luz(`${id}/bandeja`) * 0.4,
      aparte: [0, 0.3, 0.6],
    }),
    ...huecos.slice(notas.length).map((en, i) =>
      ficha(`${id}/libre-${String(notas.length + i)}`, pieza, en, ANCHO_DE_NOTA, 'plastico', {
        tono: 0.12,
      }),
    ),
    ...notas.flatMap((vale, i) => {
      const en = huecos[i] ?? encima;
      const suyo = `${id}/${String(vale)}`;
      const mas: Mas = { luz: luz(suyo), aparte: [0, 1.4, 1.2], ...tono };
      const nueva = !deAntes.includes(vale);
      return [
        ficha(suyo, pieza, en, ANCHO_DE_NOTA, nueva ? 'laca' : 'papel', {
          ...mas,
          impresos: [letra(String(vale), FICHA.cuerpo, [0, 0], nueva ? { tinta: 'claro' } : {})],
        }),
        ...(sujetas ? chincheta(suyo, pieza, enLaCara(en, -0.6, 0.5), mas) : []),
      ];
    }),
  ];
}

/** El banderín que dice de quién es la nota del primer sitio. Se queda donde está aunque la nota cambie. */
const banderin = (id: string, pie: V3): Solido =>
  enCuesta(
    caja(id, null, pie, [1.95, FICHA.grueso, 1.22], 'papel', {
      impresos: [letra('Ana', 1.1, [0, 0], { letra: 'interfaz' })],
    }),
    FICHA.cuesta,
  );
/** En una bandeja asoma por encima del lomo. */
const sobreElPrimero = (id: string, pie: V3, sitios: number): Solido =>
  banderin(id, alLomo(pie, (-(sitios - 1) * PASO) / 2 - 0.35));

/* ---- La mesa del nombre ---- */

type Luz = (id: string) => number;

const DE_NOTAS = { ancho: 8.5, punta: 'izquierda' } as const;
const DE_OTRA = { ancho: 4.5, punta: 'derecha' } as const;
const DE_MEDIANA = { ancho: 8.1, punta: 'izquierda' } as const;
function laDelNombre(estado: Estado, luz: Luz): readonly Solido[] {
  const { conFinal, senala, lista, otra, mediana, contesta } = estado.nombre;
  const [notas, suya, enMedio] = [
    sitio('nombre', 'nombres', -2.3),
    sitio('nombre', 'nombres', 4.3),
    sitio('nombre', 'nuevo', 0.4),
  ];
  const [laLista, laOtra] = [sitio('nombre', 'notas', 0), sitio('nombre', 'nuevo', 0.4)];
  const arriba: V3 = [0, 1.2, -0.6];
  const desde = saleDelNombre(notas, DE_NOTAS);
  return [
    ...nombre('notas', 'nombre', notas, {
      ...DE_NOTAS,
      dice: conFinal ? 'final notas' : 'notas',
      sujeta: conFinal,
      luz: luz('notas'),
      aparte: arriba,
    }),
    ...flecha(
      'notas/hilo',
      'nombre',
      desde,
      senala === 'lista'
        ? [desde[0], laLista[1] + BANDEJA.suelo + HILO.radio * 2, laLista[2] - 0.7]
        : alLomo(laOtra, -4.9),
      HILO,
      { luz: luz('notas'), aparte: arriba },
    ),
    ...filaDeNotas(
      'lista',
      'lista',
      laLista,
      { notas: lista, sitios: 5, sobra: 0.9, suelta: senala === 'otra' },
      luz,
    ),
    sobreElPrimero('lista/ana', laLista, 5),
    ...(otra === null
      ? []
      : [
          ...filaDeNotas('otra', 'lista', laOtra, { notas: otra.notas, sitios: 5, deAntes: [] }, luz),
          ...nombre('otra/nombre', 'lista', suya, {
            ...DE_OTRA,
            dice: otra.nombre,
            luz: luz('otra/nombre'),
            aparte: arriba,
          }),
          ...flecha('otra/hilo', 'lista', saleDelNombre(suya, DE_OTRA), alLomo(laOtra, 5), HILO, {
            luz: luz('otra/hilo'),
            aparte: arriba,
          }),
        ]),
    ...(mediana
      ? [
          ...nombre('mediana', 'lista', enMedio, {
            ...DE_MEDIANA,
            dice: 'mediana(n)',
            luz: luz('mediana'),
            aparte: arriba,
          }),
          ...flecha(
            'mediana/hilo',
            'lista',
            saleDelNombre(enMedio, DE_MEDIANA),
            alLomo(laLista, -2.6),
            HILO,
            { luz: luz('mediana'), aparte: arriba },
          ),
        ]
      : []),
    ...(contesta === null
      ? []
      : [
          placa('contesta', 'nombre', { mesa: 'nombre', escalon: 'nuevo', x: 2, ancho: 7.6 }, contesta, {
            cuerpo: 1.05,
            luz: luz('contesta'),
          }),
        ]),
  ];
}

/* ---- La mesa del objeto ---- */

const HUECO = { dato: 2.3, direccion: 1.9, entre: 0.15, margen: 0.25 } as const;
const HUECOS = { corta: ['3B', null], larga: ['3B', null, '22'] } as const;
/** Dónde empieza cada tupla por la izquierda. */
const EMPIEZA = { corta: -7.1, larga: -0.5 } as const;
/** Los huecos de una tupla, con lo que hay en cada uno y dónde cae su centro. Un `null` es la dirección de la lista. */
function huecosDe(cual: 'corta' | 'larga') {
  let x: number = EMPIEZA[cual] + HUECO.margen;
  const huecos = HUECOS[cual].map((dice) => {
    const ancho = dice === null ? HUECO.direccion : HUECO.dato;
    const suyo = { dice, ancho, x: x + ancho / 2 };
    x += ancho + HUECO.entre;
    return suyo;
  });
  return { huecos, hasta: x - HUECO.entre + HUECO.margen };
}
const DE_CLASE = { ancho: 4.7, punta: 'derecha' } as const;
const DE_FUERA = { ancho: 4.7, punta: 'izquierda' } as const;

function laDelObjeto(estado: Estado, luz: Luz): readonly Solido[] {
  const { tuplas, senala, notas, notasSujetas, porFuera, contesta } = estado.objeto;
  const [clase, deFuera, enMedio, laLista] = [
    sitio('objeto', 'nombres', -4.7),
    sitio('objeto', 'nombres', 4.4),
    sitio('objeto', 'nuevo', 0),
    sitio('objeto', 'notas', 0),
  ];
  const [desde, desdeFuera] = [saleDelNombre(clase, DE_CLASE), saleDelNombre(deFuera, DE_FUERA)];
  const arriba: V3 = [0, 1.2, -0.6];
  return [
    ...nombre('clase', 'clase', clase, { ...DE_CLASE, dice: 'clase', luz: luz('clase'), aparte: arriba }),
    ...flecha(
      'clase/hilo',
      'clase',
      desde,
      alLomo(enMedio, senala === 'corta' ? desde[0] - enMedio[0] : EMPIEZA.larga + 0.7),
      HILO,
      { luz: luz('clase'), aparte: arriba },
    ),
    ...tuplas.flatMap((cual) => {
      const { huecos, hasta } = huecosDe(cual);
      const tono =
        senala === cual || !tuplas.includes(senala) ? {} : cual === 'corta' ? { tono: SUELTA } : {};
      return [
        ...bandejaDe(cual, 'objeto', enMedio, [EMPIEZA[cual], hasta], {
          luz: luz(`${cual}/bandeja`) * 0.4,
          aparte: [0, 0.6, 0.2],
        }),
        ...huecos.flatMap(({ dice, ancho, x }, i) => {
          const pie: V3 = [enMedio[0] + x, enMedio[1] + BANDEJA.suelo, enMedio[2]];
          const suyo = dice === null ? `${cual}/direccion` : `${cual}/${String(i)}`;
          const mas: Mas = { luz: luz(suyo), aparte: [0, 1.3, 0.4], ...tono };
          const nueva = cual === 'larga';
          return [
            ficha(suyo, 'objeto', pie, ancho, nueva ? 'laca' : 'papel', {
              ...mas,
              impresos:
                dice === null ? [] : [letra(dice, 1.15, [0.15, 0.1], nueva ? { tinta: 'claro' } : {})],
            }),
            ...(dice === null
              ? [
                  direccion(`${suyo}/taco`, 'objeto', pie, 0.1, mas),
                  ...flecha(`${suyo}/hilo`, 'objeto', saleDe(pie, 0.1), alLomo(laLista, x), HILO, mas),
                ]
              : []),
            ...chincheta(suyo, 'objeto', enLaCara(pie, 0.3 - ancho / 2, 0.55), mas),
          ];
        }),
      ];
    }),
    ...filaDeNotas(
      'dentro',
      'dentro',
      laLista,
      { notas, sitios: notasSujetas ? 5 : 6, sujetas: notasSujetas },
      luz,
    ),
    sobreElPrimero('dentro/ana', laLista, notasSujetas ? 5 : 6),
    ...(porFuera
      ? [
          ...nombre('de-fuera', 'dentro', deFuera, {
            ...DE_FUERA,
            dice: 'notas',
            luz: luz('de-fuera'),
            aparte: arriba,
          }),
          ...flecha(
            'de-fuera/hilo',
            'dentro',
            desdeFuera,
            alLomo(laLista, desdeFuera[0] - laLista[0]),
            HILO,
            { luz: luz('de-fuera'), aparte: arriba },
          ),
        ]
      : []),
    ...(contesta === null
      ? []
      : [
          placa(
            'responde',
            contesta === 'TypeError' ? 'objeto' : 'dentro',
            { mesa: 'objeto', escalon: 'nuevo', x: 2.6, ancho: 9.2 },
            contesta,
            { cuerpo: 1.02, luz: luz('responde') },
          ),
        ]),
  ];
}

/* ---- La mesa de la estructura ---- */

const NODO = { ancho: 3, paso: 3.8, empieza: -10.8, direccion: 0.9 } as const;
const pieDelNodo = ({ escalon, puesto }: Nodo): V3 =>
  sitio('estructura', escalon, NODO.empieza + puesto * NODO.paso);

const NOMBRES: Readonly<
  Record<Nombre, Omit<Etiqueta, 'sujeta'> & { x: number; pieza: Version; id: string }>
> = {
  antes: { dice: 'antes', ancho: 4.7, punta: 'izquierda', x: -11.95, pieza: 'version-vieja', id: 'antes' },
  ahora: { dice: 'ahora', ancho: 4.7, punta: 'izquierda', x: -6.7, pieza: 'version-nueva', id: 'ahora' },
  otra: { dice: 'otra', ancho: 4, punta: 'izquierda', x: -2.1, pieza: 'version-nueva', id: 'otra-version' },
};

/** Qué quieren decir la chincheta y el cobre, en el sitio que dejan libre los nombres. */
const laClave: readonly Solido[] = (
  [
    ['no cambia', 3.65],
    ['dirección', 10.8],
  ] as const
).flatMap(([dice, x], i) => {
  const pie = sitio('estructura', 'nombres', x);
  const id = `clave/${String(i)}`;
  return [
    ficha(id, null, pie, 6.9, 'papel', {
      impresos: [letra(dice, 1.1, [0.6, 0], { letra: 'interfaz' })],
    }),
    ...(i === 0
      ? chincheta(id, null, enLaCara(pie, -2.75), {})
      : [direccion(`${id}/taco`, null, pie, -2.75, {})]),
  ];
});

function laDeLaEstructura({ estructura }: Estado, luz: Luz): readonly Solido[] {
  const { nodos, nombres } = estructura;
  const enUso = alcanzados(estructura);
  const nuevos = Object.values(nodos).filter(({ escalon }) => escalon === 'nuevo').length;
  const arribaDe = (nodo: Nodo, corre: number): V3 => {
    const [x, y, z] = enLaCara(pieDelNodo(nodo), corre, FICHA.alto / 2);
    return [x, y + HILO.radio * 2, z];
  };
  return [
    ...(PRIMERO in nodos
      ? [
          banderin(
            'estructura/ana',
            enLaCara(sitio('estructura', 'notas', NODO.empieza), 0, FICHA.alto / 2, -0.2),
          ),
        ]
      : []),
    ficha('nuevos', 'version-nueva', sitio('estructura', 'nuevo', 9), 5.6, 'plastico', {
      luz: luz('nuevos'),
      impresos: [letra(`nuevos: ${String(nuevos)}`, 1.1, [0, 0], { tinta: 'claro' })],
    }),
    ...laClave,
    ...Object.entries(nodos).flatMap(([id, nodo]) => {
      const pie = pieDelNodo(nodo);
      const nuevo = nodo.escalon === 'nuevo';
      const mas: Mas = {
        luz: luz(id),
        aparte: nuevo ? [0, 1.5, 0] : [0, 1, 1.2],
        ...(enUso.has(id) ? {} : { tono: SUELTA }),
      };
      const siguiente = nodo.sigue === null ? undefined : nodos[nodo.sigue];
      const desde = saleDe(pie, NODO.direccion);
      const llega = (al: Nodo): V3 => {
        if (al.escalon === nodo.escalon) return enLaCara(pieDelNodo(al), -NODO.ancho / 2 - 0.15, 0, -0.1);
        return arribaDe(al, al.puesto > nodo.puesto ? 0.35 - NODO.ancho / 2 : NODO.ancho / 2 - 0.35);
      };
      return [
        ficha(id, nodo.pieza, pie, NODO.ancho, nuevo ? 'laca' : 'papel', {
          ...mas,
          impresos: [
            letra(
              String(nodo.vale),
              nodo.vale > 9 ? 1.2 : FICHA.cuerpo,
              [nodo.vale > 9 ? -0.2 : -0.35, 0],
              nuevo ? { tinta: 'claro' } : {},
            ),
          ],
        }),
        ...(siguiente === undefined
          ? []
          : [
              direccion(`${id}/direccion`, nodo.pieza, pie, NODO.direccion, mas),
              ...flecha(`${id}/hilo`, nodo.pieza, desde, llega(siguiente), { ...HILO, arco: 0.4 }, mas),
            ]),
        ...(nodo.sinChincheta === true
          ? []
          : chincheta(id, nodo.pieza, enLaCara(pie, 0.4 - NODO.ancho / 2, 0.52), mas)),
      ];
    }),
    ...Object.entries(NOMBRES).flatMap(([cual, { x, pieza, id, ...etiqueta }]) => {
      const primero = cual === 'antes' || cual === 'ahora' || cual === 'otra' ? nombres[cual] : undefined;
      const suyo = primero === undefined ? undefined : nodos[primero];
      if (suyo === undefined) return [];
      const pie = sitio('estructura', 'nombres', x);
      const desde = saleDelNombre(pie, etiqueta);
      const [medio] = pieDelNodo(suyo);
      const borde = NODO.ancho / 2 - 0.35;
      const corre = Math.max(-borde, Math.min(borde, desde[0] - medio));
      // Se apartan hacia quien mira. Si subieran, taparían el rótulo de la mesa de detrás.
      const mas: Mas = { luz: luz(id), aparte: [0, 0.5, 0.9] };
      return [
        ...nombre(id, pieza, pie, { ...etiqueta, ...mas }),
        ...flecha(`${id}/hilo`, pieza, desde, arribaDe(suyo, corre), HILO, mas),
      ];
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => {
  const luz: Luz = (id) => (estado.luce.some((uno) => id === uno || id.startsWith(`${uno}/`)) ? 1 : 0);
  return [
    ...lasMesas,
    ...laDelNombre(estado, luz),
    ...laDelObjeto(estado, luz),
    ...laDeLaEstructura(estado, luz),
  ];
};

const { pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 42 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
