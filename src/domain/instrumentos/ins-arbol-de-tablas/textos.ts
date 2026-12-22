/** Todo lo que dice el instrumento. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { LINEAS, PAGINA, esPagina, lineaDe } from './arbol.ts';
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

const UNIDADES = ['KiB', 'MiB', 'GiB', 'TiB'] as const;

/** Un número de páginas, en la unidad más grande en la que sale entero. */
export function tamano(paginas: number): string {
  let cantidad = paginas * (PAGINA / 1024);
  let unidad = 0;
  while (cantidad >= 1024 && cantidad % 1024 === 0 && unidad < UNIDADES.length - 1) {
    cantidad /= 1024;
    unidad += 1;
  }
  return `${numero(cantidad)} ${UNIDADES[unidad] ?? 'KiB'}`;
}

const separadas = (salto: number): string => `una cada ${tamano(salto)}`;

function describirOrden(orden: Orden): string {
  switch (orden.tipo) {
    case 'poner':
      return esPagina(orden.pagina)
        ? `Poner la página ${direccion(orden.pagina)}`
        : 'Poner una página que no existe';
    case 'poner-varias':
      if (![orden.desde, orden.cuantas, orden.salto].every(esPagina)) return 'Poner páginas que no existen';
      return orden.salto === 1
        ? `Poner ${numero(orden.cuantas)} páginas seguidas`
        : `Poner ${numero(orden.cuantas)} páginas, ${separadas(orden.salto)}`;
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
  const encima = piso === 0 ? 1 : piso === 1 ? 2 : 3;
  return `La línea ${cual % LINEAS} de la ${SIGLAS[encima]}`;
}

const van = (verbo: 'Va' | 'Queda', tablas: number, paginas: number): string =>
  `${verbo}${tablas === 1 ? '' : 'n'} ${cuantas(tablas, 'tabla', 'tablas')} para ${cuantas(paginas, 'página', 'páginas')}.`;

const POR_QUE_NO: Readonly<Record<Motivo, string>> = {
  direccion: 'Ahí no hay ninguna página del programa. Su mitad del espacio llega hasta `0x7fffffffffff`.',
  'ya-esta': 'Esa página ya está puesta.',
  'no-esta': 'Esa página no está puesta.',
  demasiadas: 'Aquí caben 128 páginas como mucho. Con más, el dibujo no se podría leer.',
  ocupado: 'Hay una página a medias. Deja que acabe.',
  'nada-pendiente': 'No queda nada pendiente. Prueba a poner una página tú.',
};

function contar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'empieza':
      return `Hay que poner la página ${direccion(suceso.pagina)}. Se empieza por la PML4, que está siempre.`;
    case 'baja':
      return `${laDeEncima(suceso.tabla)} ya lleva a una ${SIGLAS[suceso.tabla.piso]}. No hay que crear nada.`;
    case 'crea':
      return `${laDeEncima(suceso.tabla)} está vacía. Se crea una ${SIGLAS[suceso.tabla.piso]}, otros 4 KiB, y se apunta ahí.`;
    case 'puesta': {
      const { pagina, nuevas, tablas, paginas } = suceso;
      const creadas =
        nuevas === 0
          ? 'No ha hecho falta crear ninguna tabla.'
          : `Ha hecho falta crear ${cuantas(nuevas, 'tabla', 'tablas')}.`;
      return `La página se apunta en la línea ${lineaDe(pagina, 0)} de la PT. ${creadas} ${van('Va', tablas, paginas)}`;
    }
    case 'puestas': {
      const { desde, cuantas: entran, salto, nuevas, tablas, paginas } = suceso;
      const como =
        salto === 1
          ? `páginas seguidas a partir de ${direccion(desde)}`
          : `páginas a partir de ${direccion(desde)}, ${separadas(salto)}`;
      return `Entran ${numero(entran)} ${como}. Han hecho falta ${cuantas(nuevas, 'tabla nueva', 'tablas nuevas')}. ${van('Va', tablas, paginas)}`;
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
      return POR_QUE_NO[suceso.motivo];
  }
}

export const narrar = (suceso: Suceso): Narracion => ({ texto: contar(suceso) });
