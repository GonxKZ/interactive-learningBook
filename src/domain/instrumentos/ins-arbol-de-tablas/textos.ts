/** Todo lo que dice el instrumento. */
import { LINEAS, PAGINA, RAIZ, encimaDe, esCantidad, esPagina, lineaDe, primeraPaginaDe } from './arbol.ts';
import type { Piso, Tabla } from './arbol.ts';
import type { Accion, Estado, Motivo, Orden, Suceso } from './estado.ts';

const ESPACIO_FINO = '\u202F';

export const SIGLAS: Readonly<Record<Piso, string>> = { 0: 'PT', 1: 'PD', 2: 'PDPT', 3: 'PML4' };

/** Con espacio fino a partir de cinco cifras: 4096, 16 384. */
export function numero(valor: number): string {
  const cifras = String(valor);
  return cifras.length < 5 ? cifras : cifras.replace(/\B(?=(\d{3})+$)/gu, ESPACIO_FINO);
}

export const cuantas = (cantidad: number, una: string, varias: string): string =>
  `${numero(cantidad)} ${cantidad === 1 ? una : varias}`;

export const direccion = (pagina: number): string => `\`0x${(pagina * PAGINA).toString(16)}\``;

/** El nombre de una tabla, con la primera dirección que cubre. La primera tabla es una sola y no la necesita. */
export const nombreDeTabla = (tabla: Tabla): string =>
  tabla.piso === RAIZ ? 'la PML4' : `la ${SIGLAS[tabla.piso]} de ${direccion(primeraPaginaDe(tabla))}`;

const UNIDADES = ['KiB', 'MiB', 'GiB', 'TiB'] as const;

/** Un número de páginas, en la unidad más grande en la que sale entero. Con cinco cifras o más, redondeado. */
export function tamano(paginas: number): string {
  let cantidad = paginas * (PAGINA / 1024);
  let unidad = 0;
  while (cantidad >= 1024 && cantidad % 1024 === 0 && unidad < UNIDADES.length - 1) {
    cantidad /= 1024;
    unidad += 1;
  }
  const exacta = cantidad < 10_000;
  while (!exacta && cantidad >= 1024 && unidad < UNIDADES.length - 1) {
    cantidad /= 1024;
    unidad += 1;
  }
  const escrita = `${numero(Math.round(cantidad))} ${UNIDADES[unidad] ?? 'KiB'}`;
  return exacta ? escrita : `unos ${escrita}`;
}

const separadas = (salto: number): string => `una cada ${tamano(salto)}`;

const ponerUna = (pagina: number): string =>
  esPagina(pagina) ? `Poner la página ${direccion(pagina)}` : 'Poner una página que no existe';

function describirVarias({
  desde,
  cuantas: entran,
  salto,
}: Extract<Orden, { tipo: 'poner-varias' }>): string {
  if (!esCantidad(entran)) return 'Poner un número de páginas que no vale';
  if (!esCantidad(salto)) return 'Poner páginas con una separación que no vale';
  if (entran === 1) return ponerUna(desde);
  if (![desde, desde + (entran - 1) * salto].every(esPagina)) return 'Poner páginas que no existen';
  return `Poner ${numero(entran)} páginas${salto === 1 ? ' seguidas' : `, ${separadas(salto)}`}`;
}

function describirOrden(orden: Orden): string {
  switch (orden.tipo) {
    case 'poner':
      return ponerUna(orden.pagina);
    case 'poner-varias':
      return describirVarias(orden);
    case 'quitar':
      return esPagina(orden.pagina)
        ? `Quitar la página ${direccion(orden.pagina)}`
        : 'Quitar una página que no existe';
  }
}

export function describir(accion: Accion, { tarea, guion }: Estado): string {
  if (accion.tipo === 'seguir') {
    if (tarea === null) return 'No hay nada a medias';
    if (tarea.piso === 0) return 'Apuntar la página en la PT';
    return `Mirar la línea ${lineaDe(tarea.pagina, tarea.piso)} de la ${SIGLAS[tarea.piso]}`;
  }
  if (accion.tipo !== 'guion') return describirOrden(accion);
  const [orden] = guion;
  return orden === undefined ? 'No queda nada en el guion' : describirOrden(orden);
}

/** Desde qué línea de qué tabla se llega a esta. */
function laDeEncima({ piso, cual }: Tabla): string {
  return `La línea ${cual % LINEAS} de la ${SIGLAS[encimaDe(piso)]}`;
}

const van = (verbo: 'Va' | 'Queda', tablas: number, paginas: number): string =>
  `${verbo}${tablas === 1 ? '' : 'n'} ${cuantas(tablas, 'tabla', 'tablas')} para ${cuantas(paginas, 'página', 'páginas')}.`;

function porQueNo(pega: Motivo): string {
  switch (pega.motivo) {
    case 'direccion':
      return 'Ahí no hay ninguna página del programa. Su mitad del espacio llega hasta `0x7fffffffffff`.';
    case 'cuantas':
      return 'Hay que poner un número entero de páginas, y una por lo menos.';
    case 'separacion':
      return 'De una página a la siguiente tiene que haber un número entero de páginas, y una por lo menos. Con cero serían todas la misma.';
    case 'demasiadas':
      return 'Aquí caben 128 páginas como mucho. Con más, el dibujo no se podría leer.';
    case 'ya-esta':
      return `La página ${direccion(pega.pagina)} ya está puesta.`;
    case 'no-esta':
      return `La página ${direccion(pega.pagina)} no está puesta.`;
    case 'ocupado':
      return 'Hay una página a medias. Deja que acabe.';
    case 'nada-pendiente':
      return 'No queda nada pendiente. Prueba a poner una página tú.';
  }
}

const creadas = (nuevas: number): string =>
  nuevas === 0
    ? 'No ha hecho falta crear ninguna tabla.'
    : `Ha hecho falta crear ${cuantas(nuevas, 'tabla', 'tablas')}.`;

function lasQueEntran({ desde, cuantas: entran, salto }: Extract<Suceso, { tipo: 'puestas' }>): string {
  if (entran === 1) return `Entra la página ${direccion(desde)}.`;
  return salto === 1
    ? `Entran ${numero(entran)} páginas seguidas a partir de ${direccion(desde)}.`
    : `Entran ${numero(entran)} páginas a partir de ${direccion(desde)}, ${separadas(salto)}.`;
}

export function contar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'empieza':
      return `Hay que poner la página ${direccion(suceso.pagina)}. Se empieza por la PML4, que está siempre.`;
    case 'baja':
      return `${laDeEncima(suceso.tabla)} ya lleva a una ${SIGLAS[suceso.tabla.piso]}. Se baja por ella.`;
    case 'crea':
      return `${laDeEncima(suceso.tabla)} está vacía. Se crea una ${SIGLAS[suceso.tabla.piso]}, otros 4 KiB, y se apunta ahí.`;
    case 'puesta': {
      const { pagina, nuevas, tablas, paginas } = suceso;
      return `La página se apunta en la línea ${lineaDe(pagina, 0)} de la PT. ${creadas(nuevas)} ${van('Va', tablas, paginas)}`;
    }
    case 'puestas': {
      const { nuevas, tablas, paginas } = suceso;
      return `${lasQueEntran(suceso)} ${creadas(nuevas)} ${van('Va', tablas, paginas)}`;
    }
    case 'quitada': {
      const { pagina, liberadas, tablas, paginas } = suceso;
      const resto =
        liberadas === 0
          ? 'se va. Sus tablas las usan otras páginas, así que siguen ahí.'
          : `se va, y con ella ${cuantas(liberadas, 'tabla que se ha quedado vacía', 'tablas que se han quedado vacías')}.`;
      return `La página ${direccion(pagina)} ${resto} ${van('Queda', tablas, paginas)}`;
    }
    case 'no-procede':
      return porQueNo(suceso);
  }
}
