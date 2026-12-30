/** Lo que se cuenta de cada cosa que ocurre. */
import { literal } from '#dominio/texto/marcado.ts';
import type { Accion, Estado, Quien, Suceso } from './cronograma.ts';
import { proximo, quien } from './cronograma.ts';

export const unidades = (cuantas: number): string => `${cuantas} ${cuantas === 1 ? 'unidad' : 'unidades'}`;

export const ORDINARIO = 'el programa';

const conArticulo = (de: Quien | null): string =>
  de === null ? ORDINARIO : `el manejador de «${literal(de.nombre)}»`;

const POR_QUE_ESPERA = {
  cerrado: 'Las interrupciones están cerradas, así que se queda apuntada.',
  'menos-urgente': 'No es más urgente que el manejador que corre, así que se queda apuntada.',
  'otra-antes': 'Hay otra que va delante, así que esta se queda apuntada.',
  'ya-corre':
    'Su manejador está sin terminar con la petición anterior. Esta se queda apuntada y entrará cuando acabe.',
  ocupado: 'El procesador está a medio cambiar, así que se queda apuntada.',
} as const;

const deLaFuente = ({ fuente }: Quien): string => `controlador/fuente-${fuente}`;

/** De quién habla cada suceso. Lo que además cambie en ese paso lo añade el motor. */
export function deQuienHabla(suceso: Suceso): readonly string[] {
  switch (suceso.tipo) {
    case 'pide':
    case 'se-pierde':
      return [deLaFuente(suceso.quien), 'controlador'];
    case 'espera':
      return [deLaFuente(suceso.quien)];
    case 'apila':
      return ['pila', 'procesador', 'programa'];
    case 'empieza':
    case 'encadena':
      return ['procesador', deLaFuente(suceso.quien)];
    case 'desapila':
      return ['procesador', deLaFuente(suceso.acaba)];
    case 'vuelve':
      return ['pila', 'procesador', suceso.a === null ? 'programa' : deLaFuente(suceso.a)];
    case 'cierra':
    case 'abre':
      return ['mascara', 'programa'];
    case 'no-existe':
    case 'nada-que-hacer':
      return [];
  }
}

export function contar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'pide':
      return `«${literal(suceso.quien.nombre)}» pide paso.`;
    case 'se-pierde':
      return `«${literal(suceso.quien.nombre)}» vuelve a pedir paso y la vez anterior sigue sin atender. Solo hay un bit para apuntarlo, así que las dos quedan en una.`;
    case 'espera':
      return POR_QUE_ESPERA[suceso.porque];
    case 'apila':
      return `El procesador deja a medias ${conArticulo(suceso.deja)} y apila sus ocho palabras.`;
    case 'empieza': {
      const { espera, adelantaA, durante } = suceso;
      const tarda = `Empieza el manejador de «${literal(suceso.quien.nombre)}», ${unidades(espera)} después de que lo pidiera.`;
      if (adelantaA === null) return tarda;
      return durante === 'apila'
        ? `${tarda} Aprovecha el apilado que se había empezado para «${literal(adelantaA.nombre)}», que sigue esperando.`
        : `${tarda} Se cuela por delante de «${literal(adelantaA.nombre)}», que iba a entrar y sigue esperando.`;
    }
    case 'encadena':
      return `Acaba el manejador de «${literal(suceso.acaba.nombre)}» y «${literal(suceso.quien.nombre)}» está esperando. Las ocho palabras se quedan en la pila, y el procesador pasa de uno a otro.`;
    case 'desapila':
      return `Acaba el manejador de «${literal(suceso.acaba.nombre)}». El procesador saca las ocho palabras de la pila.`;
    case 'vuelve':
      return `Sigue ${conArticulo(suceso.a)} por donde iba.`;
    case 'cierra':
      return 'El programa cierra las interrupciones.';
    case 'abre':
      return 'El programa vuelve a abrir las interrupciones.';
    case 'no-existe':
      return 'Esa fuente no está conectada.';
    case 'nada-que-hacer':
      return 'Nadie va a pedir nada más y el programa sigue solo.';
  }
}

export function describir(accion: Accion, estado: Estado): string {
  if (accion.tipo === 'pedir') {
    return estado.fuentes[accion.fuente] === undefined
      ? 'Pide paso una fuente que no está conectada'
      : `«${literal(quien(estado, accion.fuente).nombre)}» pide paso ahora`;
  }
  const hasta = proximo(estado);
  return hasta === null ? 'El programa sigue solo' : `Pasa el tiempo hasta el instante ${hasta}`;
}
