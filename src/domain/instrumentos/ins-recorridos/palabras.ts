/** Cómo se cuenta cada paso del recorrido, antes de darlo y después. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Estado, Hecho, Suceso } from './motor.ts';
import type { Clase } from './recorrido.ts';
import { NOMBRES } from './wiki.ts';

/** Como las escribe el programa del capítulo. */
export const CLASES: Readonly<Record<Clase, string>> = {
  arbol: 'del árbol',
  atras: 'hacia atrás',
  delante: 'hacia delante',
  lado: 'de lado',
};

export function describir(accion: Accion, { pila }: Estado): string {
  const abierta = pila.at(-1);
  switch (accion.tipo) {
    case 'abre':
      return `Empezar por ${NOMBRES[accion.pagina]}`;
    case 'sigue':
      return abierta === undefined
        ? `Mirar un enlace a ${NOMBRES[accion.a]}`
        : `En ${NOMBRES[abierta]}, mirar el enlace a ${NOMBRES[accion.a]}`;
    case 'vuelve': {
      const anterior = pila.at(-2);
      if (abierta === undefined) return 'Cerrar la página abierta';
      return anterior === undefined
        ? `Cerrar ${NOMBRES[abierta]}`
        : `Cerrar ${NOMBRES[abierta]} y volver a ${NOMBRES[anterior]}`;
    }
  }
}

function alMirar({ de, a, clase, hora }: Hecho & { tipo: 'mira' }): string {
  const [sale, llega] = [NOMBRES[de], NOMBRES[a]];
  switch (clase) {
    case 'arbol':
      return `El enlace de ${sale} a ${llega} es ${CLASES.arbol}, porque lleva a una página que no se había abierto. Se abre en la hora ${hora}.`;
    case 'atras':
      return `El enlace de ${sale} a ${llega} va ${CLASES.atras}. La página ${llega} sigue abierta, así que hay un ciclo.`;
    case 'delante':
      return `El enlace de ${sale} a ${llega} va ${CLASES.delante}. La página ${llega} se ha abierto y cerrado mientras ${sale} estaba abierta.`;
    case 'lado':
      return `El enlace de ${sale} a ${llega} va ${CLASES.lado}. La página ${llega} ya estaba cerrada cuando se abrió ${sale}.`;
  }
}

function contar(hecho: Hecho): string {
  switch (hecho.tipo) {
    case 'abre':
      return hecho.otraVez
        ? `Quedan páginas a las que no se ha llegado. Se empieza otra vez por ${NOMBRES[hecho.pagina]}, en la hora ${hecho.hora}.`
        : `Se empieza por ${NOMBRES[hecho.pagina]}, que se abre en la hora ${hecho.hora}.`;
    case 'mira':
      return alMirar(hecho);
    case 'cierra':
      return `En ${NOMBRES[hecho.pagina]} no quedan enlaces por mirar. Se cierra en la hora ${hecho.hora}${
        hecho.vuelve === null ? '' : ` y se vuelve a ${NOMBRES[hecho.vuelve]}`
      }.`;
    case 'hay-abiertas':
      return 'Hay páginas abiertas. No se empieza por otra hasta que se cierran todas.';
    case 'no-hay-abiertas':
      return 'No hay ninguna página abierta.';
    case 'acabado':
      return 'Ya se ha pasado por todas las páginas.';
    case 'no-toca':
      return `Ahora toca empezar por ${NOMBRES[hecho.toca]}.`;
    case 'no-hay-enlace':
      return `De ${NOMBRES[hecho.de]} no sale ningún enlace a ${NOMBRES[hecho.a]}.`;
    case 'ya-mirado':
      return `El enlace de ${NOMBRES[hecho.de]} a ${NOMBRES[hecho.a]} ya se ha mirado.`;
    case 'quedan':
      return `En ${NOMBRES[hecho.pagina]} quedan enlaces por mirar. Hasta entonces no se cierra.`;
  }
}

export const narrar = (suceso: Suceso): Narracion => ({ texto: contar(suceso), piezas: suceso.piezas });
