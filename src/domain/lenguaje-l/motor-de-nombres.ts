/** El resolutor de nombres, búsqueda a búsqueda (`ins-resolutor-de-nombres-de-l`). */
import type { IdPieza } from '../compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '../laboratorios/nucleo/motor.ts';
import { leerPrograma } from './analisis.ts';
import { hijosDe, type Nodo } from './ast.ts';
import { codigo, type ErrorDeL } from './errores.ts';
import type { Fijo } from './errores-de-nombres.ts';
import { motorDeGuion, numeroDe, pieza, type MotorDeGuion } from './guion.ts';
import { examinarError, idsDeErrores } from './piezas-de-error.ts';
import { decirPosicion, type Tramo } from './posicion.ts';
import {
  resolverNombres,
  type Ambito,
  type Captura,
  type Hallazgo,
  type Simbolo,
  type SucesoDeNombres,
} from './resolutor.ts';

export interface AmbitoConNombres {
  readonly ambito: Ambito;
  readonly simbolos: readonly Simbolo[];
}

export interface Busqueda {
  readonly nombre: string;
  /** Dónde está el uso que se resuelve. */
  readonly tramo: Tramo;
  /** Los ámbitos que ha mirado, de dentro afuera. */
  readonly recorrido: readonly number[];
  readonly hallazgo: Hallazgo;
  readonly simbolo: number | null;
}

export interface VistaDeNombres {
  readonly texto: string;
  /** De fuera adentro. */
  readonly abiertos: readonly AmbitoConNombres[];
  readonly cerrados: readonly AmbitoConNombres[];
  /** La última. */
  readonly busqueda: Busqueda | null;
  /** Lo que se lleva cada función de las de fuera. */
  readonly capturas: readonly {
    readonly funcion: string;
    readonly captura: Captura;
    readonly lugar: number;
  }[];
  readonly errores: readonly ErrorDeL[];
}

/** Un suceso con el nombre del último ámbito que toca, y lo que ocupa en el texto si es el que se abre. */
export type SucesoDeBusqueda = SucesoDeNombres & { readonly donde: string; readonly ocupa: Tramo | null };

const DE_DONDE_SALE: Readonly<Record<Fijo, string>> = {
  anfitrion: 'Lo pone el anfitrión.',
  nativa: 'Es una función que ya viene con L.',
  global: 'Se declara fuera de las funciones, así que vive durante toda la ejecución.',
  parametro: 'Es un parámetro: su valor lo pone quien llama.',
  para: 'Es la variable de un `para`, y en cada vuelta hay una nueva.',
  local: 'Se declara dentro de una función, y se acaba con su bloque.',
};

const conCaptura = (ambitos: readonly AmbitoConNombres[], simbolo: number): readonly AmbitoConNombres[] =>
  ambitos.map((abierto) =>
    abierto.simbolos.some(({ id }) => id === simbolo)
      ? {
          ...abierto,
          simbolos: abierto.simbolos.map((s) => (s.id === simbolo ? { ...s, capturada: true } : s)),
        }
      : abierto,
  );

function aplicar(vista: VistaDeNombres, suceso: SucesoDeBusqueda): VistaDeNombres {
  const { abiertos, cerrados, capturas, errores } = vista;
  switch (suceso.tipo) {
    case 'abre':
      return { ...vista, abiertos: [...abiertos, { ambito: suceso.ambito, simbolos: [] }] };
    case 'cierra':
      return {
        ...vista,
        abiertos: abiertos.slice(0, -1),
        cerrados: [...cerrados, ...abiertos.slice(-1)],
        busqueda: null,
      };
    case 'declara': {
      const { simbolo, ambito } = suceso;
      return {
        ...vista,
        abiertos: abiertos.map((abierto) =>
          abierto.ambito.id === ambito ? { ...abierto, simbolos: [...abierto.simbolos, simbolo] } : abierto,
        ),
      };
    }
    case 'busca': {
      const { nombre, tramo, recorrido, hallazgo, simbolo } = suceso;
      return { ...vista, busqueda: { nombre, tramo, recorrido, hallazgo, simbolo } };
    }
    case 'captura': {
      const { funcion, captura, lugar } = suceso;
      return {
        ...vista,
        abiertos: conCaptura(abiertos, captura.simbolo),
        capturas: [...capturas, { funcion, captura, lugar }],
      };
    }
    case 'error':
      return { ...vista, errores: [...errores, suceso.error] };
  }
}

/** «del programa», «de la función `f`». */
const de = (nombre: string): string => (nombre.startsWith('el ') ? `d${nombre}` : `de ${nombre}`);

const decirFuncion = (nombre: string): string => (nombre === '' ? 'la función sin nombre' : codigo(nombre));

function contarBusqueda({
  nombre,
  recorrido,
  hallazgo,
  donde,
}: Extract<SucesoDeBusqueda, { tipo: 'busca' }>): string {
  const cuantos = recorrido.length === 1 ? 'un ámbito' : `${recorrido.length} ámbitos`;
  const busca = `Busca ${codigo(nombre)} de dentro afuera y mira en ${cuantos}.`;
  switch (hallazgo) {
    case 'ranura':
      return `${busca} Está en el ámbito ${de(donde)}. Es de esta misma función, así que se leerá de su ranura.`;
    case 'captura':
      return `${busca} Está en el ámbito ${de(donde)}. Es de otra función, así que esta se lo lleva consigo.`;
    case 'global':
      return `${busca} Está en el ámbito ${de(donde)}, y se lee de la tabla de globales.`;
    case 'sobrecargada':
      return `${busca} No está en ninguno, pero es una función de L con varias versiones.`;
    case 'nada':
      return `${busca} No está en ninguno.`;
  }
}

function contar(suceso: SucesoDeBusqueda): string {
  switch (suceso.tipo) {
    case 'abre':
      return `Abre un ámbito para ${suceso.donde}.`;
    case 'cierra':
      return `Cierra el ámbito ${de(suceso.donde)}. Los nombres que se declararon en él dejan de verse.`;
    case 'declara': {
      const { nombre, ranura, origen } = suceso.simbolo;
      const donde =
        origen === 'global' || origen === 'nativa' || origen === 'anfitrion' ? 'global' : 'ranura';
      return `Apunta ${codigo(nombre)} en el ámbito ${de(suceso.donde)} y le da la ${donde} ${ranura}.`;
    }
    case 'busca':
      return contarBusqueda(suceso);
    case 'captura': {
      const { funcion, captura, lugar } = suceso;
      const deQuien = captura.esLocal
        ? `de la ranura ${captura.indice} de la función que la rodea`
        : `de la captura ${captura.indice} de la función que la rodea`;
      return `${codigo(captura.nombre)} pasa a ser la captura ${lugar} de ${decirFuncion(funcion)}. La toma ${deQuien}.`;
    }
    case 'error':
      return suceso.error.mensaje;
  }
}

function anunciar(suceso: SucesoDeBusqueda): string {
  switch (suceso.tipo) {
    case 'abre':
      return `Abrir un ámbito para ${suceso.donde}`;
    case 'cierra':
      return `Cerrar el ámbito ${de(suceso.donde)}`;
    case 'declara':
      return `Apuntar ${codigo(suceso.simbolo.nombre)}`;
    case 'busca':
      return `Buscar ${codigo(suceso.nombre)}`;
    case 'captura':
      return `Capturar ${codigo(suceso.captura.nombre)}`;
    case 'error':
      return 'Avisar de un error';
  }
}

const todos = ({ cerrados, abiertos }: VistaDeNombres): readonly AmbitoConNombres[] => [
  ...cerrados,
  ...abiertos,
];

function examinarAmbito(vista: VistaDeNombres, id: IdPieza, numero: number): PiezaViva | null {
  const lugar = vista.abiertos.findIndex(({ ambito }) => ambito.id === numero);
  const encontrado = todos(vista).find(({ ambito }) => ambito.id === numero);
  if (encontrado === undefined) return null;
  const { ambito, simbolos } = encontrado;
  const deFuera = vista.abiertos[lugar - 1];
  const mirado = vista.busqueda?.recorrido.includes(numero) === true;
  const relaciones: readonly RelacionViva[] =
    deFuera === undefined
      ? []
      : [
          {
            tipo: 'precede',
            hacia: `ambito-${deFuera.ambito.id}`,
            explicacion: 'Si un nombre no está aquí, se busca en ese.',
          },
        ];
  return pieza({
    id,
    nombre: `Ámbito ${de(ambito.nombre)}`,
    valor: lugar === -1 ? 'cerrado' : mirado ? 'mirado en la última búsqueda' : 'abierto',
    explicacion:
      lugar === -1
        ? 'Sus nombres ya no se ven desde ningún sitio.'
        : 'Lo que se declare ahora se verá hasta que se cierre.',
    cifras: [{ nombre: 'nombres', valor: String(simbolos.length), categoria: 'implementacion' }],
    partes: simbolos.map((simbolo) => `simbolo-${simbolo.id}`),
    relaciones,
  });
}

function examinarSimbolo(vista: VistaDeNombres, id: IdPieza, numero: number): PiezaViva | null {
  const casa = todos(vista).find(({ simbolos }) => simbolos.some((simbolo) => simbolo.id === numero));
  const simbolo = casa?.simbolos.find((otro) => otro.id === numero);
  if (casa === undefined || simbolo === undefined) return null;
  const { nombre, origen, mutable, ranura, capturada, tramo } = simbolo;
  const seCaptura = capturada
    ? ' La usa una función de dentro, así que tiene que seguir viva aunque su función termine.'
    : '';
  return pieza({
    id,
    padre: `ambito-${casa.ambito.id}`,
    nombre: `Nombre ${codigo(nombre)}`,
    valor: mutable ? 'cambia' : 'no cambia',
    explicacion: `${DE_DONDE_SALE[origen]}${seCaptura}`,
    cifras: [
      {
        nombre: simbolo.funcion === null ? 'global' : 'ranura',
        valor: String(ranura),
        categoria: 'implementacion',
      },
      ...(tramo === null
        ? []
        : [
            {
              nombre: 'se declara en',
              valor: decirPosicion(tramo.inicio),
              categoria: 'implementacion' as const,
            },
          ]),
    ],
  });
}

function examinarCaptura(vista: VistaDeNombres, id: IdPieza, numero: number): PiezaViva | null {
  const encontrada = vista.capturas[numero];
  if (encontrada === undefined) return null;
  const { funcion, captura, lugar } = encontrada;
  return pieza({
    id,
    nombre: `Captura ${lugar} de ${decirFuncion(funcion)}`,
    valor: codigo(captura.nombre),
    explicacion: captura.esLocal
      ? 'La toma del marco de la función que la rodea.'
      : 'La función que la rodea también la había capturado, y se la pasa.',
    relaciones: [
      {
        tipo: 'apunta',
        hacia: `simbolo-${captura.simbolo}`,
        explicacion: 'Las dos funciones comparten la variable.',
      },
    ],
  });
}

function examinar(vista: VistaDeNombres, id: IdPieza): PiezaViva | null {
  const { busqueda } = vista;
  if (id === 'busqueda' && busqueda !== null) {
    const { nombre, recorrido, hallazgo, simbolo } = busqueda;
    return pieza({
      id,
      nombre: `Búsqueda de ${codigo(nombre)}`,
      valor: hallazgo === 'nada' ? 'no está' : hallazgo,
      explicacion: 'Empieza por el ámbito de más adentro y sale de uno en uno hasta dar con el nombre.',
      cifras: [{ nombre: 'ámbitos mirados', valor: String(recorrido.length), categoria: 'implementacion' }],
      relaciones:
        simbolo === null
          ? []
          : [
              {
                tipo: 'apunta',
                hacia: `simbolo-${simbolo}`,
                explicacion: 'La declaración que ha encontrado.',
              },
            ],
    });
  }
  const ambito = numeroDe(id, 'ambito');
  if (ambito !== null) return examinarAmbito(vista, id, ambito);
  const simbolo = numeroDe(id, 'simbolo');
  if (simbolo !== null) return examinarSimbolo(vista, id, simbolo);
  const captura = numeroDe(id, 'captura');
  if (captura !== null) return examinarCaptura(vista, id, captura);
  return examinarError(vista.errores, id);
}

function preparar({ fuente }: { readonly fuente: string }): {
  readonly guion: readonly SucesoDeBusqueda[];
  readonly vista: VistaDeNombres;
} {
  const { texto, programa, errores } = leerPrograma(fuente);
  const guion: SucesoDeBusqueda[] = [];
  const ambitos = new Map<number, string>();
  const tramos = new Map<number, Tramo>();
  const medir = (nodo: Nodo): void => {
    tramos.set(nodo.id, nodo.tramo);
    for (const { nodo: hijo } of hijosDe(nodo)) medir(hijo);
  };
  medir(programa);
  const tocado = (suceso: SucesoDeNombres): number => {
    if (suceso.tipo === 'abre' || suceso.tipo === 'cierra') return suceso.ambito.id;
    if (suceso.tipo === 'declara') return suceso.ambito;
    return suceso.tipo === 'busca' ? (suceso.recorrido.at(-1) ?? 0) : 0;
  };
  // Con la sintaxis mal, el árbol está incompleto y buscar en él daría errores que no lo son.
  if (errores.length === 0) {
    resolverNombres(programa, (suceso) => {
      if (suceso.tipo === 'abre') ambitos.set(suceso.ambito.id, suceso.ambito.nombre);
      const nodo = suceso.tipo === 'abre' ? suceso.ambito.nodo : null;
      const ocupa = nodo === null ? null : (tramos.get(nodo) ?? null);
      guion.push({ ...suceso, donde: ambitos.get(tocado(suceso)) ?? '', ocupa });
    });
  }
  return { guion, vista: { texto, abiertos: [], cerrados: [], busqueda: null, capturas: [], errores } };
}

export const motorDeNombres: MotorDeGuion<{ readonly fuente: string }, VistaDeNombres, SucesoDeBusqueda> =
  motorDeGuion({
    id: 'ins-resolutor-de-nombres-de-l',
    preparar,
    aplicar,
    nivel: ({ tipo }) => (tipo === 'abre' ? 1 : tipo === 'cierra' ? -1 : 0),
    abierto: ({ abiertos }) => abiertos.at(-1)?.ambito.nombre ?? null,
    anunciar,
    narrar: (suceso) => ({ texto: contar(suceso) }),
    piezas: (vista) => [
      ...todos(vista).map(({ ambito }) => `ambito-${ambito.id}`),
      ...(vista.busqueda === null ? [] : ['busqueda']),
      ...vista.capturas.map((_, lugar) => `captura-${lugar}`),
      ...idsDeErrores(vista.errores),
    ],
    examinar,
    invariantes: [
      {
        nombre: 'cada símbolo está en un solo ámbito',
        seCumple: (vista) => {
          const ids = todos(vista).flatMap(({ simbolos }) => simbolos.map(({ id }) => id));
          return new Set(ids).size === ids.length;
        },
      },
      {
        nombre: 'lo que captura una función está marcado como capturado',
        seCumple: (vista) => {
          const capturados = new Set(vista.capturas.map(({ captura }) => captura.simbolo));
          return todos(vista).every(({ simbolos }) =>
            simbolos.every(({ id, capturada }) => capturada === capturados.has(id)),
          );
        },
      },
    ],
  });
