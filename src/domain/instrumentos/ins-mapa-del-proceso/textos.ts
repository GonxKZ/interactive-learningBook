/** Lo que cuenta el instrumento: qué va a pasar, qué ha pasado y cómo se lee cada número. */
import type { Forma } from './archivos.ts';
import { hexadecimal } from './memoria.ts';
import type { Region } from './memoria.ts';
import { kib } from './nombres.ts';
import type { IdPaso } from './pasos.ts';

/** Con la norma de la RAE: cuatro cifras juntas; a partir de cinco, grupos de tres con espacio fino. */
export const enCifras = (numero: number): string => {
  const cifras = String(numero);
  return cifras.length < 5 ? cifras : cifras.replace(/\B(?=(?:\d{3})+$)/gu, '\u202F');
};

const ESTATICO: Readonly<Partial<Record<IdPaso, string>>> = {
  hilo: 'El arranque pide la memoria del hilo principal',
  monton: 'El arranque llama a `malloc`',
  'cerrar-programa': 'El programa cierra sus tablas',
};

const TITULOS: Readonly<Record<IdPaso, string>> = {
  'segmento-0': '`execve` proyecta las cabeceras del ejecutable',
  'segmento-1': '`execve` proyecta su código',
  'segmento-2': '`execve` proyecta sus constantes',
  'segmento-3': '`execve` proyecta sus datos',
  interprete: '`execve` proyecta el enlazador dinámico',
  prestado: 'Linux añade el vDSO y sus datos',
  pila: '`execve` coloca la pila',
  trabajo: 'El enlazador dinámico pide memoria para trabajar',
  cache: 'El enlazador dinámico abre la lista de bibliotecas',
  reservar: 'El enlazador dinámico reserva sitio para `libc.so.6`',
  'encima-1': 'Pone encima el código de `libc.so.6`',
  'encima-2': 'Pone encima las constantes de `libc.so.6`',
  'encima-3': 'Pone encima los datos de `libc.so.6`',
  'encima-ceros': 'Completa el `.bss` de `libc.so.6`',
  hilo: 'El enlazador dinámico pide la memoria del hilo principal',
  'cerrar-biblioteca': 'Cierra las tablas de `libc.so.6`',
  'cerrar-programa': 'Cierra las tablas del ejecutable',
  'cerrar-enlazador': 'Cierra sus propias tablas',
  'soltar-cache': 'Quita la lista de bibliotecas y salta al ejecutable',
  monton: '`main` llama a `fopen`',
};

export const tituloDe = (paso: IdPaso, forma: Forma): string =>
  (forma === 'estatico' ? ESTATICO[paso] : undefined) ?? TITULOS[paso];

/** Un paso ya dado, con las regiones que ha tocado. */
export interface PasoDado {
  readonly paso: IdPaso;
  readonly forma: Forma;
  readonly regiones: readonly Region[];
}

function enElEstatico(paso: IdPaso, tamano: string): string | null {
  if (paso === 'hilo') {
    return 'No hay enlazador dinámico, así que el código de arranque pide con `brk` la memoria del hilo principal. Así nace el montón.';
  }
  if (paso === 'monton') {
    return `Antes de \`main\`, el arranque llama a \`malloc\`, que sube con \`brk\` el final del montón. Ya mide ${tamano}.`;
  }
  return paso === 'cerrar-programa'
    ? 'El programa quita el permiso de escritura a sus propias tablas, y su región de datos se parte en dos. Ahora empieza `main`.'
    : null;
}

function datosDelEjecutable(regiones: readonly Region[], donde: string): string {
  const ceros = regiones.find(({ archivo }) => archivo === null);
  return ceros === undefined
    ? `Los datos se pueden escribir. Empiezan en \`${donde}\`, y sus pocos bytes tocan dos páginas.`
    : `Los datos se pueden escribir y empiezan en \`${donde}\`. Detrás van ${kib(ceros)} de ceros que no están en el archivo.`;
}

export function contarPaso({ paso, forma, regiones }: PasoDado): string {
  const [primera] = regiones;
  const ultima = regiones.at(-1);
  const donde = hexadecimal(primera?.desde ?? 0);
  const tamano = kib({ desde: primera?.desde ?? 0, hasta: ultima?.hasta ?? 0 });
  const propio = forma === 'estatico' ? enElEstatico(paso, tamano) : null;
  if (propio !== null) return propio;
  switch (paso) {
    case 'segmento-0':
      return `\`execve\` proyecta el primer segmento en \`${donde}\`. Lleva la cabecera ELF y los índices, y solo se puede leer.`;
    case 'segmento-1':
      return `El segundo segmento lleva el código. Se puede leer y ejecutar, y ocupa ${tamano}.`;
    case 'segmento-2':
      return `El tercero lleva las constantes, ${tamano} que solo se pueden leer.`;
    case 'segmento-3':
      return datosDelEjecutable(regiones, donde);
    case 'interprete':
      return `El ejecutable nombra un enlazador dinámico en su segmento \`INTERP\`. \`execve\` lo proyecta igual que al programa, en el hueco más alto que hay, desde \`${donde}\`.`;
    case 'prestado':
      return `${forma === 'estatico' ? 'Linux pone en el hueco más alto' : 'Debajo del enlazador dinámico pone Linux'} ${tamano} que no salen de ningún archivo. Son los datos del reloj y el vDSO.`;
    case 'pila':
      return `La pila mide ${tamano} y ya lleva los argumentos y el entorno. \`execve\` ha terminado, y la primera instrucción será ${forma === 'estatico' ? 'del propio ejecutable' : 'del enlazador dinámico'}.`;
    case 'trabajo':
      return `Pide ${tamano} sin decir dónde los quiere. Linux le da \`${donde}\`, el hueco más alto en el que caben.`;
    case 'cache':
      return `Proyecta \`/etc/ld.so.cache\`, ${tamano} con la carpeta en la que está cada biblioteca.`;
    case 'reservar':
      return `Ya sabe dónde está \`libc.so.6\`. Pide de una vez los ${tamano} que ocupará entera, y le tocan desde \`${donde}\`, un múltiplo de 2 MiB.`;
    case 'encima-1':
      return `Con otro \`mmap\`, en una dirección fija, pone encima ${tamano} de código. Lo que había de la reserva en ese tramo desaparece.`;
    case 'encima-2':
      return `Encima van también las constantes, ${tamano} que solo se pueden leer.`;
    case 'encima-3':
      return `Y los datos, ${tamano} que se pueden escribir.`;
    case 'encima-ceros':
      return `Los ${tamano} de \`.bss\` que faltan no están en el archivo, y los pide como memoria anónima. De la reserva solo queda el principio.`;
    case 'hilo':
      return `Pide ${tamano} para el hilo principal y hace que el registro \`%fs\` apunte ahí. Desde ahora funcionan las variables \`thread_local\`.`;
    case 'cerrar-biblioteca':
      return 'Las tablas de `libc.so.6` ya tienen todas sus direcciones. `mprotect` les quita el permiso de escritura, y la región de datos se parte en dos.';
    case 'cerrar-programa':
      return 'Hace lo mismo con las del ejecutable, que pasa de cuatro regiones a cinco.';
    case 'cerrar-enlazador':
      return 'Después cierra sus propias tablas, y su región de datos también se parte en dos.';
    case 'soltar-cache':
      return 'La lista de bibliotecas ya no hace falta y `munmap` la quita. El enlazador dinámico salta al ejecutable, y de ahí se llega a `main`.';
    case 'monton':
      return `\`main\` llama a \`fopen\`, que necesita memoria. \`malloc\` sube con \`brk\` el final del montón, que nace con ${tamano}.`;
  }
}
