/**
 * Coloca las secciones de un programa donde dice un guion, como lo haría `ld.lld`.
 *
 * Cada región lleva la cuenta de por dónde va. Una sección con `AT >` avanza en dos: en la que vive y en la que
 * se carga. Se compara con lo que ha hecho `ld.lld` 21 en `_pruebas/enlaces.ts`.
 */
import { esDescarte, leerGuion } from './guion.ts';
import type { Asignacion, Cuenta, Guion, NoSeEntiende, Recoger, RegionDelGuion, Salida } from './guion.ts';

/** Una sección de un archivo compilado. */
export interface SeccionDeEntrada {
  readonly archivo: string;
  readonly nombre: string;
  readonly tamano: number;
  readonly alineacion: number;
  /** Si sus bytes están en el archivo. De `.bss` solo se guarda cuánto mide. */
  readonly conBytes: boolean;
  readonly simbolos: readonly { readonly nombre: string; readonly sitio: number }[];
  /** Lo que contiene, si son números conocidos. De las instrucciones no se dice. */
  readonly palabras?: readonly number[];
}

export interface EntradaColocada {
  readonly entrada: SeccionDeEntrada;
  readonly vma: number;
}

export interface SeccionColocada {
  readonly nombre: string;
  readonly vma: number;
  readonly lma: number;
  readonly tamano: number;
  readonly region: string;
  /** La región donde se carga, si el guion lleva `AT >`. */
  readonly carga: string | null;
  readonly conBytes: boolean;
  readonly entradas: readonly EntradaColocada[];
}

export interface Simbolo {
  readonly nombre: string;
  readonly valor: number;
}

/** Con estas, el enlazador se para donde está. */
export type Tropiezo =
  | NoSeEntiende
  | { readonly clase: 'sin-region'; readonly linea: number; readonly region: string }
  | { readonly clase: 'fuera-de-las-regiones'; readonly linea: number; readonly seccion: string }
  | { readonly clase: 'sin-valor'; readonly linea: number; readonly nombre: string }
  | { readonly clase: 'punto-atras'; readonly linea: number; readonly seccion: string };

export type Queja =
  | Tropiezo
  | {
      readonly clase: 'no-cabe';
      readonly seccion: string;
      readonly region: string;
      readonly sobran: number;
    }
  | { readonly clase: 'se-pisan'; readonly una: string; readonly otra: string; readonly cual: 'vma' | 'lma' }
  | { readonly clase: 'sin-recoger'; readonly archivo: string; readonly seccion: string }
  | { readonly clase: 'sin-definir'; readonly nombre: string };

export interface Enlace {
  readonly regiones: readonly RegionDelGuion[];
  readonly secciones: readonly SeccionColocada[];
  readonly simbolos: readonly Simbolo[];
  readonly quejas: readonly Queja[];
}

class Parada extends Error {
  readonly queja: Tropiezo;
  constructor(queja: Tropiezo) {
    super(queja.clase);
    this.queja = queja;
  }
}

interface Obra {
  readonly regiones: RegionDelGuion[];
  readonly pendientes: SeccionDeEntrada[];
  /** Por dónde va cada región. */
  readonly cursores: Map<string, number>;
  readonly secciones: SeccionColocada[];
  readonly simbolos: Map<string, number>;
  readonly quejas: Queja[];
  punto: number;
}

export const alinear = (direccion: number, a: number): number => Math.ceil(direccion / a) * a;

function regionDe({ regiones }: Obra, region: string, linea: number): RegionDelGuion {
  const suya = regiones.find(({ nombre }) => nombre === region);
  if (suya === undefined) throw new Parada({ clase: 'sin-region', linea, region });
  return suya;
}

function hacer(obra: Obra, cuenta: Cuenta, linea: number): number {
  const sinValor = (nombre: string): Parada => new Parada({ clase: 'sin-valor', linea, nombre });
  switch (cuenta.tipo) {
    case 'numero':
      return cuenta.valor;
    case 'punto':
      return obra.punto;
    case 'alinear':
      return alinear(obra.punto, Math.max(1, hacer(obra, cuenta.a, linea)));
    case 'de-region':
      return regionDe(obra, cuenta.region, linea)[cuenta.que];
    case 'suma':
      return hacer(obra, cuenta.una, linea) + cuenta.signo * hacer(obra, cuenta.otra, linea);
    case 'simbolo': {
      const valor = obra.simbolos.get(cuenta.nombre);
      if (valor === undefined) throw sinValor(cuenta.nombre);
      return valor;
    }
    case 'de-seccion': {
      const seccion = obra.secciones.find(({ nombre }) => nombre === cuenta.seccion);
      if (seccion === undefined) throw sinValor(cuenta.seccion);
      return seccion[cuenta.que];
    }
  }
}

const comoPatron = (texto: string): RegExp => {
  const literal = texto.replaceAll('.', String.raw`\.`).replaceAll('$', String.raw`\$`);
  return new RegExp(`^${literal.replaceAll('*', '.*').replaceAll('?', '.')}$`, 'u');
};

/**
 * Las secciones que se lleva una orden, que ya no podrá llevarse nadie más. Salen en el orden de los archivos,
 * también las de varios patrones: `*(.text .rodata)` las mezcla, y `*(.text) *(.rodata)` son dos órdenes.
 */
function recoger({ pendientes }: Obra, { patrones }: Recoger): readonly SeccionDeEntrada[] {
  const formas = patrones.map(comoPatron);
  const suyas = pendientes.filter(({ nombre }) => formas.some((forma) => forma.test(nombre)));
  for (const una of suyas) pendientes.splice(pendientes.indexOf(una), 1);
  return suyas;
}

function avanzarRegion(obra: Obra, region: RegionDelGuion, hasta: number, seccion: string): void {
  obra.cursores.set(region.nombre, hasta);
  const sobran = hasta - (region.desde + region.cuantos);
  if (sobran > 0) obra.quejas.push({ clase: 'no-cabe', seccion, region: region.nombre, sobran });
}

/** Lo que hay que saber antes de colocar una sección: qué se lleva y a qué múltiplo tiene que empezar. */
type Tramo = Asignacion | { readonly tipo: 'entradas'; readonly entradas: readonly SeccionDeEntrada[] };

function llenar(obra: Obra, seccion: string, tramos: readonly Tramo[]): readonly EntradaColocada[] {
  const colocadas: EntradaColocada[] = [];
  for (const tramo of tramos) {
    if (tramo.tipo === 'entradas') {
      for (const entrada of tramo.entradas) {
        const vma = alinear(obra.punto, entrada.alineacion);
        colocadas.push({ entrada, vma });
        for (const { nombre, sitio } of entrada.simbolos) obra.simbolos.set(nombre, vma + sitio);
        obra.punto = vma + entrada.tamano;
      }
      continue;
    }
    const { nombre, cuenta, linea } = tramo;
    const valor = hacer(obra, cuenta, linea);
    if (nombre !== '.') obra.simbolos.set(nombre, valor);
    else if (valor < obra.punto) throw new Parada({ clase: 'punto-atras', linea, seccion });
    else obra.punto = valor;
  }
  return colocadas;
}

function colocar(obra: Obra, salida: Salida): void {
  const { nombre, linea, sinCargar, dentro } = salida;
  const tramos = dentro.map((orden): Tramo =>
    orden.tipo === 'asignar' ? orden : { tipo: 'entradas', entradas: recoger(obra, orden) },
  );
  if (esDescarte(salida)) return;
  if (salida.region === null) throw new Parada({ clase: 'fuera-de-las-regiones', linea, seccion: nombre });
  const suyas = tramos.flatMap((tramo) => (tramo.tipo === 'entradas' ? tramo.entradas : []));
  const alineacion = Math.max(1, ...suyas.map((entrada) => entrada.alineacion));
  const porDondeVa = ({ nombre: region, desde }: RegionDelGuion): number =>
    obra.cursores.get(region) ?? desde;

  const region = regionDe(obra, salida.region, linea);
  const carga = salida.carga === null ? region : regionDe(obra, salida.carga, linea);
  const vma = alinear(porDondeVa(region), alineacion);
  // Lo que se salta para empezar en su múltiplo, se lo salta también la copia.
  const lma = alinear(porDondeVa(carga) + vma - porDondeVa(region), alineacion);
  obra.punto = vma;
  const entradas = llenar(obra, nombre, tramos);
  const tamano = obra.punto - vma;
  const conBytes = !sinCargar && suyas.some((entrada) => entrada.conBytes);
  obra.secciones.push({
    nombre,
    vma,
    lma,
    tamano,
    region: region.nombre,
    carga: salida.carga,
    conBytes,
    entradas,
  });
  // Una sección vacía en la que el guion no apunta nada se quita antes de repartir la memoria.
  if (tamano === 0 && tramos.every(({ tipo }) => tipo === 'entradas')) return;
  avanzarRegion(obra, region, vma + tamano, nombre);
  if (carga !== region) avanzarRegion(obra, carga, lma + tamano, nombre);
}

/** Dos regiones que se solapan llevan dos cuentas distintas y pueden poner dos cosas en el mismo sitio. */
function buscarPisadas({ secciones, quejas }: Obra): void {
  for (const cual of ['vma', 'lma'] as const) {
    const llenas = secciones.filter(({ tamano }) => tamano > 0);
    const seguidas = llenas.toSorted((una, otra) => una[cual] - otra[cual]);
    seguidas.forEach((una, i) => {
      const otra = seguidas[i + 1];
      if (otra !== undefined && una[cual] + una.tamano > otra[cual]) {
        quejas.push({ clase: 'se-pisan', una: una.nombre, otra: otra.nombre, cual });
      }
    });
  }
}

function levantar(obra: Obra, { regiones, ordenes }: Guion, pide: readonly string[]): void {
  for (const { nombre, desde, cuantos, linea } of regiones) {
    obra.regiones.push({ nombre, desde: hacer(obra, desde, linea), cuantos: hacer(obra, cuantos, linea) });
  }
  for (const orden of ordenes) {
    if (orden.tipo === 'salida') colocar(obra, orden);
    else if (orden.nombre === '.') obra.punto = hacer(obra, orden.cuenta, orden.linea);
    else obra.simbolos.set(orden.nombre, hacer(obra, orden.cuenta, orden.linea));
  }
  buscarPisadas(obra);
  for (const { archivo, nombre } of obra.pendientes) {
    obra.quejas.push({ clase: 'sin-recoger', archivo, seccion: nombre });
  }
  for (const nombre of pide) {
    if (!obra.simbolos.has(nombre)) obra.quejas.push({ clase: 'sin-definir', nombre });
  }
}

/**
 * Enlaza un programa con un guion. `pide` son los nombres que usan sus funciones y no define ningún archivo.
 * Se para en la primera línea con la que no puede y devuelve lo que llevara colocado.
 */
export function enlazar(
  texto: string,
  entradas: readonly SeccionDeEntrada[],
  pide: readonly string[],
): Enlace {
  const obra: Obra = {
    regiones: [],
    pendientes: [...entradas],
    cursores: new Map(),
    secciones: [],
    simbolos: new Map(),
    quejas: [],
    punto: 0,
  };
  const guion = leerGuion(texto);
  if ('clase' in guion) obra.quejas.push(guion);
  else {
    try {
      levantar(obra, guion, pide);
    } catch (error) {
      if (!(error instanceof Parada)) throw error;
      obra.quejas.push(error.queja);
    }
  }
  return {
    regiones: obra.regiones,
    secciones: obra.secciones,
    simbolos: [...obra.simbolos].map(([nombre, valor]) => ({ nombre, valor })),
    quejas: obra.quejas,
  };
}
