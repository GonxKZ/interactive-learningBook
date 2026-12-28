/** Lo que se puede señalar: el programa y sus tres líneas, el faro y lo que se declara. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Estado } from './estado.ts';
import { idDeLinea, lineaDe } from './textos.ts';
import type { Linea } from './textos.ts';
import { apagado, CODIGO, comoEstaF, duraLoQueF, encendido, momentosDe } from './vidas.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';

export const PRIMER_NIVEL: readonly IdPieza[] = ['programa', 'faro', 'f'];

export const lineasDe = (
  estado: Pick<Estado, 'forma'>,
): readonly { readonly id: Linea; readonly codigo: string }[] => [
  { id: 'declarar', codigo: CODIGO[estado.forma] },
  ...(estado.forma === 'suelto' ? [] : [{ id: 'mirar', codigo: 'mirar(f);' } as const]),
  { id: 'cerrar', codigo: estado.forma === 'new' ? 'delete f; }' : '}' },
];

const programa = (estado: Estado): PiezaViva => ({
  id: 'programa',
  padre: null,
  nombre: 'El programa',
  valor: `${estado.pasados} de ${momentosDe(estado).length} momentos`,
  explicacion:
    'En la primera línea pasan tres cosas. Se enciende el faro, se declara `f` y la línea se acaba.',
  partes: lineasDe(estado).map(({ id }) => idDeLinea(id)),
  relaciones: [],
});

function linea(estado: Estado, id: Linea, codigo: string): PiezaViva {
  const suyos = momentosDe(estado).flatMap((momento, i) => (lineaDe(momento) === id ? [i] : []));
  const [primero = 0, ultimo = primero] = [suyos[0], suyos.at(-1)];
  return {
    id: idDeLinea(id),
    padre: 'programa',
    nombre: `\`${codigo}\``,
    valor: estado.pasados <= primero ? 'todavía no' : estado.pasados <= ultimo ? 'a medias' : 'ejecutada',
    explicacion: {
      declarar: 'Un temporal muere al acabar la expresión en la que nace, si nadie lo alarga.',
      mirar: 'Mira por `f`, sin preguntar si al otro lado sigue habiendo algo.',
      cerrar: 'Aquí acaba lo que se ha declarado dentro.',
    }[id],
    ...(id === 'declarar' ? { cita: { recurso: NORMA, lugar: '§6.7.7, párr. 4' } } : {}),
    partes: [],
    relaciones: [],
  };
}

const faro = (estado: Estado): PiezaViva => ({
  id: 'faro',
  padre: null,
  nombre: estado.forma === 'valor' ? 'El faro, que es `f`' : 'El faro sin nombre',
  categoria: 'norma',
  valor: encendido(estado) ? 'encendido' : apagado(estado) ? 'apagado' : 'sin encender',
  explicacion: duraLoQueF(estado)
    ? 'Dura hasta la llave de cierre, igual que `f`.'
    : 'Dura hasta que acaba la línea en la que ha nacido.',
  termino: 'objeto-temporal',
  cita: { recurso: NORMA, lugar: '§6.7.7, párrs. 4 a 6' },
  partes: [],
  relaciones: [],
});

function atadura(estado: Estado): PiezaViva {
  const como = comoEstaF(estado);
  const llega = como === 'ligada' || como === 'colgando';
  return {
    id: 'f',
    padre: null,
    nombre: 'Lo que se declara, `f`',
    categoria: 'norma',
    valor: {
      'no-hay': 'nada',
      'por-hacer': 'todavía no existe',
      ligada: 'ligada al faro',
      colgando: 'ligada a un faro que ya no está',
      acabada: 'ya no existe',
    }[como],
    explicacion:
      como === 'colgando'
        ? 'Es una referencia colgante. Usarla es comportamiento indefinido, aunque a veces parezca que funciona.'
        : 'Dura desde que se declara hasta la llave de cierre.',
    ...(como === 'colgando' ? { termino: 'referencia-colgante' } : { termino: 'prolongacion-de-vida' }),
    partes: [],
    relaciones: llega
      ? [{ tipo: 'apunta', hacia: 'faro', explicacion: 'Lleva a donde está el faro, o a donde estaba.' }]
      : [],
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  switch (id) {
    case 'programa':
      return programa(estado);
    case 'faro':
      return faro(estado);
    case 'f':
      return atadura(estado);
    default: {
      const suya = lineasDe(estado).find((una) => idDeLinea(una.id) === id);
      return suya === undefined ? null : linea(estado, suya.id, suya.codigo);
    }
  }
}
