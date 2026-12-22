/**
 * Dónde pone cada programa los datos de cada partícula, byte a byte.
 *
 * Los tamaños, el relleno y la separación entre bloques son los de GCC 15 y glibc en x86-64: los de los
 * programas de `ejemplos/cinco-arquitecturas/pecera/`. `pruebas/lab10/arquitecturas/` graba con lackey
 * las direcciones que tocan esos programas y comprueba que son estas.
 */
import { barajar, crearAzar } from '../../../azar/azar.ts';
import { CUATRO_CLASES, REGLAS_DE_CLASE, TRES_CLASES } from '../../../particulas/clases.ts';
import type { ClaseDeParticula } from '../../../particulas/clases.ts';
import { unaVezPorObjeto } from '../comun/recordar.ts';

export const PROGRAMAS = ['objetos', 'tabla', 'variante', 'campos', 'ecs', 'mezcla'] as const;
export type IdPrograma = (typeof PROGRAMAS)[number];

/** Lo que tienen en común todos los programas: qué partículas hay y qué guarda cada una. */
export interface Mundo {
  readonly cuantas: number;
  readonly semilla: number;
  /** Cuántas clases hay en la pecera. Con una, todas son chispas y es la caja del modelo; la cuarta es la brasa. */
  readonly clases: 1 | 3 | 4;
  /** Bytes por partícula que solo lee el dibujo, además del color y la edad. Múltiplo de cuatro. */
  readonly bytesFrios: number;
  /** Si el array de punteros de los objetos está desordenado respecto a la memoria. */
  readonly barajados: boolean;
}

const escribirClave = unaVezPorObjeto(({ cuantas, semilla, clases, bytesFrios, barajados }: Mundo) => ({
  clave: [cuantas, semilla, clases, bytesFrios, barajados].join(' '),
}));

/** Un texto por mundo: el mismo para dos configuraciones que ponen las partículas en los mismos sitios. */
export const claveDeMundo = (mundo: Mundo): string => escribirClave(mundo).clave;

/** Lo que hace el programa con una partícula cada vez que pasa por ella. */
export type Sistema = 'todo' | 'amortiguar' | 'caer' | 'frenar' | 'mover' | 'rebotar';

export interface Visita {
  readonly particula: number;
  readonly sistema: Sistema;
}

/** Un trozo de memoria pedido de una vez, o una tabla que el compilador deja en el ejecutable. */
export interface Bloque {
  readonly id: string;
  readonly direccion: number;
  readonly bytes: number;
  /** La clase de partícula que guarda, si solo guarda una. */
  readonly clase: ClaseDeParticula | null;
  readonly guarda: 'punteros' | 'objeto' | 'elementos' | 'campo' | 'tabla-virtual' | 'funciones';
}

export interface Lectura {
  readonly direccion: number;
  readonly bytes: number;
}

/** Un dato que el paso no lee: identificador, color, edad, lo frío y lo propio de la clase. */
export interface DatoQuieto extends Lectura {
  readonly campo: 'id' | 'color' | 'edad' | 'frio' | 'propio';
}

/** Dónde están los datos de una partícula en un programa. */
export interface FichaDeParticula {
  readonly particula: number;
  readonly clase: ClaseDeParticula;
  /** Lo que hay que leer antes de saber dónde está la partícula o qué hacer con ella. */
  readonly llegar: readonly Lectura[];
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
  /** Lo que la empujan sus vecinas. Lo escribe quien las busca, antes de que el programa mueva nada. */
  readonly fx: number;
  readonly fy: number;
  readonly brillo: number;
  /** Las constantes de su clase, si son datos en la memoria y no código. */
  readonly regla: {
    readonly peso: number;
    readonly freno: number | null;
    readonly ligereza: number | null;
    readonly rebote: number;
  } | null;
  readonly quietos: readonly DatoQuieto[];
}

export interface Disposicion {
  readonly programa: IdPrograma;
  /** Principio de la memoria dinámica del programa, alineado a una línea de caché. */
  readonly base: number;
  /** Hasta dónde llega: un bloque puede usar los 8 primeros bytes de la cabecera del siguiente. */
  readonly hasta: number;
  /** Bytes que gasta `malloc` en todos los bloques, con sus cabeceras y su relleno. */
  readonly pedida: number;
  readonly bloques: readonly Bloque[];
  /** Una por partícula, por orden de identificador. */
  readonly fichas: readonly FichaDeParticula[];
  /** El orden en que un fotograma pasa por las partículas. */
  readonly visitas: readonly Visita[];
}

/** Donde GCC deja las tablas del ejecutable de ejemplo: a 32 bytes del principio de una línea. */
const TABLAS_VIRTUALES = 0x8020;
const FUNCIONES = 0x8100;
const BASE = 0x1_0000;
const CABECERA_DE_MALLOC = 16;
const PUNTERO = 8;
/** Los bytes de una tabla virtual que van antes de su primera función, y los que ocupa entera. */
const ANTES_DE_LAS_FUNCIONES = 16;
const BYTES_DE_TABLA_VIRTUAL = 40;
/** `x`, `y`, `vx`, `vy`, `fx`, `fy` y `brillo`, y delante el identificador. */
const BYTES_CALIENTES = 32;
const BYTES_DE_COLOR_Y_EDAD = 8;
/** Lo que guarda cada clase para dibujarse: la estela, el volumen, la forma o el ascua. */
const BYTES_PROPIOS: Readonly<Record<ClaseDeParticula, number>> = {
  chispa: 4,
  humo: 8,
  metralla: 16,
  brasa: 12,
};

const redondear = (bytes: number, multiplo: number): number => Math.ceil(bytes / multiplo) * multiplo;

/** Las clases que conoce el programa, aunque no haya ninguna partícula de alguna. */
export const clasesDe = ({ clases }: Pick<Mundo, 'clases'>): readonly ClaseDeParticula[] =>
  clases === 4 ? CUATRO_CLASES : TRES_CLASES;

/** Las clases que se reparten, por turnos según el identificador, como en `crearCajaConClases`. */
function repartir(mundo: Mundo): readonly { readonly particula: number; readonly clase: ClaseDeParticula }[] {
  const clases = clasesDe(mundo).slice(0, mundo.clases);
  return Array.from({ length: Math.ceil(mundo.cuantas / clases.length) }, (_, vuelta) =>
    clases.map((clase, turno) => ({ particula: vuelta * clases.length + turno, clase })),
  )
    .flat()
    .slice(0, mundo.cuantas);
}
type Reparto = ReturnType<typeof repartir>;

/** Lo que ocupa cada clase sin lo que añade cada programa para distinguirlas. */
const bytesDeDatos = (clase: ClaseDeParticula, bytesFrios: number): number =>
  BYTES_CALIENTES + BYTES_DE_COLOR_Y_EDAD + bytesFrios + BYTES_PROPIOS[clase];

/** Los datos de una partícula seguidos, uno detrás de otro, a partir de `direccion`. */
function datosSeguidos(
  direccion: number,
  clase: ClaseDeParticula,
  bytesFrios: number,
): Omit<FichaDeParticula, 'particula' | 'llegar'> {
  const color = direccion + BYTES_CALIENTES;
  const frio = color + BYTES_DE_COLOR_Y_EDAD;
  return {
    clase,
    x: direccion + 4,
    y: direccion + 8,
    vx: direccion + 12,
    vy: direccion + 16,
    fx: direccion + 20,
    fy: direccion + 24,
    brillo: direccion + 28,
    regla: null,
    quietos: [
      { campo: 'id', direccion, bytes: 4 },
      { campo: 'color', direccion: color, bytes: 4 },
      { campo: 'edad', direccion: color + 4, bytes: 4 },
      ...(bytesFrios === 0 ? [] : [{ campo: 'frio' as const, direccion: frio, bytes: bytesFrios }]),
      {
        campo: 'propio',
        direccion: frio + bytesFrios,
        bytes: BYTES_PROPIOS[clase],
      },
    ],
  };
}

/** Lo que va juntando un programa mientras pide memoria. */
interface Obra {
  libre: number;
  readonly bloques: Bloque[];
  readonly fichas: FichaDeParticula[];
  readonly visitas: Visita[];
}

/** Un `malloc`: 16 bytes de alineamiento, 8 de cabecera y 32 como poco. Con 0 bytes no se pide nada. */
function pedir(obra: Obra, bloque: Omit<Bloque, 'direccion'>): number {
  const direccion = obra.libre + CABECERA_DE_MALLOC;
  if (bloque.bytes === 0) return direccion;
  obra.bloques.push({ ...bloque, direccion });
  obra.libre += Math.max(32, redondear(bloque.bytes + 8, 16));
  return direccion;
}

function ponerObjetos(obra: Obra, mundo: Mundo, reparto: Reparto): void {
  const clases = clasesDe(mundo);
  clases.forEach((clase, turno) => {
    if (!reparto.some((una) => una.clase === clase)) return;
    obra.bloques.push({
      id: `tabla-virtual-${clase}`,
      direccion: TABLAS_VIRTUALES + turno * BYTES_DE_TABLA_VIRTUAL,
      bytes: BYTES_DE_TABLA_VIRTUAL,
      clase,
      guarda: 'tabla-virtual',
    });
  });
  const punteros = pedir(obra, {
    id: 'punteros',
    bytes: reparto.length * PUNTERO,
    clase: null,
    guarda: 'punteros',
  });
  const lugares = reparto.map((_, lugar) => lugar);
  const orden = mundo.barajados ? barajar(crearAzar(mundo.semilla), lugares).valor : lugares;
  const lugarDe = new Map(orden.map((cual, lugar) => [cual, lugar]));
  reparto.forEach(({ particula, clase }, cual) => {
    const bytes = redondear(PUNTERO + bytesDeDatos(clase, mundo.bytesFrios), PUNTERO);
    const objeto = pedir(obra, { id: `objeto-${particula}`, bytes, clase, guarda: 'objeto' });
    const tablaVirtual = TABLAS_VIRTUALES + clases.indexOf(clase) * BYTES_DE_TABLA_VIRTUAL;
    obra.fichas.push({
      particula,
      llegar: [
        { direccion: punteros + (lugarDe.get(cual) ?? 0) * PUNTERO, bytes: PUNTERO },
        { direccion: objeto, bytes: PUNTERO },
        { direccion: tablaVirtual + ANTES_DE_LAS_FUNCIONES, bytes: PUNTERO },
      ],
      ...datosSeguidos(objeto + PUNTERO, clase, mundo.bytesFrios),
    });
  });
  for (const cual of orden) {
    const una = reparto[cual];
    if (una !== undefined) obra.visitas.push({ particula: una.particula, sistema: 'todo' });
  }
}

/** Lo que ocupa la clase que más ocupa: lo que se reserva para cualquiera en una unión. */
const laMayor = (mundo: Mundo): number =>
  Math.max(...clasesDe(mundo).map((clase) => bytesDeDatos(clase, mundo.bytesFrios)));

function ponerTabla(obra: Obra, mundo: Mundo, reparto: Reparto): void {
  const clases = clasesDe(mundo);
  const MARCA = 4;
  const elemento = MARCA + laMayor(mundo);
  if (reparto.length > 0) {
    obra.bloques.push({
      id: 'funciones',
      direccion: FUNCIONES,
      bytes: clases.length * PUNTERO,
      clase: null,
      guarda: 'funciones',
    });
  }
  const particulas = pedir(obra, {
    id: 'particulas',
    bytes: reparto.length * elemento,
    clase: null,
    guarda: 'elementos',
  });
  reparto.forEach(({ particula, clase }, lugar) => {
    const direccion = particulas + lugar * elemento;
    obra.fichas.push({
      particula,
      llegar: [
        { direccion, bytes: 1 },
        { direccion: FUNCIONES + clases.indexOf(clase) * PUNTERO, bytes: PUNTERO },
      ],
      ...datosSeguidos(direccion + MARCA, clase, mundo.bytesFrios),
    });
    obra.visitas.push({ particula, sistema: 'todo' });
  });
}

function ponerVariante(obra: Obra, mundo: Mundo, reparto: Reparto): void {
  const indice = laMayor(mundo);
  const elemento = redondear(indice + 1, 4);
  const particulas = pedir(obra, {
    id: 'particulas',
    bytes: reparto.length * elemento,
    clase: null,
    guarda: 'elementos',
  });
  reparto.forEach(({ particula, clase }, lugar) => {
    const direccion = particulas + lugar * elemento;
    obra.fichas.push({
      particula,
      llegar: [{ direccion: direccion + indice, bytes: 1 }],
      ...datosSeguidos(direccion, clase, mundo.bytesFrios),
    });
    obra.visitas.push({ particula, sistema: 'todo' });
  });
}

/** Las partículas de cada clase, en su orden, y quien les pide memoria a sus arrays. */
function porClases(obra: Obra, mundo: Mundo, reparto: Reparto) {
  return clasesDe(mundo).map((clase) => {
    const suyas = reparto.filter((una) => una.clase === clase);
    const columna = (campo: string, bytes: number): number =>
      pedir(obra, { id: `${clase}-${campo}`, bytes: suyas.length * bytes, clase, guarda: 'campo' });
    return { clase, suyas, columna };
  });
}

function ponerCampos(obra: Obra, mundo: Mundo, reparto: Reparto): void {
  const { bytesFrios } = mundo;
  for (const { clase, suyas, columna } of porClases(obra, mundo, reparto)) {
    const propios = BYTES_PROPIOS[clase];
    const id = columna('id', 4);
    const x = columna('x', 4);
    const y = columna('y', 4);
    const vx = columna('vx', 4);
    const vy = columna('vy', 4);
    const fx = columna('fx', 4);
    const fy = columna('fy', 4);
    const brillo = columna('brillo', 4);
    const color = columna('color', 4);
    const edad = columna('edad', 4);
    const frio = columna('frio', bytesFrios);
    const propio = columna('propio', propios);
    suyas.forEach(({ particula }, i) => {
      obra.fichas.push({
        particula,
        clase,
        llegar: [],
        x: x + i * 4,
        y: y + i * 4,
        vx: vx + i * 4,
        vy: vy + i * 4,
        fx: fx + i * 4,
        fy: fy + i * 4,
        brillo: brillo + i * 4,
        regla: null,
        quietos: [
          { campo: 'id', direccion: id + i * 4, bytes: 4 },
          { campo: 'color', direccion: color + i * 4, bytes: 4 },
          { campo: 'edad', direccion: edad + i * 4, bytes: 4 },
          ...(bytesFrios === 0
            ? []
            : [{ campo: 'frio' as const, direccion: frio + i * bytesFrios, bytes: bytesFrios }]),
          { campo: 'propio', direccion: propio + i * propios, bytes: propios },
        ],
      });
      obra.visitas.push({ particula, sistema: 'todo' });
    });
  }
}

const SISTEMAS = ['amortiguar', 'caer', 'frenar', 'mover', 'rebotar'] as const;

/** Los componentes que solo llevan algunas: sin freno o sin ligereza, el sistema que los usa se las salta. */
const frena = (clase: ClaseDeParticula): boolean => REGLAS_DE_CLASE[clase].arrastre !== 1;
const amortigua = (clase: ClaseDeParticula): boolean => REGLAS_DE_CLASE[clase].escalaFuerza !== 1;

function ponerEntidades(obra: Obra, mundo: Mundo, reparto: Reparto): void {
  const aspectoBytes = BYTES_DE_COLOR_Y_EDAD + mundo.bytesFrios;
  const tablas = porClases(obra, mundo, reparto);
  for (const { clase, suyas, columna } of tablas) {
    const propios = BYTES_PROPIOS[clase];
    const entidad = columna('entidad', 4);
    const posicion = columna('posicion', 8);
    const velocidad = columna('velocidad', 8);
    const empuje = columna('empuje', 8);
    const brillo = columna('brillo', 4);
    const peso = columna('peso', 4);
    const freno = frena(clase) ? columna('freno', 4) : null;
    const ligereza = amortigua(clase) ? columna('ligereza', 4) : null;
    const rebote = columna('rebote', 4);
    const aspecto = columna('aspecto', aspectoBytes);
    const propio = columna('propio', propios);
    suyas.forEach(({ particula }, i) => {
      const suAspecto = aspecto + i * aspectoBytes;
      obra.fichas.push({
        particula,
        clase,
        llegar: [],
        x: posicion + i * 8,
        y: posicion + i * 8 + 4,
        vx: velocidad + i * 8,
        vy: velocidad + i * 8 + 4,
        fx: empuje + i * 8,
        fy: empuje + i * 8 + 4,
        brillo: brillo + i * 4,
        regla: {
          peso: peso + i * 4,
          freno: freno === null ? null : freno + i * 4,
          ligereza: ligereza === null ? null : ligereza + i * 4,
          rebote: rebote + i * 4,
        },
        quietos: [
          { campo: 'id', direccion: entidad + i * 4, bytes: 4 },
          { campo: 'color', direccion: suAspecto, bytes: 4 },
          { campo: 'edad', direccion: suAspecto + 4, bytes: 4 },
          ...(mundo.bytesFrios === 0
            ? []
            : [{ campo: 'frio' as const, direccion: suAspecto + 8, bytes: mundo.bytesFrios }]),
          { campo: 'propio', direccion: propio + i * propios, bytes: propios },
        ],
      });
    });
  }
  for (const sistema of SISTEMAS) {
    for (const { clase, suyas } of tablas) {
      if (sistema === 'frenar' && !frena(clase)) continue;
      if (sistema === 'amortiguar' && !amortigua(clase)) continue;
      for (const { particula } of suyas) obra.visitas.push({ particula, sistema });
    }
  }
}

function poner(obra: Obra, programa: IdPrograma, mundo: Mundo, reparto: Reparto): void {
  switch (programa) {
    case 'objetos':
      ponerObjetos(obra, mundo, reparto);
      break;
    case 'tabla':
      ponerTabla(obra, mundo, reparto);
      break;
    case 'variante':
      ponerVariante(obra, mundo, reparto);
      break;
    case 'campos':
      ponerCampos(obra, mundo, reparto);
      break;
    case 'ecs':
      ponerEntidades(obra, mundo, reparto);
      break;
    case 'mezcla':
      ponerEntidades(
        obra,
        mundo,
        reparto.filter(({ clase }) => clase !== 'metralla'),
      );
      ponerObjetos(
        obra,
        mundo,
        reparto.filter(({ clase }) => clase === 'metralla'),
      );
      break;
  }
}

/** Reparte la memoria de un programa como lo hace el de C++ al crearse. */
export function disponer(programa: IdPrograma, mundo: Mundo): Disposicion {
  const obra: Obra = { libre: BASE, bloques: [], fichas: [], visitas: [] };
  poner(obra, programa, mundo, repartir(mundo));
  return {
    programa,
    base: BASE,
    hasta: obra.libre + CABECERA_DE_MALLOC,
    pedida: obra.libre - BASE,
    bloques: obra.bloques,
    fichas: obra.fichas.sort((a, b) => a.particula - b.particula),
    visitas: obra.visitas,
  };
}
