/**
 * Instrumento «El inodo y sus punteros»: un archivo del tamaño que quieras y el camino desde su inodo
 * hasta el byte que pidas.
 */
import type { IdPieza } from '../../compartido/identificadores.ts';
import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type {
  Escenario,
  FichaDeMesa,
  Finales,
  Invariante,
  PiezaViva,
} from '../../laboratorios/nucleo/motor.ts';
import { PUNTEROS_DIRECTOS } from '../comun-discos/ext2.ts';
import { numeroEscrito } from '../../texto/numeros.ts';
import { cuenta, tamano as enTamano } from '../comun-discos/numeros.ts';
import { bloquesQueGasta, mayorArchivo, primerTrozoDe } from './geometria.ts';
import { iniciar, paradas, reducir, siguiente, vale } from './lectura.ts';
import type { Accion, Configuracion, Estado, Suceso } from './lectura.ts';

const ID = 'ins-inodo-y-sus-punteros';
const TROZO = /^trozo-(\d+)$/u;

/** «El trozo 12» si es de datos, «el bloque de punteros del doble» si no. */
function trozoDelBloque(bloque: string): string | null {
  const [, numero] = TROZO.exec(bloque) ?? [];
  return numero === undefined ? null : numeroEscrito(Number(numero));
}

function destino(suceso: Extract<Suceso, { tipo: 'sigue-puntero' }>): string {
  const trozo = trozoDelBloque(suceso.bloque);
  if (trozo !== null) return `al bloque con el trozo ${trozo}`;
  return suceso.desde === 'inodo'
    ? `al bloque de punteros del ${suceso.bloque}`
    : 'a otro bloque de punteros';
}

function contar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'sigue-puntero': {
      const origen = suceso.desde === 'inodo' ? 'del inodo' : 'de ese bloque';
      const coste = suceso.delDisco ? 'que se trae del disco' : 'que ya está en la memoria';
      return `El puntero ${suceso.puntero} ${origen} lleva ${destino(suceso)}, ${coste}.`;
    }
    case 'llega': {
      const coste =
        suceso.lecturas === 0
          ? 'No ha hecho falta ir al disco.'
          : `Ha costado ${cuenta(suceso.lecturas, 'lectura', 'lecturas')} del disco.`;
      return `El byte ${numeroEscrito(suceso.posicion)} es el ${numeroEscrito(suceso.resto)} del trozo ${numeroEscrito(suceso.trozo)}. ${coste}`;
    }
    case 'pide':
      return `Pides el byte ${numeroEscrito(suceso.posicion)}, que cae en el trozo ${numeroEscrito(suceso.trozo)}.`;
    case 'fin-del-archivo': {
      const mide =
        suceso.tamano === 0
          ? 'El archivo está vacío'
          : `El archivo mide ${enTamano(suceso.tamano)} y el último es el ${numeroEscrito(suceso.tamano - 1)}`;
      return `${mide}. Al pedir el ${numeroEscrito(suceso.posicion)}, read devuelve cero.`;
    }
    case 'nada-que-leer':
      return 'No hay nada pendiente. Pide un byte.';
    case 'cambia-tamano': {
      const { antes, ahora } = suceso;
      const dePunteros =
        ahora.punteros === 0
          ? 'sin ninguno de punteros'
          : `de los que ${numeroEscrito(ahora.punteros)} ${ahora.punteros === 1 ? 'es' : 'son'} de punteros`;
      return `Ahora mide ${enTamano(suceso.tamano)}. Gastaba ${cuenta(antes.datos + antes.punteros, 'bloque', 'bloques')} y gasta ${numeroEscrito(ahora.datos + ahora.punteros)}, ${dePunteros}.`;
    }
    case 'no-cabe':
      return `Con estos punteros no se llega más allá del byte ${numeroEscrito(suceso.mayor)}.`;
    case 'no-vale':
      return `${suceso.que === 'tamano' ? 'El tamaño' : 'La posición'} tiene que ser un número entero, de cero en adelante.`;
    case 'olvida':
      return suceso.bloques === 0
        ? 'No había ningún bloque en la memoria.'
        : `La memoria se vacía. Había ${cuenta(suceso.bloques, 'bloque', 'bloques')}.`;
  }
}

// — Piezas ————————————————————————————————————————————————————————————————————

const ESPECIALES = [
  { nombre: 'Puntero indirecto', explicacion: 'Lleva a un bloque lleno de punteros a datos.' },
  {
    nombre: 'Puntero doble',
    explicacion: 'Lleva a un bloque de punteros que llevan a otros bloques de punteros.',
  },
  {
    nombre: 'Puntero triple',
    explicacion: 'Un piso más: entre él y los datos hay tres bloques de punteros.',
  },
] as const;

function alcance(orden: number, { bytesPorBloque, tamano }: Estado): string {
  const especial = orden - PUNTEROS_DIRECTOS;
  const primero = especial < 0 ? orden : primerTrozoDe(especial + 1, bytesPorBloque);
  const fin = especial < 0 ? orden + 1 : primerTrozoDe(especial + 2, bytesPorBloque);
  const ultimo = Math.min(fin, Math.ceil(tamano / bytesPorBloque)) - 1;
  if (ultimo < primero) return 'Vacío';
  return ultimo === primero
    ? `Trozo ${numeroEscrito(primero)}`
    : `Trozos del ${numeroEscrito(primero)} al ${numeroEscrito(ultimo)}`;
}

function punteroDelInodo(estado: Estado, orden: number): PiezaViva {
  const especial = ESPECIALES[orden - PUNTEROS_DIRECTOS];
  return {
    id: `inodo/puntero-${orden}`,
    padre: 'inodo',
    nombre: especial?.nombre ?? `Puntero directo ${orden}`,
    valor: alcance(orden, estado),
    explicacion: especial?.explicacion ?? 'Lleva directamente a un bloque de datos.',
    partes: [],
    relaciones: paradas(estado)
      .filter(({ desde, puntero }) => desde === 'inodo' && puntero === orden)
      .map(({ bloque }) => ({
        tipo: 'apunta',
        hacia: bloque,
        explicacion: 'Es el puntero que hay que seguir para el byte pedido.',
      })),
  };
}

const PUNTEROS = Array.from({ length: PUNTEROS_DIRECTOS + ESPECIALES.length }, (_, orden) => orden);

function nombreDelBloque(bloque: string): string {
  const trozo = trozoDelBloque(bloque);
  if (trozo !== null) return `Trozo ${trozo} del archivo`;
  const [nivel = '', ...ordenes] = bloque.split('-');
  return ordenes.length === 0
    ? `Bloque de punteros del ${nivel}`
    : `Bloque de punteros ${ordenes.join('.')} del ${nivel}`;
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { tamano, bytesPorBloque, enMemoria } = estado;
  if (id === 'inodo') {
    return {
      id,
      padre: null,
      nombre: 'El inodo',
      termino: 'inodo',
      valor: `Archivo de ${enTamano(tamano)}`,
      explicacion: 'Como el archivo está abierto, el inodo ya está en la memoria y mirarlo no cuesta nada.',
      partes: PUNTEROS.map((orden) => `inodo/puntero-${orden}`),
      relaciones: [],
    };
  }
  if (id === 'gasto') {
    const { datos, punteros } = bloquesQueGasta(tamano, bytesPorBloque);
    return {
      id,
      padre: null,
      nombre: 'Lo que gasta el archivo',
      valor: cuenta(datos + punteros, 'bloque', 'bloques'),
      explicacion: `Los bloques son de ${numeroEscrito(bytesPorBloque)} bytes, y en uno caben ${numeroEscrito(bytesPorBloque / 4)} punteros de cuatro bytes.`,
      cifras: [
        { nombre: 'bloques de datos', valor: numeroEscrito(datos), categoria: 'implementacion' },
        { nombre: 'bloques de punteros', valor: numeroEscrito(punteros), categoria: 'implementacion' },
        {
          nombre: 'archivo más grande',
          valor: `${numeroEscrito(mayorArchivo(bytesPorBloque))} bytes`,
          categoria: 'implementacion',
          matiz: 'por los punteros; el formato pone otros topes antes',
        },
      ],
      partes: [],
      relaciones: [],
    };
  }
  const orden = PUNTEROS.find((candidato) => id === `inodo/puntero-${candidato}`);
  if (orden !== undefined) return punteroDelInodo(estado, orden);
  const camino = paradas(estado);
  if (!camino.some(({ bloque }) => bloque === id)) return null;
  const esDeDatos = trozoDelBloque(id) !== null;
  return {
    id,
    padre: null,
    nombre: nombreDelBloque(id),
    valor: enMemoria.includes(id) ? 'En la memoria' : 'En el disco',
    explicacion: esDeDatos
      ? 'El bloque que tiene el byte pedido.'
      : `Un bloque entero de números: ${numeroEscrito(bytesPorBloque / 4)} punteros y ningún dato del archivo.`,
    partes: [],
    relaciones: camino
      .filter(({ desde }) => desde === id)
      .map(({ bloque, puntero }) => ({
        tipo: 'apunta',
        hacia: bloque,
        explicacion: `Su puntero ${puntero} lleva a este bloque.`,
      })),
  };
}

const piezas = (estado: Estado): readonly IdPieza[] => [
  'inodo',
  'gasto',
  ...paradas(estado).map(({ bloque }) => bloque),
];

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'con el inodo en la memoria, un byte está a cuatro lecturas como mucho',
    seCumple: ({ lecturas }) => lecturas <= 4,
  },
  {
    nombre: 'nunca se dan más pasos que paradas tiene el camino',
    seCumple: (estado) => estado.hechas <= paradas(estado).length,
  },
  {
    nombre: 'ningún bloque está dos veces en la memoria',
    seCumple: ({ enMemoria }) => new Set(enMemoria).size === enMemoria.length,
  },
];

const motor = {
  id: ID,
  iniciar,
  reducir,
  siguiente,
  describir: (accion: Accion, estado: Estado): string => {
    switch (accion.tipo) {
      case 'avanzar': {
        const parada = paradas(estado)[estado.hechas];
        if (parada === undefined) return 'Seguir leyendo';
        return `Seguir el puntero ${parada.puntero} del ${parada.desde === 'inodo' ? 'inodo' : 'bloque'}`;
      }
      case 'pedir':
        return vale(accion.posicion)
          ? `Pedir el byte ${numeroEscrito(accion.posicion)}`
          : 'Pedir un byte que no puede existir';
      case 'cambiar-tamano':
        return vale(accion.tamano)
          ? `Cambiar el tamaño a ${enTamano(accion.tamano)}`
          : 'Cambiar el tamaño a uno imposible';
      case 'olvidar':
        return 'Vaciar la memoria';
    }
  },
  narrar: (suceso: Suceso): { readonly texto: string; readonly piezas: readonly IdPieza[] } => ({
    texto: contar(suceso),
    piezas: suceso.tipo === 'sigue-puntero' ? [suceso.desde, suceso.bloque] : [],
  }),
  piezas,
  examinar,
  invariantes,
} as const;

const ficha: FichaDeMesa = {
  id: ID,
  titulo: 'El inodo y sus punteros',
  resumen:
    'Un archivo del tamaño que quieras y los bloques que separan a su inodo de cualquiera de sus bytes.',
  representa: [
    'El índice de ext2: doce punteros directos, uno indirecto, uno doble y uno triple, de cuatro bytes cada uno.',
    'Cuántos bloques de datos y de punteros gasta un archivo sin agujeros, comprobado con un ext2 de verdad.',
    'Los bloques de punteros ya leídos se quedan en la memoria y no se vuelven a pedir.',
  ],
  omite: [
    'Los topes del formato que no vienen de los punteros. En ext2 la cuenta de lo ocupado se lleva en 32 bits y para antes.',
    'La lectura adelantada: el núcleo trae varios bloques seguidos cuando ve que lees en orden.',
    'Los tramos de ext4, que en lugar de un puntero por bloque guardan el principio y el largo de cada racha.',
  ],
  fuentes: [{ recurso: '03-libro-2023-ostep-40-file-implementation', lugar: '§40.3, pp. 5-7' }],
};

const GIB = 1024 ** 3;
const EN_UN_GIBIBYTE: Configuracion = { bytesPorBloque: 4096, tamano: GIB, posicion: 500_000_000 };
const TRAS_LEERLO: readonly Accion[] = [
  { tipo: 'avanzar' },
  { tipo: 'avanzar' },
  { tipo: 'avanzar' },
  { tipo: 'pedir', posicion: 500_004_096 },
];
const BLOQUES = ['12', '13', '14', '1024'] as const;
const LECTURAS = ['1', '2', '3', '4'] as const;

const porLecturas = ([{ estado }]: Finales<Estado>): number =>
  LECTURAS.findIndex((n) => n === String(estado.lecturas));

const escenarios: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  {
    id: 'un-byte-de-mas',
    titulo: 'El byte que no cabe en los doce',
    invitacion:
      'Doce bloques justos son 49 152 bytes. Este archivo tiene uno más. Mira a qué bloque hay que ir para leerlo.',
    configuracion: { bytesPorBloque: 4096, tamano: 49_153, posicion: 49_152 },
    horizonte: 2,
    fotogramas: [0, 2],
    prediccion: {
      pregunta: '¿Cuántos bloques del disco ocupa con 49 153 bytes, si con uno menos ocupaba 12?',
      opciones: BLOQUES,
      segun: 'esta-historia',
      correcta: ([{ estado }]: Finales<Estado>) => {
        const { datos, punteros } = bloquesQueGasta(estado.tamano, estado.bytesPorBloque);
        return BLOQUES.findIndex((n) => n === String(datos + punteros));
      },
      explicacion: ([{ estado }]: Finales<Estado>) => {
        const { datos, punteros } = bloquesQueGasta(estado.tamano, estado.bytesPorBloque);
        return `Son ${datos} bloques de datos y ${punteros} de punteros. El trozo nuevo no cabe en los doce punteros del inodo, así que hace falta otro bloque donde apuntar cuál es.`;
      },
    },
  },
  {
    id: 'en-medio-de-un-gibibyte',
    titulo: 'Un byte en medio de un gibibyte',
    invitacion: 'El archivo mide 1 GiB y está abierto. Sigue los punteros hasta el byte 500 millones.',
    configuracion: EN_UN_GIBIBYTE,
    horizonte: 3,
    fotogramas: [0, 1, 2, 3],
    prediccion: {
      pregunta: '¿Cuántos bloques hay que traer del disco para leer ese byte, con el inodo ya en la memoria?',
      opciones: LECTURAS,
      segun: 'esta-historia',
      correcta: porLecturas,
      explicacion: ([{ estado }]: Finales<Estado>) =>
        `Hay que traer ${estado.lecturas}, dos de punteros y el de los datos. Los ${numeroEscrito(Math.floor((estado.posicion ?? 0) / estado.bytesPorBloque))} trozos anteriores del archivo no se tocan.`,
    },
  },
  {
    id: 'cuatro-kibibytes-despues',
    titulo: 'El bloque de al lado',
    invitacion: 'Acabas de leer el byte 500 millones. Pides ahora el que está 4096 más allá.',
    configuracion: EN_UN_GIBIBYTE,
    preparacion: TRAS_LEERLO,
    horizonte: 3,
    fotogramas: [0, 3],
    prediccion: {
      pregunta: '¿Cuántas lecturas del disco cuesta el nuevo?',
      opciones: LECTURAS,
      segun: 'esta-historia',
      correcta: porLecturas,
      explicacion: ([{ estado }]: Finales<Estado>) =>
        `Cuesta ${estado.lecturas}. Los dos bloques de punteros son los mismos de antes y siguen en la memoria.`,
    },
  },
  {
    id: 'libre',
    titulo: 'El tamaño y el byte que quieras',
    invitacion:
      'Cambia el tamaño y pide bytes del principio, de la mitad y del final. Busca el archivo más pequeño que necesita el puntero triple.',
    configuracion: { bytesPorBloque: 1024, tamano: 70_000_000, posicion: 69_999_999 },
    horizonte: 4,
    fotogramas: [0, 4],
  },
];

export const instrumento = { ficha, motor, escenarios } as const;

export default registrar(instrumento);
