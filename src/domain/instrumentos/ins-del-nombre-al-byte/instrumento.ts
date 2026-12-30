/**
 * Instrumento «Del nombre al byte»: quien lo maneja hace de núcleo y va leyendo bloques de un disco ext2
 * de verdad hasta dar con la primera letra de un archivo.
 */
import type { IdPieza } from '../../compartido/identificadores.ts';
import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { Escenario, FichaDeMesa, Finales, Invariante } from '../../laboratorios/nucleo/motor.ts';
import { citarCodigo, literal } from '../../texto/marcado.ts';
import { byteDelDisco } from '../comun-discos/disco.ts';
import { INODO_RAIZ, bloquesDelInodo } from '../comun-discos/ext2.ts';
import { numeroEscrito } from '../../texto/numeros.ts';
import { cuenta } from '../comun-discos/numeros.ts';
import { iniciar, reducir, siguiente } from './camino.ts';
import type { Accion, Configuracion, Estado, Suceso } from './camino.ts';
import { examinar, letra, piezas } from './piezas.ts';

const ID = 'ins-del-nombre-al-byte';

function averiguado(suceso: Extract<Suceso, { delDisco: boolean }>): string {
  switch (suceso.tipo) {
    case 'monta':
      return `El superbloque dice que los bloques son de ${numeroEscrito(suceso.bytesPorBloque)} bytes y los inodos de ${numeroEscrito(suceso.bytesPorInodo)}.`;
    case 'situa-tabla':
      return `El descriptor dice que la tabla de inodos empieza en el bloque ${suceso.tabla}.`;
    case 'abre-inodo':
      return `El inodo ${suceso.inodo} es un ${suceso.clase} y su contenido empieza en el bloque ${suceso.primero}.`;
    case 'sigue-enlace':
      return `El inodo ${suceso.inodo} es un enlace simbólico. Guarda la ruta «${literal(suceso.ruta)}», y ahora hay que seguirla.`;
    case 'no-se-puede-entrar':
      return `«${literal(suceso.nombre)}» es un archivo, así que no se puede buscar nada dentro.`;
    case 'encuentra':
      return `En el bloque ${suceso.bloque} está «${literal(suceso.nombre)}», y a su lado el número de inodo ${suceso.inodo}.`;
    case 'no-esta-aqui': {
      const aqui = `«${literal(suceso.nombre)}» no está en el bloque ${suceso.bloque}`;
      if (suceso.quedan === 0) return `${aqui}, y al directorio no le quedan más.`;
      const verbo = suceso.quedan === 1 ? 'queda' : 'quedan';
      return `${aqui}. Al directorio le ${verbo} ${cuenta(suceso.quedan, 'bloque', 'bloques')} por mirar.`;
    }
    case 'llega': {
      const vista = letra(suceso.byte);
      const donde = `El primer byte está en la posición ${numeroEscrito(suceso.posicion)}`;
      return vista === null ? `${donde} y vale ${suceso.byte}.` : `${donde} y es la letra «${vista}».`;
    }
  }
}

function contar(suceso: Suceso): string {
  if ('delDisco' in suceso) {
    return suceso.delDisco
      ? `Trae el bloque ${suceso.bloque} del disco. ${averiguado(suceso)}`
      : `Mira el bloque ${suceso.bloque}, que ya tiene en la memoria. ${averiguado(suceso)}`;
  }
  switch (suceso.tipo) {
    case 'sin-motivo':
      return suceso.esElFinal
        ? `El bloque ${suceso.bloque} es justo el que buscas, pero el núcleo todavía no lo sabe. Dentro no pone de qué archivo es.`
        : `Has leído el bloque ${suceso.bloque}. Con lo que sabe el núcleo ahora, no le sirve para seguir.`;
    case 'ya-en-memoria':
      return `El bloque ${suceso.bloque} ya está en la memoria, así que no hay que ir al disco.`;
    case 'fuera-del-disco':
      return `El disco tiene 64 bloques, del 0 al 63. ${suceso.bloque === null ? 'Ese' : `El ${suceso.bloque}`} no existe.`;
    case 'terminado':
      return 'El camino ha terminado. Pide otra ruta para empezar de nuevo.';
    case 'pide':
      return suceso.recuerda === 0
        ? `Le pides «${literal(suceso.ruta)}». La memoria está vacía.`
        : `Le pides «${literal(suceso.ruta)}». En la memoria hay ${cuenta(suceso.recuerda, 'bloque', 'bloques')}.`;
    case 'olvida': {
      if (suceso.bloques === 0) return 'No había ningún bloque en la memoria.';
      const verbo = suceso.bloques === 1 ? 'Se pierde' : 'Se pierden';
      return `La memoria se vacía. ${verbo} ${cuenta(suceso.bloques, 'bloque', 'bloques')}, que habrá que volver a leer del disco.`;
    }
  }
}

function afectadas(suceso: Suceso): readonly IdPieza[] {
  switch (suceso.tipo) {
    case 'monta':
    case 'situa-tabla':
    case 'llega':
    case 'sin-motivo':
      return ['nucleo', `bloque-${suceso.bloque}`];
    case 'abre-inodo':
    case 'no-se-puede-entrar':
      return ['nucleo', `bloque-${suceso.bloque}`, `camino/${suceso.escalon}/contenido`];
    case 'encuentra':
      return ['nucleo', `bloque-${suceso.bloque}`, `camino/${suceso.escalon}`];
    case 'no-esta-aqui':
      return [
        'nucleo',
        `bloque-${suceso.bloque}`,
        suceso.quedan === 0 ? `camino/${suceso.escalon + 1}` : `camino/${suceso.escalon}/contenido`,
      ];
    case 'sigue-enlace': {
      return [
        'nucleo',
        `bloque-${suceso.bloque}`,
        'camino',
        `camino/${suceso.escalon}/contenido`,
        ...suceso.cambian.flatMap((lugar) => [`camino/${lugar}`, `camino/${lugar}/contenido`]),
      ];
    }
    case 'ya-en-memoria':
      return [`bloque-${suceso.bloque}`];
    case 'olvida':
      return ['nucleo'];
    // Aquí no cambia nada, o cambia todo.
    case 'fuera-del-disco':
    case 'terminado':
    case 'pide':
      return [];
  }
}

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'ningún bloque está dos veces en la memoria',
    seCumple: ({ enMemoria }) => new Set(enMemoria).size === enMemoria.length,
  },
  {
    nombre: 'todo camino empieza en la raíz',
    seCumple: ({ recorrido }) => recorrido.every((parada, i) => i > 0 || parada.inodo === INODO_RAIZ),
  },
  {
    nombre: 'el byte al que se llega es el primero del archivo que se ha pedido',
    seCumple: ({ disco, desenlace, recorrido }) =>
      desenlace?.clase !== 'encontrado' ||
      (desenlace.inodo === recorrido.at(-1)?.inodo &&
        desenlace.bloque === bloquesDelInodo(disco, desenlace.inodo).datos[0] &&
        desenlace.byte === byteDelDisco(disco, desenlace.posicion)),
  },
];

const motor = {
  id: ID,
  iniciar,
  reducir,
  siguiente,
  describir: (accion: Accion, { enMemoria }: Estado): string => {
    switch (accion.tipo) {
      case 'leer':
        return enMemoria.includes(accion.bloque)
          ? `Mirar el bloque ${accion.bloque}, que ya está en la memoria`
          : `Leer el bloque ${accion.bloque}`;
      case 'pedir':
        return `Pedir ${citarCodigo(accion.ruta)}`;
      case 'olvidar':
        return 'Vaciar la memoria';
    }
  },
  narrar: (suceso: Suceso): { readonly texto: string; readonly piezas: readonly IdPieza[] } => ({
    texto: contar(suceso),
    piezas: afectadas(suceso),
  }),
  piezas,
  examinar,
  invariantes,
} as const;

const ficha: FichaDeMesa = {
  id: ID,
  titulo: 'Del nombre al byte',
  resumen: 'Un disco entero de 64 bloques en el que hay que encontrar un archivo sabiendo solo su ruta.',
  representa: [
    'Los bytes son los de un sistema ext2 de verdad, fabricado con mke2fs: 64 bloques de 4096 bytes y 32 inodos.',
    'El orden en que hacen falta los bloques: superbloque, descriptor del grupo, y después inodo y directorio por cada nombre de la ruta.',
    'Lo que ya se ha leído se queda en la memoria y no se vuelve a pedir al disco.',
  ],
  omite: [
    'Los permisos: el núcleo comprueba en cada directorio que quien pide puede entrar, y aquí se da por hecho.',
    'La caché de nombres de Linux, que recuerda parejas de nombre e inodo ya resueltas sin volver a mirar los directorios.',
    'La lectura adelantada y los índices de los directorios grandes, que ahorran lecturas en un disco mayor.',
  ],
  fuentes: [
    { recurso: '03-libro-2023-ostep-40-file-implementation', lugar: '§40.6, pp. 10-12' },
    { recurso: '03-especificacion-2025-kdoc-vfs', lugar: '«Directory Entry Cache (dcache)»' },
  ],
};

/** Las acciones con las que el núcleo resuelve solo una ruta. */
function caminoEntero(configuracion: Configuracion): readonly Accion[] {
  const acciones: Accion[] = [];
  let estado = iniciar(configuracion);
  for (let accion = siguiente(estado); accion !== null; accion = siguiente(estado)) {
    acciones.push(accion);
    ({ estado } = reducir(estado, accion));
  }
  return acciones;
}

const lista = (numeros: readonly number[]): string =>
  new Intl.ListFormat('es', { type: 'conjunction' }).format(numeros.map(String));

const NOTA: Configuracion = { disco: 'sencillo', ruta: '/apuntes/nota.txt' };
const LECTURAS = ['1', '3', '4', '6'] as const;
const LECTURAS_DESPUES = ['Ninguna', '1', '3', '6'] as const;
const MISMO_INODO = ['El 13, el mismo que nota.txt', 'El 15, el primero que estaba libre'] as const;

const escenarios: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  {
    id: 'a-mano',
    titulo: 'Tú haces de núcleo',
    invitacion:
      'Te han pedido el primer byte de /apuntes/nota.txt y solo puedes leer bloques enteros. Elige cuál, lee lo que te cuenta y decide el siguiente.',
    configuracion: NOTA,
    horizonte: 8,
    fotogramas: [0, 3, 6, 8],
  },
  {
    id: 'cuantas-lecturas',
    titulo: 'Con la memoria vacía',
    invitacion: 'Apuesta primero y deja después que el núcleo haga el camino solo.',
    configuracion: NOTA,
    horizonte: 8,
    fotogramas: [0, 8],
    prediccion: {
      pregunta:
        '¿Cuántos bloques distintos hay que traer del disco para leer la primera letra de /apuntes/nota.txt?',
      opciones: LECTURAS,
      segun: 'esta-historia',
      correcta: ([{ estado }]: Finales<Estado>) => LECTURAS.findIndex((n) => n === String(estado.lecturas)),
      explicacion: ([{ estado }]: Finales<Estado>) =>
        `Hacen falta los bloques ${lista(estado.enMemoria)}. La tabla de inodos se mira tres veces, pero los tres inodos caen en el mismo bloque y solo se trae la primera.`,
    },
  },
  {
    id: 'el-segundo-archivo',
    titulo: 'Otro archivo del mismo directorio',
    invitacion: 'El núcleo acaba de leer nota.txt. Pídele ahora numeros.txt.',
    configuracion: NOTA,
    preparacion: [...caminoEntero(NOTA), { tipo: 'pedir', ruta: '/apuntes/numeros.txt' }],
    horizonte: 6,
    fotogramas: [0, 6],
    prediccion: {
      pregunta: '¿Cuántas veces más tiene que ir al disco, si lo que ya ha leído sigue en la memoria?',
      opciones: LECTURAS_DESPUES,
      segun: 'esta-historia',
      correcta: ([{ estado }]: Finales<Estado>) =>
        LECTURAS_DESPUES.findIndex(
          (n) => n === (estado.lecturas === 0 ? 'Ninguna' : String(estado.lecturas)),
        ),
      explicacion: ([{ estado }]: Finales<Estado>) =>
        `Una vez, para el bloque ${estado.enMemoria.at(-1) ?? 0}, que es el de los datos. Los dos directorios y los tres inodos estaban ya en la memoria.`,
    },
  },
  {
    id: 'un-enlace-duro',
    titulo: 'Un archivo con dos nombres',
    invitacion: 'En este disco se ha hecho «ln nota.txt idea.txt». Busca idea.txt y mira a qué inodo llegas.',
    configuracion: { disco: 'con-enlaces', ruta: '/apuntes/idea.txt' },
    horizonte: 8,
    fotogramas: [0, 6, 8],
    prediccion: {
      pregunta: '¿Qué número de inodo hay al lado de idea.txt?',
      opciones: MISMO_INODO,
      segun: 'esta-historia',
      correcta: ([{ estado }]: Finales<Estado>) => (estado.recorrido.at(-1)?.inodo === 13 ? 0 : 1),
      explicacion: ([{ estado }]: Finales<Estado>) =>
        `En el directorio apuntes hay dos entradas con el número ${estado.recorrido.at(-1)?.inodo ?? 0}. No se ha copiado nada: el inodo es uno y su cuenta de nombres dice 2.`,
    },
  },
  {
    id: 'un-enlace-simbolico',
    titulo: 'Un archivo que guarda una ruta',
    invitacion:
      'El archivo /hoy es un enlace simbólico. Fíjate en lo que hace el núcleo cuando llega a su inodo.',
    configuracion: { disco: 'con-enlaces', ruta: '/hoy' },
    horizonte: 11,
    fotogramas: [0, 5, 11],
  },
  {
    id: 'no-esta',
    titulo: 'Un nombre que no está',
    invitacion: 'Pide /apuntes/carta.txt y mira en qué momento sabe el núcleo que no existe.',
    configuracion: { disco: 'sencillo', ruta: '/apuntes/carta.txt' },
    horizonte: 6,
    fotogramas: [0, 6],
  },
];

export const instrumento = { ficha, motor, escenarios } as const;

export default registrar(instrumento);
