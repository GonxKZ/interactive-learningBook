/** Lo que `<Ejercicio>` sabe de sí mismo después de dibujar su contenido, y lo que se le comprueba. */
import { esNombreEstable } from '#dominio/compartido/identificadores.ts';
import { esperado } from './alcance.ts';
import type { Alcance } from './alcance.ts';
import type { Separado } from './piezas.ts';

interface TipoDeEjercicio {
  /** Con qué se hace. Va junto al título. */
  readonly rotulo: string;
  /** Qué se puede apuntar antes de mirar la solución. */
  readonly invita: string;
}

export const TIPOS_DE_EJERCICIO: Readonly<
  Record<'lapiz' | 'instrumento' | 'codigo' | 'diseno', TipoDeEjercicio>
> = {
  lapiz: { rotulo: 'Con lápiz y papel', invita: 'A qué has llegado' },
  instrumento: { rotulo: 'Con el instrumento', invita: 'Qué has tocado y qué ha pasado' },
  codigo: { rotulo: 'Escribiendo código', invita: 'Tu código, o la parte que te ha costado' },
  diseno: { rotulo: 'Pensando un diseño', invita: 'Tu diseño y por qué' },
};
export type ClaseDeEjercicio = keyof typeof TIPOS_DE_EJERCICIO;

export function esClaseDeEjercicio(tipo: string): tipo is ClaseDeEjercicio {
  return Object.hasOwn(TIPOS_DE_EJERCICIO, tipo);
}

/** «Una pista», o «Pista 2 de 3»: el lector sabe cuánta ayuda le queda sin leerla. */
export function ordenDePista(lugar: number, cuantas: number): string {
  return cuantas === 1 ? 'Una pista' : `Pista ${lugar + 1} de ${cuantas}`;
}

export interface EjercicioEscrito extends Separado {
  readonly id: string;
  readonly titulo: string;
  readonly tipo: string;
}

/** Hay algo que leer o que mirar: un enunciado puede ser solo una figura. */
const diceAlgo = (html: string): boolean =>
  /<(figure|img|svg|table|pre|astro-island|[a-z]+-[a-z-]+)[\s>]/u.test(html) ||
  html.replace(/<[^>]*>/gu, '').trim() !== '';

/** `<Ejercicio>`: un id único en la página, un enunciado, las pistas que haga falta y una solución. */
export function comprobarEjercicio(alcance: Alcance, ejercicio: EjercicioEscrito): void {
  const { id, tipo, antes, piezas, sobra, pegada } = ejercicio;
  const anotar = (problema: string, que: string) => {
    alcance.anotar({ componente: 'Ejercicio', atributo: 'id', valor: id, problema, esperado: que });
  };
  if (!alcance.estrenar(`ejercicio:${id}`)) {
    anotar(
      'ya hay otro ejercicio con ese id en la página',
      'Se esperaba un id distinto para cada uno: con él se recuerda lo que hizo el lector.',
    );
    return;
  }
  if (!esNombreEstable(id)) {
    anotar(
      'ese id no sirve para enlazarlo',
      'Se esperaban minúsculas sin tildes y palabras unidas por guiones, como «cuenta-los-objetos».',
    );
  }
  if (!esClaseDeEjercicio(tipo)) {
    alcance.anotar({
      componente: 'Ejercicio',
      atributo: 'tipo',
      valor: tipo,
      problema: `no hay ningún tipo de ejercicio «${tipo}»`,
      esperado: esperado(
        'uno de estos: lapiz, instrumento, codigo o diseno',
        tipo,
        Object.keys(TIPOS_DE_EJERCICIO),
      ),
    });
  }
  if (!diceAlgo(antes)) {
    anotar('no tiene enunciado', 'Se esperaba el enunciado antes de la primera <Pista>.');
  }
  if (pegada) {
    anotar(
      'una <Pista> o la <Solucion> se ha quedado dentro del párrafo, la lista o la cita de encima',
      'Se esperaba una línea en blanco antes y otra después de cada una.',
    );
  }
  if (sobra !== '') {
    anotar(
      `hay texto detrás de la primera <Pista>: «${sobra}»`,
      'Se esperaba todo el enunciado antes de las pistas, y lo demás dentro de ellas o de la solución.',
    );
  }
  if (piezas.some(({ contenido }) => !diceAlgo(contenido))) {
    anotar(
      'hay una <Pista> o una <Solucion> sin nada dentro',
      'Se esperaba su texto entre las dos etiquetas.',
    );
  }
  if (piezas.some(({ clase }) => clase === 'opcion' || clase === 'respuesta')) {
    anotar('lleva una <Opcion> o una <Respuesta> sueltas', 'Se esperaban dentro de un <Predice>.');
  }
  const soluciones = piezas.filter(({ clase }) => clase === 'solucion').length;
  if (soluciones === 0) {
    anotar('no tiene <Solucion>', 'Se esperaba una <Solucion> al final, con el razonamiento.');
  } else if (soluciones > 1) {
    anotar(`tiene ${soluciones} <Solucion>`, 'Se esperaba una sola, al final.');
  } else if (
    piezas.findLastIndex(({ clase }) => clase === 'pista') >
    piezas.findIndex(({ clase }) => clase === 'solucion')
  ) {
    anotar(
      'hay una <Pista> detrás de la <Solucion>',
      'Se esperaban las pistas antes, de la más vaga a la más concreta.',
    );
  }
}
