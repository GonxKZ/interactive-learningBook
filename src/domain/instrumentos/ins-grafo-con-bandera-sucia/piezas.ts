/** Lo que se puede señalar: las tres cuentas, el suelo y todo lo que lleva. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { cuantos, deEl, mayuscula, productos } from './palabras.ts';
import { rama } from './simulacion.ts';
import type { Cuentas, Estado, Nodo } from './simulacion.ts';

/** Los contenedores del suelo se señalan todos juntos. */
export const SUELTAS = 'sueltos';
export const idDePieza = (id: string): string => (id.startsWith('suelto-') ? SUELTAS : id);

export const MANERAS = [
  {
    id: 'cuentas/al-pintar',
    clave: 'alPintar',
    nombre: 'Todo al pintar',
    explicacion:
      'No guarda dónde está nada. En cada fotograma baja desde el suelo y calcula todo lo que se ve.',
  },
  {
    id: 'cuentas/al-mover',
    clave: 'alMover',
    nombre: 'Rehacer al mover',
    explicacion: 'Guarda dónde está cada pieza. Al mover una, la calcula en el acto con todas las que lleva.',
  },
  {
    id: 'cuentas/bandera',
    clave: 'conBandera',
    nombre: 'Con la bandera',
    explicacion:
      'También lo guarda. Al mover una pieza pone una bandera en ella y en las que lleva, y no calcula nada hasta que alguien pregunta.',
  },
] as const satisfies readonly {
  readonly id: string;
  readonly clave: keyof Cuentas;
  readonly nombre: string;
  readonly explicacion: string;
}[];

const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });
const veces = (cuenta: number): string => cuantos(cuenta, 'vez', 'veces');

export const piezas = (): readonly string[] => ['cuentas', 'suelo'];

/** Las que lleva directamente. Los contenedores sueltos cuentan como una sola parte. */
const partesDe = (nodos: readonly Nodo[], cual: number): readonly string[] => [
  ...new Set(nodos.filter(({ de }) => de === cual).map(({ id }) => idDePieza(id))),
];

function lasCuentas({ cuentas, fotograma, pintado }: Estado): PiezaViva {
  return {
    id: 'cuentas',
    padre: null,
    nombre: `El fotograma ${fotograma}`,
    valor: pintado ? 'pintado' : 'sin pintar todavía',
    explicacion:
      'Los productos de matrices que lleva hechos cada manera de saber dónde está todo. Las tres pintan lo mismo.',
    cifras: MANERAS.map(({ nombre, clave }) => cifra(nombre, productos(cuentas[clave]))),
    partes: MANERAS.map(({ id }) => id),
    relaciones: [],
  };
}

function unaManera({ cuentas, total }: Estado, id: string): PiezaViva | null {
  const manera = MANERAS.find((una) => una.id === id);
  if (manera === undefined) return null;
  const { nombre, clave, explicacion } = manera;
  return {
    id,
    padre: 'cuentas',
    nombre,
    valor: productos(cuentas[clave]),
    explicacion,
    ...(clave === 'conBandera' && { termino: 'bandera-sucia' }),
    cifras: [cifra('Desde el principio', productos(total[clave]))],
    partes: [],
    relaciones: [],
  };
}

function losSueltos({ nodos }: Estado): PiezaViva | null {
  const suyos = nodos.filter(({ clase }) => clase === 'suelto');
  if (suyos.length === 0) return null;
  const sucios = suyos.filter(({ sucia }) => sucia).length;
  const seVen = suyos.filter(({ visible }) => visible).length;
  return {
    id: SUELTAS,
    padre: 'suelo',
    nombre: 'Los contenedores sueltos',
    valor: sucios === 0 ? 'ninguno con la bandera' : `${sucios} con la bandera puesta`,
    explicacion: `Están en el suelo y no llevan nada. Mover uno no cambia a los demás, y mover el suelo los cambia a los ${suyos.length}.`,
    cifras: [cifra('Se pintan', String(seVen))],
    partes: [],
    relaciones: [
      {
        tipo: 'necesita',
        hacia: 'suelo',
        explicacion: 'Para saber dónde está cada uno se multiplica su matriz por la del suelo.',
      },
    ],
  };
}

function comoEsta({ sucia, visible }: Nodo): string {
  const bandera = sucia ? 'con la bandera puesta' : 'sin bandera';
  return visible ? bandera : `${bandera}, y no se pinta`;
}

function queDice({ sucia, visible }: Nodo): string {
  if (!sucia) return 'Lo que tiene guardado vale, y preguntar dónde está no cuesta nada.';
  return visible
    ? 'Lo que tiene guardado ya no vale. Se calculará al pintar, o antes si alguien pregunta.'
    : 'Lo que tiene guardado ya no vale, y como no se ve, nadie lo ha calculado.';
}

function unaPieza(estado: Estado, cual: number, nodo: Nodo): PiezaViva {
  const { nodos } = estado;
  const quien = nodo.de === null ? undefined : nodos[nodo.de];
  const lleva = rama(nodos, cual).size - 1;
  const alMoverse =
    lleva === 0
      ? 'No lleva nada, y moverla solo cambia su sitio.'
      : `Al moverse cambia también el sitio de ${lleva === 1 ? 'la pieza que lleva' : `las ${lleva} que lleva`}.`;
  return {
    id: nodo.id,
    padre: quien === undefined ? null : quien.id,
    nombre: mayuscula(nodo.nombre),
    valor: comoEsta(nodo),
    explicacion: `${queDice(nodo)} ${alMoverse}`,
    cifras: [
      cifra('Calculada con la bandera', veces(nodo.conBandera)),
      cifra('Calculada al mover', veces(nodo.alMover)),
    ],
    partes: partesDe(nodos, cual),
    relaciones:
      quien === undefined
        ? []
        : [
            {
              tipo: 'necesita',
              hacia: quien.id,
              explicacion: `Para saber dónde está se multiplica su matriz por la ${deEl(quien)}.`,
            },
          ],
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'cuentas') return lasCuentas(estado);
  if (id === SUELTAS) return losSueltos(estado);
  if (id.startsWith('suelto-')) return null;
  const cual = estado.nodos.findIndex((nodo) => nodo.id === id);
  const nodo = estado.nodos[cual];
  return nodo === undefined ? unaManera(estado, id) : unaPieza(estado, cual, nodo);
}
