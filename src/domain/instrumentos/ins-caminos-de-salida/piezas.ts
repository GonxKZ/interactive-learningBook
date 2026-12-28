/** Lo que se puede señalar: la función, cada una de sus líneas y las tres cosas que hay que devolver. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { RECURSOS } from './estado.ts';
import type { Estado, Recurso } from './estado.ts';
import { limpiezasDe, lineasDe, llamadaDe, porDevolver } from './programa.ts';
import type { Limpieza, Linea } from './programa.ts';
import { idDeRenglon } from './textos.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';

export const PRIMER_NIVEL: readonly IdPieza[] = ['funcion', ...RECURSOS.toReversed()];

function funcion(estado: Estado): PiezaViva {
  const { salePor, fuera, hechas, tiene } = estado;
  return {
    id: 'funcion',
    padre: null,
    nombre: 'La función `guardar`',
    valor: fuera
      ? tiene.length === 0
        ? 'acabada, sin dejarse nada'
        : `acabada, y se deja ${tiene.length} sin devolver`
      : salePor === null
        ? `${hechas.length} llamadas hechas`
        : 'saliendo',
    explicacion: 'Consigue tres cosas y las tiene que devolver, salga por donde salga.',
    partes: [...lineasDe(estado), ...limpiezasDe(estado)].map(({ id }) => idDeRenglon(id)),
    relaciones: [],
  };
}

function comoVa(estado: Estado, cual: Linea['id']): string {
  if (estado.hechas.includes(cual)) return 'ha ido bien';
  if (estado.salePor === cual) return cual === 'avisar' ? 'ha lanzado una excepción' : 'ha fallado';
  if (llamadaDe(estado) === cual) return 'es la siguiente';
  return estado.salePor === null ? 'todavía no' : 'no se llega';
}

const llamada = (estado: Estado, { id: cual, codigo, siFalla }: Linea): PiezaViva => ({
  id: idDeRenglon(cual),
  padre: 'funcion',
  nombre: `\`${codigo}\``,
  valor: comoVa(estado, cual),
  explicacion:
    cual === 'avisar'
      ? 'Es una llamada como otra cualquiera. En la línea no pone que pueda lanzar una excepción.'
      : siFalla === undefined
        ? 'Si falla, lanza una excepción, y los objetos que ya existan se destruyen.'
        : siFalla === 'return'
          ? 'Si falla, se sale con un `return` y no se devuelve nada de lo que se tenga.'
          : `Si falla, se salta con \`${siFalla}\`.`,
  partes: [],
  relaciones: [],
});

function limpieza(estado: Estado, { codigo, cual }: Limpieza): PiezaViva {
  const hecha = estado.devueltos.includes(cual);
  const pendiente = porDevolver(estado).includes(cual);
  return {
    id: idDeRenglon(`devolver-${cual}`),
    padre: 'funcion',
    nombre: `\`${codigo}\``,
    valor: hecha ? 'hecha' : pendiente ? 'pendiente' : estado.salePor === null ? 'todavía no' : 'no se llega',
    explicacion:
      estado.version === 'objetos'
        ? 'Esta línea no está en el programa. La pone el compilador en cada salida.'
        : 'La ha escrito quien ha hecho la función, y se ejecuta si se pasa por ella.',
    ...(estado.version === 'objetos' ? { cita: { recurso: NORMA, lugar: '§8.7.1, párr. 2' } } : {}),
    partes: [],
    relaciones: [{ tipo: 'controla', hacia: cual, explicacion: 'Es quien lo devuelve.' }],
  };
}

const NOMBRES: Readonly<Record<Recurso, string>> = {
  cerrojo: 'El cerrojo',
  bufer: 'El búfer',
  archivo: 'El archivo',
};
const SI_SE_OLVIDA: Readonly<Record<Recurso, string>> = {
  cerrojo: 'Si no se abre, los demás hilos esperan para siempre.',
  bufer: 'Si no se libera, esa memoria no se puede volver a usar.',
  archivo: 'Si no se cierra, cuenta contra el tope de archivos abiertos del programa.',
};

const recurso = (estado: Estado, cual: Recurso): PiezaViva => ({
  id: cual,
  padre: null,
  nombre: NOMBRES[cual],
  valor: estado.devueltos.includes(cual)
    ? 'devuelto'
    : estado.tiene.includes(cual)
      ? estado.fuera
        ? 'se queda sin devolver'
        : 'conseguido'
      : 'sin pedir',
  explicacion: SI_SE_OLVIDA[cual],
  termino: 'recurso',
  partes: [],
  relaciones: [],
});

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'funcion') return funcion(estado);
  const cual = RECURSOS.find((uno) => uno === id);
  if (cual !== undefined) return recurso(estado, cual);
  const deArriba = lineasDe(estado).find((uno) => idDeRenglon(uno.id) === id);
  if (deArriba !== undefined) return llamada(estado, deArriba);
  const deAbajo = limpiezasDe(estado).find((uno) => idDeRenglon(uno.id) === id);
  return deAbajo === undefined ? null : limpieza(estado, deAbajo);
}
