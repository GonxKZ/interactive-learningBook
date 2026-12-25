/** Lo que se puede señalar: la tabla y sus casillas, el programa y sus líneas, y lo que hay en la memoria. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { LINEAS, TIPOS } from './estado.ts';
import type { Estado, Linea, Objeto, Tipo } from './estado.ts';
import { esConstante, nombreDe, posibles } from './memoria.ts';
import { compila, escribir, seAdmite, veredicto } from './reglas.ts';
import { codigoDe, idDeCasilla, idDeLinea, LENGUAJE, POR_QUE, RESULTADO } from './textos.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';
const NORMA_DE_C = '04-especificacion-2024-wg14-c23-n3220';

export const PRIMER_NIVEL: readonly IdPieza[] = ['tabla', 'programa', 'q', 'p', 'letra', 'otra'];

const PAREJAS = TIPOS.flatMap((de) => TIPOS.map((a) => ({ de, a })));

const tabla = ({ lenguaje }: Estado): PiezaViva => ({
  id: 'tabla',
  padre: null,
  nombre: 'Las dieciséis conversiones',
  categoria: 'norma',
  valor: `${PAREJAS.filter(({ de, a }) => compila(veredicto(de, a, lenguaje))).length} compilan en ${LENGUAJE[lenguaje]}`,
  explicacion:
    'Cada fila es lo que se tiene y cada columna, lo que se quiere. El candado de la izquierda es el de la letra, y el de la derecha, el del puntero de en medio.',
  termino: 'conversion-de-calificacion',
  cita: { recurso: NORMA, lugar: '§7.3.6, párr. 3' },
  partes: PAREJAS.map(({ de, a }) => idDeCasilla(de, a)),
  relaciones: [],
});

function casilla({ lenguaje }: Estado, de: Tipo, a: Tipo): PiezaViva {
  const cual = veredicto(de, a, lenguaje);
  return {
    id: idDeCasilla(de, a),
    padre: 'tabla',
    nombre: de === a ? `\`${escribir(de)}\` sin cambiar` : `De \`${escribir(de)}\` a \`${escribir(a)}\``,
    categoria: 'norma',
    valor: RESULTADO[cual],
    explicacion: POR_QUE[cual],
    cita:
      cual === 'no-en-c'
        ? { recurso: NORMA_DE_C, lugar: '§6.5.17.2, párr. 1' }
        : { recurso: NORMA, lugar: '§7.3.6, párr. 3' },
    partes: [],
    relaciones: [],
  };
}

const programa = (estado: Estado): PiezaViva => ({
  id: 'programa',
  padre: null,
  nombre: 'Las cuatro líneas',
  valor: estado.hechas.length === 1 ? '1 ejecutada' : `${estado.hechas.length} ejecutadas`,
  explicacion:
    'Las que compilan se pueden ejecutar en el orden que quieras, y se trata de cambiar algo constante.',
  partes: LINEAS.map(idDeLinea),
  relaciones: [],
});

function comoEsta(estado: Estado, cual: Linea): string {
  const { de, a, lenguaje, hechas } = estado;
  const forzada = cual === 'convertir' && !compila(veredicto(de, a, lenguaje));
  if (hechas.includes(cual)) return forzada ? 'ejecutada, con un molde' : 'ejecutada';
  if (forzada || !seAdmite(cual, de, a)) return 'no compila';
  if (posibles(estado).includes(cual)) return 'se puede ejecutar';
  return estado.rota === null ? 'compila' : 'compila, y ya no hace falta';
}

const QUE_HACE: Readonly<Record<Linea, string>> = {
  convertir: 'Guarda en `q` la dirección de `p`, con otro tipo.',
  'escribir-por-q': 'Sigue los dos punteros y escribe en la letra que haya al final.',
  'mover-p': 'Sigue un puntero y cambia el otro, para que lleve a otra letra.',
  'escribir-por-p': 'Escribe en la letra a la que lleve `p`, con el tipo que tenía desde el principio.',
};

const linea = (estado: Estado, cual: Linea): PiezaViva => ({
  id: idDeLinea(cual),
  padre: 'programa',
  nombre: `\`${codigoDe(cual, estado.a)}\``,
  categoria: 'norma',
  valor: comoEsta(estado, cual),
  explicacion: QUE_HACE[cual],
  partes: [],
  relaciones: [],
});

const q = (estado: Estado): PiezaViva => ({
  id: 'q',
  padre: null,
  nombre: `\`q\`, un \`${escribir(estado.a)}\``,
  valor: estado.hechas.includes('convertir') ? 'lleva a `p`' : 'todavía no existe',
  explicacion: 'El puntero nuevo. Lo que deja hacer lo dice su tipo, y no lo que haya al otro lado.',
  partes: [],
  relaciones: estado.hechas.includes('convertir')
    ? [{ tipo: 'referencia', hacia: 'p', explicacion: 'Guarda su dirección.' }]
    : [],
});

const p = (estado: Estado): PiezaViva => ({
  id: 'p',
  padre: null,
  nombre: `\`p\`, un ${esConstante(estado, 'p') ? 'puntero constante' : 'puntero'}`,
  valor: `lleva a \`${nombreDe(estado.p, estado.a)}\``,
  explicacion: `\`&p\` es un \`${escribir(estado.de)}\`. Es el puntero que está en medio.`,
  partes: [],
  relaciones: [{ tipo: 'referencia', hacia: estado.p, explicacion: 'Guarda su dirección.' }],
});

const letra = (estado: Estado, cual: Exclude<Objeto, 'p'>): PiezaViva => ({
  id: cual,
  padre: null,
  nombre: `\`${nombreDe(cual, estado.a)}\`, una letra${esConstante(estado, cual) ? ' constante' : ''}`,
  valor: `'${estado[cual]}'${estado.rota === cual ? ', y no se podía cambiar' : ''}`,
  explicacion: esConstante(estado, cual)
    ? 'Nació `const`. Cambiarla es comportamiento indefinido, se llegue por donde se llegue.'
    : 'No es constante, y quien tenga por dónde puede cambiarla.',
  ...(esConstante(estado, cual) ? { cita: { recurso: NORMA, lugar: '§9.2.9.2, párr. 4' } } : {}),
  partes: [],
  relaciones: [],
});

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  switch (id) {
    case 'tabla':
      return tabla(estado);
    case 'programa':
      return programa(estado);
    case 'q':
      return q(estado);
    case 'p':
      return p(estado);
    case 'letra':
    case 'otra':
      return letra(estado, id);
    default: {
      const pareja = PAREJAS.find(({ de, a }) => idDeCasilla(de, a) === id);
      if (pareja !== undefined) return casilla(estado, pareja.de, pareja.a);
      const cual = LINEAS.find((una) => idDeLinea(una) === id);
      return cual === undefined ? null : linea(estado, cual);
    }
  }
}
