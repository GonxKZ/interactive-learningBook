/** Qué se enseña en cada papel, cuánto ocupa el programa en el disco y en la memoria, y por dónde va cada hilo. */
import { FUERA, esAutomatico } from '#dominio/laboratorios/lab04/mapa/codigo.ts';
import type { Objeto } from '#dominio/laboratorios/lab04/mapa/codigo.ts';
import { SECCIONES, bytesDeSeccion, seccionDe } from '#dominio/laboratorios/lab04/mapa/colocar.ts';
import type { Seccion } from '#dominio/laboratorios/lab04/mapa/colocar.ts';
import type { Cambio, EstadoDeMapa, SucesoDeMapa } from '#dominio/laboratorios/lab04/mapa/motor.ts';
import {
  bytesEnElArchivo,
  examinarPieza,
  idDeCodigo,
  idDeMarco,
  idDeObjeto,
} from '#dominio/laboratorios/lab04/mapa/piezas.ts';

/** Los objetos que ya tienen sitio en una sección, en el orden en que se declaran. */
export const objetosEn = (
  { archivo, compilador, colocados }: EstadoDeMapa,
  seccion: Seccion,
): readonly Objeto[] =>
  archivo.objetos.filter(
    (objeto) => colocados.includes(objeto.nombre) && seccionDe(objeto, compilador) === seccion,
  );

/** Lo que miden los datos del programa en cada sitio. La barra más larga es la de la memoria. */
export function loQueOcupa(estado: EstadoDeMapa): { readonly disco: number; readonly memoria: number } {
  const { archivo, compilador, colocados } = estado;
  const puestos = archivo.objetos.filter(({ nombre }) => colocados.includes(nombre));
  const memoria = SECCIONES.reduce((suma, seccion) => suma + bytesDeSeccion(puestos, seccion, compilador), 0);
  return { disco: bytesEnElArchivo(estado), memoria };
}

/** Las piezas en las que está un objeto ahora mismo: en una sección o en cada marco de su función. */
export function dondeEsta({ marcos, colocados }: EstadoDeMapa, objeto: Objeto): readonly string[] {
  if (!esAutomatico(objeto)) return colocados.includes(objeto.nombre) ? [idDeObjeto(objeto.nombre)] : [];
  const suyo = idDeObjeto(objeto.nombre).replace(/^objeto\//u, '');
  return marcos
    .filter(({ funcion }) => funcion === objeto.donde)
    .map(({ numero }) => `${idDeMarco(numero)}/${suyo}`);
}

/** Los nombres de lo que ha buscado sitio en el último paso. */
export function buscanSitio(sucesos: readonly SucesoDeMapa[], { archivo }: EstadoDeMapa): readonly string[] {
  return sucesos.flatMap((suceso) => {
    if (suceso.tipo === 'cambia') return [suceso.ahora.nombre];
    if (suceso.tipo !== 'paso') return [];
    const { paso } = suceso;
    if (paso.tipo === 'colocar') return [paso.nombre];
    if (paso.tipo !== 'llamar') return [];
    return archivo.objetos
      .filter((objeto) => objeto.donde === paso.funcion && esAutomatico(objeto))
      .map(({ nombre }) => nombre);
  });
}

export interface Hilo {
  readonly desde: string;
  readonly hacia: string;
}

/** Los hilos que se tienden: de cada puntero a lo suyo y, de lo que acaba de buscar sitio, el de su declaración. */
export function hilosDe(estado: EstadoDeMapa, recientes: readonly string[]): readonly Hilo[] {
  const punteros = [...estado.archivo.objetos.flatMap((objeto) => dondeEsta(estado, objeto))];
  return [...punteros, ...recientes.map(idDeCodigo)].flatMap((desde) =>
    (examinarPieza(estado, desde)?.relaciones ?? [])
      .filter(({ tipo }) => tipo === 'apunta' || tipo === 'transforma')
      .map(({ hacia }) => ({ desde, hacia })),
  );
}

export interface Caja {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}

/** Lo que se ve de una caja que está dentro de un papel que se corre. `null` si no asoma. */
export function loQueAsoma(caja: Caja, papel: Caja): Caja | null {
  const x = Math.max(caja.x, papel.x);
  const y = Math.max(caja.y, papel.y);
  const ancho = Math.min(caja.x + caja.ancho, papel.x + papel.ancho) - x;
  const alto = Math.min(caja.y + caja.alto, papel.y + papel.alto) - y;
  return ancho <= 0 || alto < Math.min(8, caja.alto) ? null : { x, y, ancho, alto };
}

/**
 * Cuánto hay que correr un papel, y nada más, para que se vea lo que ha cambiado. Por renglones enteros. Si no cabe,
 * se enseña desde donde empieza.
 */
export function porRenglones(
  corrido: number,
  { arriba, abajo }: { readonly arriba: number; readonly abajo: number },
  { alto, renglon }: { readonly alto: number; readonly renglon: number },
): number {
  if (arriba >= corrido - 1 && abajo <= corrido + alto + 1) return corrido;
  const hasta = arriba < corrido ? arriba : Math.min(arriba, abajo - alto);
  const renglones = hasta / renglon;
  return Math.max(
    0,
    (arriba < corrido ? Math.floor(renglones + 0.05) : Math.ceil(renglones - 0.05)) * renglon,
  );
}

const redondear = (numero: number): number => Math.round(numero * 10) / 10;

/** Un extremo de un hilo: lo que se ve de la pieza y el papel en el que está. */
export interface Extremo {
  readonly caja: Caja;
  readonly papel: Caja;
}

const derecha = ({ x, ancho }: Caja): number => x + ancho;
const mitad = ({ y, alto }: Caja): number => redondear(y + alto / 2);
/** La punta de la flecha, en `x`, `y`. */
const punta = (x: number, y: number, haciaLaDerecha: boolean): string => {
  const cola = redondear(haciaLaDerecha ? x - 4 : x + 4);
  return `M${cola} ${redondear(y - 3)}L${redondear(x)} ${y}L${cola} ${redondear(y + 3)}`;
};

/** Lo que hay entre un carril y el siguiente, por el margen de los papeles. */
const CARRIL = 3;

/**
 * El camino de un hilo. Entre dos papeles que están uno al lado del otro va de costado a costado, y si hay otro en
 * medio pasa por detrás de él. Si no, baja o sube por el margen de la derecha, cada uno por su carril.
 */
export function caminoEntre(
  desde: Extremo,
  hasta: Extremo,
  { tapa = null, carril = 0 }: { readonly tapa?: Caja | null; readonly carril?: number } = {},
): string {
  const [y1, y2] = [mitad(desde.caja), mitad(hasta.caja)];
  const [x1, x2] = [redondear(derecha(desde.caja)), redondear(hasta.caja.x)];
  if (derecha(desde.papel) <= hasta.papel.x) {
    const llega = tapa === null ? x2 : redondear(tapa.x);
    const medio = redondear((x1 + llega) / 2);
    const detras = tapa === null ? '' : `M${redondear(derecha(tapa))} ${y2}H${x2}`;
    return `M${x1} ${y1}C${medio} ${y1} ${medio} ${y2} ${llega} ${y2}${detras}${punta(x2, y2, true)}`;
  }
  const final = redondear(derecha(hasta.caja));
  const fuera = redondear(Math.max(derecha(desde.papel), derecha(hasta.papel)) + CARRIL * (1 + carril));
  const vuelta = Math.min(CARRIL, Math.abs(y2 - y1) / 2);
  const [dobla, sale] = [redondear(fuera - vuelta), y2 > y1 ? vuelta : -vuelta];
  return (
    `M${x1} ${y1}H${dobla}Q${fuera} ${y1} ${fuera} ${redondear(y1 + sale)}` +
    `V${redondear(y2 - sale)}Q${fuera} ${y2} ${dobla} ${y2}H${final}${punta(final, y2, false)}`
  );
}

/** Lo que hace cada tirón a una palabra de la declaración. */
export interface Tiron {
  readonly que: string;
  readonly dice: string;
  readonly puesto: boolean;
  readonly cambio: Cambio;
}

const SIGUIENTE_VALOR = { ninguno: 'cero', cero: 'otro', otro: 'ninguno' } as const;
const ESCRITO = { ninguno: 'sin valor', cero: '= 0', otro: '= 1' } as const;

/** El valor, escrito como en su declaración. */
const valorDe = ({ tipo, valor }: Objeto): string => {
  if (tipo === 'texto') return { ninguno: 'sin valor', cero: '= NULL', otro: '= "hola"' }[valor];
  if (tipo === 'puntero') return { ninguno: 'sin valor', cero: '= NULL', otro: '= malloc' }[valor];
  return ESCRITO[valor];
};

/** Lo que se puede cambiar de una declaración, con cómo está ahora. */
export function tironesDe(objeto: Objeto, { funciones }: EstadoDeMapa['archivo']): readonly Tiron[] {
  const { almacen, constante = false, valor, donde } = objeto;
  const sitios = [FUERA, ...funciones.map(({ nombre }) => nombre)];
  const otroSitio = sitios[(sitios.indexOf(donde) + 1) % sitios.length] ?? FUERA;
  return [
    {
      que: 'static',
      dice: 'static',
      puesto: almacen === 'static',
      cambio: { que: 'almacen', almacen: almacen === 'static' ? null : 'static' },
    },
    {
      que: 'hilo',
      dice: 'de hilo',
      puesto: almacen === 'hilo',
      cambio: { que: 'almacen', almacen: almacen === 'hilo' ? null : 'hilo' },
    },
    {
      que: 'const',
      dice: 'const',
      puesto: constante,
      cambio: { que: 'constante', constante: !constante },
    },
    {
      que: 'valor',
      dice: valorDe(objeto),
      puesto: valor !== 'ninguno',
      cambio: { que: 'valor', valor: SIGUIENTE_VALOR[valor] },
    },
    {
      que: 'donde',
      dice: donde === FUERA ? 'fuera' : `en ${donde}`,
      puesto: donde !== FUERA,
      cambio: { que: 'donde', donde: otroSitio },
    },
  ];
}
