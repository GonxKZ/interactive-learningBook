/** Lo que se puede señalar: cada puntero, los bloques con sus dos contadores, los objetos y la memoria. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { bytesDelBloque, bytesDelObjeto, cuentasDe, nodoDe, pedido, pedidoDe, perdida } from './cuentas.ts';
import type { Estado, Nodo, Puntero } from './estado.ts';
import { elNodo, enPlural, idDeBloque, idDeObjeto, idDePuntero } from './textos.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';

export const primerNivel = ({ nodos, punteros }: Estado): readonly IdPieza[] => [
  ...punteros.filter(({ en }) => en === null).map(({ id }) => idDePuntero(id)),
  ...nodos.flatMap(({ id }) => [idDeBloque(id), idDeObjeto(id)]),
  'memoria',
];

function puntero(estado: Estado, { id, nombre, clase, en, lleva }: Puntero): PiezaViva {
  const esDueno = clase === 'dueno';
  const relaciones: readonly RelacionViva[] =
    lleva === null
      ? []
      : [
          esDueno
            ? { tipo: 'posee', hacia: idDeBloque(lleva), explicacion: 'Cuenta como dueño en su bloque.' }
            : {
                tipo: 'apunta',
                hacia: idDeBloque(lleva),
                explicacion: 'Sabe dónde está el bloque, y no cuenta como dueño.',
              },
        ];
  const dueno = en === null ? undefined : nodoDe(estado, en);
  return {
    id: idDePuntero(id),
    padre: en === null ? null : idDeObjeto(en),
    nombre: `\`${nombre}\`, un \`${esDueno ? 'shared_ptr' : 'weak_ptr'}\``,
    valor:
      lleva === null
        ? dueno?.vive === false
          ? 'muerto con su nodo'
          : 'vacío'
        : `${esDueno ? 'dueño de' : 'mira'} ${elNodo(lleva)}`,
    explicacion: esDueno
      ? 'Mientras lleve algo, eso no se destruye.'
      : 'Puede preguntar si el objeto sigue, y no lo mantiene vivo.',
    termino: esDueno ? 'propiedad-compartida' : 'puntero-debil',
    partes: [],
    relaciones,
  };
}

function bloque(estado: Estado, nodo: Nodo): PiezaViva {
  const { duenos, observadores, memoria } = cuentasDe(estado, nodo.id);
  return {
    id: idDeBloque(nodo.id),
    padre: null,
    nombre: nodo.id === 'textura' ? 'El bloque de control' : `El bloque de ${elNodo(nodo.id)}`,
    categoria: 'implementacion',
    valor: nodo.bloque ? `${duenos} y ${memoria}` : 'devuelto',
    explicacion:
      'El primer contador dice cuántos dueños hay, y al llegar a cero muere el objeto. El segundo cuenta a los que miran y uno más por todos los dueños juntos, que se resta cuando el objeto ha acabado de morir. Al llegar a cero se devuelve el bloque.',
    cifras: [
      { nombre: 'Dueños', valor: String(duenos), categoria: 'norma' },
      { nombre: 'Miran', valor: String(observadores), categoria: 'norma' },
      {
        nombre: 'Ocupa',
        valor: enPlural(bytesDelBloque(estado), 'byte', 'bytes'),
        categoria: 'implementacion',
      },
    ],
    termino: 'bloque-de-control',
    partes: [],
    relaciones: [],
  };
}

function objeto(estado: Estado, nodo: Nodo): PiezaViva {
  const { id, vive } = nodo;
  const miembro = estado.punteros.find(({ en }) => en === id);
  return {
    id: idDeObjeto(id),
    padre: null,
    nombre: id === 'textura' ? 'La textura' : `El nodo ${elNodo(id)}`,
    valor: vive ? 'viva' : nodo.objeto ? 'muerta, y su memoria sigue pedida' : 'muerta y devuelta',
    explicacion: vive
      ? 'Vive mientras tenga algún dueño.'
      : 'Su destructor ya se ha ejecutado, y no se puede usar aunque la memoria siga ahí.',
    cifras: [
      { nombre: 'Ocupa', valor: enPlural(bytesDelObjeto(id), 'byte', 'bytes'), categoria: 'implementacion' },
    ],
    partes: miembro === undefined ? [] : [idDePuntero(miembro.id)],
    relaciones: [],
  };
}

function memoria(estado: Estado): PiezaViva {
  const sinDueno = perdida(estado);
  return {
    id: 'memoria',
    padre: null,
    nombre: 'La memoria pedida',
    categoria: 'implementacion',
    valor: enPlural(pedido(estado), 'byte', 'bytes'),
    explicacion:
      sinDueno > 0
        ? 'Ya no hay ninguna variable por la que llegar hasta aquí, y nadie la va a devolver.'
        : estado.pedida === 'junta'
          ? 'Con `make_shared`, el bloque y el objeto van en la misma petición y se devuelven a la vez.'
          : 'Con `new`, el objeto se pide por su lado y el bloque por el suyo.',
    cifras: [
      ...estado.nodos.map(
        (nodo) =>
          ({
            nombre: nodo.id === 'textura' ? 'Pedido' : `De ${elNodo(nodo.id)}`,
            valor: enPlural(pedidoDe(estado, nodo), 'byte', 'bytes'),
            categoria: 'implementacion',
          }) as const,
      ),
      {
        nombre: 'Devuelto',
        valor: estado.devueltos.length === 0 ? 'nada' : estado.devueltos.join(' y '),
        categoria: 'observacion',
      },
    ],
    cita: { recurso: NORMA, lugar: '§20.3.2.2.7' },
    partes: [],
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'memoria') return memoria(estado);
  const suyo = estado.punteros.find((uno) => idDePuntero(uno.id) === id);
  if (suyo !== undefined) return puntero(estado, suyo);
  const nodo = estado.nodos.find((uno) => idDeBloque(uno.id) === id || idDeObjeto(uno.id) === id);
  if (nodo === undefined) return null;
  return id === idDeBloque(nodo.id) ? bloque(estado, nodo) : objeto(estado, nodo);
}
