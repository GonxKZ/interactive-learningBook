/** Las piezas del recorrido: las páginas con sus enlaces, la pila y el reloj. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Estado } from './motor.ts';
import { CLASES } from './palabras.ts';
import { porMirar } from './recorrido.ts';
import type { Clase } from './recorrido.ts';
import { esPagina, NOMBRES, PAGINAS } from './wiki.ts';
import type { Pagina } from './wiki.ts';

export const dePagina = (pagina: Pagina): string => `pagina-${pagina}`;
export const deEnlace = (de: Pagina, a: Pagina): string => `enlace-${de}-${a}`;

export const piezas = (): readonly string[] => [...PAGINAS.map(dePagina), 'pila', 'reloj'];

function cuandoSeAbre({ entrada, salida }: Estado, pagina: Pagina): string {
  const [entra, sale] = [entrada[pagina], salida[pagina]];
  if (entra === null) return 'sin abrir';
  return sale === null ? `abierta desde la hora ${entra}` : `abierta de la hora ${entra} a la ${sale}`;
}

function comoEsta(estado: Estado, pagina: Pagina): string {
  const { entrada, salida, pila, enlaces } = estado;
  if (entrada[pagina] === null) return 'Todavía no se ha llegado a ella.';
  if (salida[pagina] !== null) {
    return enlaces[pagina].length === 0
      ? 'No tiene ningún enlace, así que se cierra nada más abrirla.'
      : 'Ya se han mirado todos sus enlaces.';
  }
  const quedan = porMirar(estado, pagina).length;
  if (pila.at(-1) !== pagina) return 'Sigue abierta debajo de otras. Se volverá a ella cuando se cierren.';
  if (quedan === 0) return 'Es la que se está leyendo, y no le quedan enlaces por mirar.';
  return `Es la que se está leyendo. Le ${quedan === 1 ? 'queda un enlace' : `quedan ${quedan === 2 ? 'dos' : 'tres'} enlaces`} por mirar.`;
}

const examinarPagina = (estado: Estado, pagina: Pagina): PiezaViva => ({
  id: dePagina(pagina),
  padre: null,
  nombre: `Página «${NOMBRES[pagina]}»`,
  valor: cuandoSeAbre(estado, pagina),
  explicacion: comoEsta(estado, pagina),
  partes: estado.enlaces[pagina].map((a) => deEnlace(pagina, a)),
  relaciones: estado.enlaces[pagina].map((a) => ({
    tipo: 'apunta',
    hacia: dePagina(a),
    explicacion: `Tiene un enlace a ${NOMBRES[a]}.`,
  })),
});

const QUE_QUIERE_DECIR: Readonly<Record<Clase, string>> = {
  arbol: 'Por él se llegó a la página por primera vez. Los del árbol, juntos, no forman ningún ciclo.',
  atras: 'Lleva a una página que seguía abierta. Yendo por el árbol y volviendo por él se da una vuelta.',
  delante: 'Lleva a una página a la que ya se había llegado desde aquí, por un camino más largo.',
  lado: 'Lleva a una página que ya se había cerrado antes de abrir esta.',
};

function examinarEnlace({ enlaces, mirados }: Estado, de: Pagina, a: Pagina): PiezaViva | null {
  if (!enlaces[de].includes(a)) return null;
  const clase = mirados.find((mirado) => mirado.de === de && mirado.a === a)?.clase;
  return {
    id: deEnlace(de, a),
    padre: dePagina(de),
    nombre: `Enlace de ${NOMBRES[de]} a ${NOMBRES[a]}`,
    valor: clase === undefined ? 'sin mirar' : CLASES[clase],
    explicacion:
      clase === undefined
        ? 'De qué clase es se sabe al mirarlo, por cómo esté entonces la página a la que lleva.'
        : QUE_QUIERE_DECIR[clase],
    partes: [],
    relaciones: [],
  };
}

const suelta = (id: string, nombre: string, valor: string, explicacion: string): PiezaViva => ({
  ...{ id, nombre, valor, explicacion },
  ...{ padre: null, partes: [], relaciones: [] },
});

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'pila') {
    return suelta(
      id,
      'La pila',
      estado.pila.length === 0 ? 'vacía' : estado.pila.map((pagina) => NOMBRES[pagina]).join(', '),
      'Las páginas abiertas, en el orden en que se abrieron. Volver es quitar la última.',
    );
  }
  if (id === 'reloj') {
    return suelta(
      id,
      'El reloj',
      estado.hora === 0 ? 'sin empezar' : `hora ${estado.hora}`,
      'Avanza una hora cada vez que se abre una página y otra cada vez que se cierra. Con ocho páginas acaba en la 16.',
    );
  }
  const [clase, pagina, a, ...resto] = id.split('-');
  if (!esPagina(pagina) || resto.length > 0) return null;
  if (clase === 'pagina' && a === undefined) return examinarPagina(estado, pagina);
  return clase === 'enlace' && esPagina(a) ? examinarEnlace(estado, pagina, a) : null;
}
