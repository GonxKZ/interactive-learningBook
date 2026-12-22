/** Las piezas del árbol del tiempo virtual y lo que valen en cada momento. */
import type { PiezaViva, RelacionViva } from '../../laboratorios/nucleo/motor.ts';
import { enOrden } from './arbol.ts';
import type { Arbol, Nodo } from './arbol.ts';
import { enArbol, lePertenece, leToca, listas, medio, pesoTotal, puedeElegirse } from './maquina.ts';
import type { Estado, Suceso, Tarea } from './maquina.ts';
import { conSigno, deNice, enMs, enTanto, justo, peso } from './textos.ts';

const idDe = ({ nombre }: Pick<Tarea, 'nombre'>): string => `tarea-${nombre.toLowerCase()}`;

export const piezas = ({ tareas }: Estado): readonly string[] => [
  'procesador',
  'arbol',
  ...(tareas.some(({ ritmo, despierta }) => ritmo !== null || despierta !== null) ? ['durmiendo'] : []),
  'media',
];

const altura = (arbol: Arbol<Tarea>): number =>
  arbol === null ? 0 : 1 + Math.max(altura(arbol.izquierdo), altura(arbol.derecho));

function buscar(arbol: Arbol<Tarea>, nombre: string): Nodo<Tarea> | undefined {
  return enOrden(arbol).find(({ valor }) => valor.nombre === nombre);
}

function examinarProcesador(estado: Estado): PiezaViva {
  const ultimo = estado.ratos.at(-1);
  const sigue = leToca(estado);
  return {
    id: 'procesador',
    padre: null,
    nombre: 'El procesador',
    valor:
      ultimo === undefined
        ? 'Libre'
        : `Hasta los ${justo(ultimo.hasta)} ${ultimo.quien === null ? 'parado' : `ha sido de ${ultimo.quien}`}`,
    explicacion:
      sigue === undefined
        ? 'No hay nadie que quiera correr.'
        : `La siguiente es ${sigue.nombre}, durante ${enMs(lePertenece(estado, sigue))} como mucho.`,
    partes: [],
    relaciones:
      sigue === undefined
        ? []
        : [{ tipo: 'necesita', hacia: idDe(sigue), explicacion: 'Es la que toca según la regla.' }],
  };
}

function examinarArbol(estado: Estado): PiezaViva {
  const arbol = enArbol(estado);
  const nodos = enOrden(arbol);
  return {
    id: 'arbol',
    padre: null,
    nombre: 'El árbol',
    valor: nodos.length === 1 ? '1 tarea' : `${nodos.length} tareas`,
    explicacion:
      arbol === null
        ? 'Está vacío, porque duermen todas.'
        : `Ordenado por ${estado.reglas.reparto === 'cfs' ? 'tiempo virtual' : 'plazo'}, de izquierda a derecha. Para llegar a cualquiera hay que mirar ${altura(arbol)} como mucho.`,
    partes: nodos.map(({ valor }) => idDe(valor)),
    relaciones: [],
  };
}

function examinarMedia(estado: Estado): PiezaViva {
  const despiertas = listas(estado);
  return {
    id: 'media',
    padre: null,
    nombre: 'La media del tiempo virtual',
    valor: enMs(medio(despiertas)),
    explicacion:
      'Por donde irían todas si el reparto fuera perfecto en cada instante. A la que va por debajo se le debe procesador. A la que va por encima se le ha adelantado.',
    partes: [],
    relaciones: [],
  };
}

function comoVa(estado: Estado, tarea: Tarea): string {
  const despiertas = listas(estado);
  const parte = `Le toca el ${enTanto(tarea.peso / pesoTotal(despiertas))} y ha corrido ${enMs(tarea.corrido)}.`;
  if (estado.reglas.reparto === 'cfs') return parte;
  const diferencia = Math.round(medio(despiertas) - tarea.virtual);
  const puede = puedeElegirse(despiertas, tarea);
  const cuenta =
    diferencia === 0
      ? 'Va por la media, así que puede elegirse.'
      : puede
        ? `Va ${enMs(diferencia)} por detrás de la media, así que puede elegirse.`
        : `Va ${enMs(-diferencia)} por delante de la media, y tiene que esperar a que la alcancen.`;
  return `${parte} ${cuenta} Su plazo es ${enMs(tarea.plazo)}.`;
}

function examinarTarea(estado: Estado, tarea: Tarea): PiezaViva {
  const nodo = buscar(enArbol(estado), tarea.nombre);
  const hijos: readonly (readonly [Arbol<Tarea> | undefined, string])[] = [
    [nodo?.izquierdo, 'Su hijo izquierdo, con un número más bajo o igual.'],
    [nodo?.derecho, 'Su hijo derecho, con un número más alto o igual.'],
  ];
  const relaciones = hijos.flatMap(([hijo, explicacion]): readonly RelacionViva[] =>
    hijo === undefined || hijo === null ? [] : [{ tipo: 'apunta', hacia: idDe(hijo.valor), explicacion }],
  );
  const color = nodo === undefined ? '' : ` En el árbol es un nodo ${nodo.rojo ? 'rojo' : 'negro'}.`;
  return {
    id: idDe(tarea),
    padre: nodo === undefined ? 'durmiendo' : 'arbol',
    nombre: `Tarea ${tarea.nombre}`,
    valor: enMs(tarea.virtual),
    cifras: [
      { nombre: 'Nice', valor: conSigno(tarea.nice), categoria: 'ilustracion' },
      { nombre: 'Ha corrido', valor: justo(tarea.corrido), categoria: 'ilustracion' },
    ],
    explicacion:
      nodo === undefined
        ? `Duerme hasta los ${enMs(tarea.despierta ?? 0)}. Mientras tanto no está en el árbol y su reloj no avanza.`
        : `Tiene ${deNice(tarea.nice)}, que son ${peso(tarea.peso)} de peso. ${comoVa(estado, tarea)}${color}`,
    partes: [],
    relaciones,
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (!piezas(estado).includes(id)) {
    const tarea = estado.tareas.find((candidata) => idDe(candidata) === id);
    return tarea === undefined ? null : examinarTarea(estado, tarea);
  }
  if (id === 'procesador') return examinarProcesador(estado);
  if (id === 'arbol') return examinarArbol(estado);
  if (id === 'media') return examinarMedia(estado);
  const dormidas = estado.tareas.filter(({ despierta }) => despierta !== null);
  return {
    id: 'durmiendo',
    padre: null,
    nombre: 'Durmiendo',
    valor: String(dormidas.length),
    explicacion: 'Las que esperan algo. No compiten por el procesador y no están en el árbol.',
    partes: dormidas.map(idDe),
    relaciones: [],
  };
}

export function piezasDe(suceso: Suceso): readonly string[] {
  switch (suceso.tipo) {
    case 'corre':
      return ['procesador', idDe({ nombre: suceso.quien })];
    case 'despierta':
      return [idDe({ nombre: suceso.quien }), 'arbol'];
    case 'nice':
      return [idDe({ nombre: suceso.quien })];
    case 'parado':
      return ['procesador'];
    case 'no-existe':
    case 'nadie':
      return [];
  }
}
