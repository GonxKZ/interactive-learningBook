/**
 * Todo lo que se puede señalar: el núcleo, que dice qué está buscando; el camino, nombre a nombre; los 64 bloques, y lo
 * que hay dentro del que está abierto. De los demás solo se sabe el número. Los valores se leen de los bytes del disco.
 */
import type { Cifra } from '../../anatomia/anatomia.ts';
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '../../laboratorios/nucleo/motor.ts';
import { literal } from '../../texto/marcado.ts';
import {
  BLOQUES_DEL_DISCO,
  BYTES_DE_UN_BLOQUE,
  numeroDelDisco,
  textoDelDisco,
} from '../comun-discos/disco.ts';
import type { NombreDeDisco } from '../comun-discos/disco.ts';
import {
  INODO_RAIZ,
  PUNTEROS_DIRECTOS,
  bloqueOcupado,
  entradasDelBloque,
  estaEnUso,
  inodoDelDisco,
  leerDescriptor,
  leerSuperbloque,
  papelDelBloque,
  sitioDelInodo,
} from '../comun-discos/ext2.ts';
import type { Inodo, Papel } from '../comun-discos/ext2.ts';
import { numeroEscrito } from '../../texto/numeros.ts';
import { cuenta } from '../comun-discos/numeros.ts';
import { bloqueNecesario, escalonesDe } from './camino.ts';
import type { Contenido, Escalon, Estado } from './camino.ts';

const BLOQUES = Array.from({ length: BLOQUES_DEL_DISCO }, (_, numero) => numero);

export const piezas = (): readonly IdPieza[] => [
  'nucleo',
  'camino',
  ...BLOQUES.map((numero) => `bloque-${numero}`),
];

/** Un byte como letra si se puede imprimir; si no, `null`. */
export function letra(byte: number): string | null {
  return byte > 32 && byte < 127 ? String.fromCharCode(byte) : null;
}

/** Los nombres que tiene un inodo, buscados en los directorios: él no sabe cómo se llama. */
export function nombresDelInodo(disco: NombreDeDisco, numero: number): string {
  if (numero === INODO_RAIZ) return 'raíz';
  const nombres = BLOQUES.filter((bloque) => {
    const papel = papelDelBloque(disco, bloque);
    return papel.clase === 'datos' && inodoDelDisco(disco, papel.inodo).tipo === 'directorio';
  })
    .flatMap((bloque) => entradasDelBloque(disco, bloque))
    .filter(({ inodo, nombre }) => inodo === numero && !['.', '..'].includes(nombre))
    .map(({ nombre }) => nombre);
  return nombres.join(' y ');
}

interface Hoja {
  readonly id: IdPieza;
  readonly padre: IdPieza;
  readonly nombre: string;
  readonly valor: string;
  readonly explicacion: string;
  readonly relaciones?: readonly RelacionViva[];
}

const hoja = ({ relaciones = [], ...resto }: Hoja): PiezaViva => ({ ...resto, partes: [], relaciones });

const apuntaA = (bloque: number, explicacion: string): readonly RelacionViva[] => [
  { tipo: 'apunta', hacia: `bloque-${bloque}`, explicacion },
];

// — El núcleo —————————————————————————————————————————————————————————————————

function queBusca(estado: Estado): string {
  const { necesita, desenlace } = estado;
  if (desenlace !== null) {
    switch (desenlace.clase) {
      case 'encontrado': {
        const vista = letra(desenlace.byte);
        const posicion = numeroEscrito(desenlace.posicion);
        return vista === null
          ? `Ha llegado al byte ${desenlace.byte}, en la posición ${posicion}`
          : `Ha llegado a «${vista}», en el byte ${posicion}`;
      }
      case 'no-existe':
        return `No hay ningún «${literal(desenlace.nombre)}» en «${literal(desenlace.en)}»`;
      case 'no-es-directorio':
        return `«${literal(desenlace.nombre)}» no es un directorio`;
    }
  }
  const bloque = bloqueNecesario(estado) ?? 0;
  switch (necesita?.que) {
    case 'descriptor':
      return 'Necesita el descriptor del grupo';
    case 'inodo':
      return `Necesita el inodo ${necesita.inodo}`;
    case 'nombre':
      return `Busca «${literal(necesita.nombre)}» en el bloque ${bloque}`;
    case 'datos':
      return `Necesita el bloque ${bloque}, con los datos`;
    case 'superbloque':
    case undefined:
      return 'Necesita el superbloque';
  }
}

function nucleo(estado: Estado): PiezaViva {
  const bloque = bloqueNecesario(estado);
  const cifra = (nombre: string, valor: number): Cifra => ({
    nombre,
    valor: numeroEscrito(valor),
    categoria: 'observacion',
  });
  return {
    id: 'nucleo',
    padre: null,
    nombre: 'El núcleo',
    valor: queBusca(estado),
    explicacion: `Le han pedido abrir «${literal(estado.ruta)}» y leer su primer byte. Solo sabe leer bloques enteros, y cada uno le dice cuál es el siguiente.`,
    cifras: [
      cifra('lecturas del disco', estado.lecturas),
      cifra('bloques en la memoria', estado.enMemoria.length),
    ],
    partes: [],
    relaciones:
      bloque === null
        ? []
        : [
            {
              tipo: 'necesita',
              hacia: `bloque-${bloque}`,
              explicacion: 'Es el bloque que contiene lo que busca ahora.',
            },
          ],
  };
}

// — El camino —————————————————————————————————————————————————————————————————

function loQueSeSabe(contenido: Contenido): Pick<PiezaViva, 'valor' | 'explicacion'> {
  switch (contenido.clase) {
    case 'por-mirar':
      return { valor: 'Por mirar', explicacion: 'Lo dice su inodo, que está sin leer.' };
    case 'bloque':
      return {
        valor: `Bloque ${contenido.bloque}`,
        explicacion: 'Es el número que hay en los punteros de su inodo.',
      };
    case 'ruta':
      return {
        valor: `La ruta ${contenido.ruta}`,
        explicacion: 'Su inodo tiene una ruta escrita en el sitio de los punteros.',
      };
    case 'no-es-directorio':
      return {
        valor: 'No es un directorio',
        explicacion: 'Es un archivo, y dentro de un archivo no hay nombres que buscar.',
      };
  }
}

function contenidoVivo({ nombre, contenido }: Escalon, lugar: number, hayMas: boolean): PiezaViva {
  return {
    id: `camino/${lugar}/contenido`,
    padre: `camino/${lugar}`,
    nombre: nombre === '/' ? 'Lo que lleva la raíz dentro' : `Lo que lleva «${literal(nombre)}» dentro`,
    ...loQueSeSabe(contenido),
    partes: [],
    relaciones: [
      ...(contenido.clase === 'bloque'
        ? [
            {
              tipo: 'apunta',
              hacia: `bloque-${contenido.bloque}`,
              explicacion: 'Está en ese bloque.',
            } as const,
          ]
        : []),
      ...(hayMas
        ? [
            {
              tipo: 'apunta',
              hacia: `camino/${lugar + 1}`,
              explicacion:
                contenido.clase === 'ruta'
                  ? 'La ruta se sigue desde el directorio en el que está el enlace.'
                  : 'Al lado del nombre siguiente está su número de inodo.',
            } as const,
          ]
        : []),
    ],
  };
}

function escalonVivo(estado: Estado, { nombre, inodo, falta }: Escalon, lugar: number): PiezaViva {
  const id = `camino/${lugar}`;
  const comun = {
    id,
    padre: 'camino',
    nombre: nombre === '/' ? 'La raíz' : `El nombre «${literal(nombre)}» de la ruta`,
    partes: [`${id}/contenido`],
  } as const;
  const contenido: RelacionViva = {
    tipo: 'apunta',
    hacia: `${id}/contenido`,
    explicacion: 'Su inodo dice dónde está el contenido.',
  };
  if (inodo === null) {
    return {
      ...comun,
      valor: falta ? 'No está' : 'Por buscar',
      explicacion: falta
        ? 'Se han mirado todos los bloques del directorio y ninguno tiene este nombre.'
        : 'Todavía no se sabe qué número de inodo tiene.',
      relaciones: [contenido],
    };
  }
  const bloque = Math.floor(sitioDelInodo(estado.disco, inodo) / BYTES_DE_UN_BLOQUE);
  return {
    ...comun,
    valor: `Inodo ${inodo}`,
    explicacion:
      nombre === '/'
        ? 'La raíz no está apuntada en ningún directorio. Su inodo es siempre el 2.'
        : `En el directorio, al lado de «${literal(nombre)}», pone ${inodo}.`,
    // Sin el descriptor no se sabe dónde está la tabla, así que tampoco el inodo.
    relaciones: estado.enMemoria.includes(1)
      ? [
          contenido,
          {
            tipo: 'apunta',
            hacia: `bloque-${bloque}`,
            explicacion: 'Su inodo está en ese trozo de la tabla.',
          },
        ]
      : [contenido],
  };
}

function camino(estado: Estado): readonly PiezaViva[] {
  const escalones = escalonesDe(estado);
  return [
    {
      id: 'camino',
      padre: null,
      nombre: 'El camino',
      valor: literal(estado.ruta),
      explicacion:
        'Un nombre lleva a un inodo, y el inodo, al bloque donde está el nombre siguiente. Así hasta el archivo.',
      partes: escalones.map((_, lugar) => `camino/${lugar}`),
      relaciones: [],
    },
    ...escalones.flatMap((escalon, lugar) => [
      escalonVivo(estado, escalon, lugar),
      contenidoVivo(escalon, lugar, lugar < escalones.length - 1),
    ]),
  ];
}

// — Superbloque y descriptor ——————————————————————————————————————————————————

function partesDelSuperbloque(disco: NombreDeDisco): readonly PiezaViva[] {
  const padre = 'bloque-0';
  const datos = leerSuperbloque(disco);
  return [
    hoja({
      id: `${padre}/firma`,
      padre,
      nombre: 'La firma',
      valor: `0x${datos.firma.toString(16).toUpperCase()}`,
      explicacion: 'Dos bytes fijos que dicen que esto es un ext2, un ext3 o un ext4 y no otra cosa.',
    }),
    hoja({
      id: `${padre}/bytes-por-bloque`,
      padre,
      nombre: 'Bytes por bloque',
      valor: numeroEscrito(datos.bytesPorBloque),
      explicacion: 'Sin este dato no se sabe dónde empieza ningún otro bloque.',
    }),
    hoja({
      id: `${padre}/bytes-por-inodo`,
      padre,
      nombre: 'Bytes por inodo',
      valor: numeroEscrito(datos.bytesPorInodo),
      explicacion: 'Con él se calcula en qué byte de la tabla empieza cada inodo.',
    }),
    hoja({
      id: `${padre}/bloques-libres`,
      padre,
      nombre: 'Bloques libres',
      valor: `${datos.bloquesLibres} de ${datos.bloques}`,
      explicacion:
        'Una cuenta que se podría rehacer con el mapa de bits, y que está aquí para no tener que hacerla.',
    }),
    hoja({
      id: `${padre}/inodos-libres`,
      padre,
      nombre: 'Inodos libres',
      valor: `${datos.inodosLibres} de ${datos.inodos}`,
      explicacion: 'Cuando llega a cero no se pueden crear más archivos, aunque sobren bloques.',
    }),
  ];
}

function partesDelDescriptor(disco: NombreDeDisco): readonly PiezaViva[] {
  const padre = 'bloque-1';
  const { mapaDeBloques, mapaDeInodos, tablaDeInodos } = leerDescriptor(disco);
  const puntero = (id: string, nombre: string, bloque: number, explicacion: string): PiezaViva =>
    hoja({
      id: `${padre}/${id}`,
      padre,
      nombre,
      valor: `Bloque ${bloque}`,
      explicacion,
      relaciones: apuntaA(bloque, 'Guarda su número de bloque.'),
    });
  return [
    puntero(
      'mapa-de-bloques',
      'Dónde está el mapa de bloques',
      mapaDeBloques,
      'Se consulta cada vez que crece un archivo.',
    ),
    puntero(
      'mapa-de-inodos',
      'Dónde está el mapa de inodos',
      mapaDeInodos,
      'Se consulta cada vez que se crea un archivo.',
    ),
    puntero(
      'tabla-de-inodos',
      'Dónde empieza la tabla de inodos',
      tablaDeInodos,
      'Es el dato que hace falta para encontrar cualquier inodo por su número.',
    ),
  ];
}

// — Inodos ————————————————————————————————————————————————————————————————————

const NOMBRE_DEL_TIPO = {
  archivo: 'Archivo',
  directorio: 'Directorio',
  'enlace-simbolico': 'Enlace simbólico',
  libre: 'Libre',
} as const;

function valorDelInodo(disco: NombreDeDisco, { numero, tipo, bytes, ruta }: Inodo): string {
  if (ruta !== null) return `Enlace simbólico a ${ruta}`;
  if (tipo === 'libre') return estaEnUso(disco, numero) ? 'Reservado' : 'Libre';
  return `${NOMBRE_DEL_TIPO[tipo]} de ${cuenta(bytes, 'byte', 'bytes')}`;
}

const EXPLICACION_DEL_INODO = {
  archivo:
    'Lo que el sistema sabe de este archivo, menos su nombre: tipo, tamaño, fechas y en qué bloques está.',
  directorio:
    'Un directorio tiene inodo como cualquier archivo. Lo que cambia es el tipo y lo que guardan sus bloques.',
  'enlace-simbolico':
    'Su contenido es una ruta. Como cabe en el sitio de los punteros, no gasta ningún bloque.',
  libre: 'Nadie lo usa: está todo a cero.',
} as const;

function partesDelInodo(inodo: Inodo): readonly PiezaViva[] {
  const { numero, tipo, bytes, permisos, nombres, modificado, directos, indirecto, ruta } = inodo;
  if (tipo === 'libre') return [];
  const padre = `inodo-${numero}`;
  const campos: PiezaViva[] = [
    hoja({
      id: `${padre}/tipo`,
      padre,
      nombre: 'Tipo y permisos',
      valor: `${NOMBRE_DEL_TIPO[tipo]}, permisos ${permisos.toString(8).padStart(4, '0')}`,
      explicacion:
        'Dos bytes. Los cuatro bits de arriba dicen qué es; los demás, quién puede leer, escribir y ejecutar.',
    }),
    hoja({
      id: `${padre}/tamano`,
      padre,
      nombre: 'Tamaño',
      valor: cuenta(bytes, 'byte', 'bytes'),
      explicacion: 'Sin él no se sabría dónde acaba el archivo dentro de su último bloque.',
    }),
    hoja({
      id: `${padre}/nombres`,
      padre,
      nombre: 'Cuántos nombres tiene',
      valor: numeroEscrito(nombres),
      explicacion: 'En cuántas entradas de directorio aparece este número de inodo.',
    }),
    hoja({
      id: `${padre}/fecha`,
      padre,
      nombre: 'Última modificación',
      valor: `${numeroEscrito(modificado)} segundos desde 1970`,
      explicacion: 'Lo que enseña ls como fecha del archivo.',
    }),
  ];
  if (ruta !== null) {
    campos.push(
      hoja({
        id: `${padre}/ruta`,
        padre,
        nombre: 'La ruta a la que lleva',
        valor: ruta,
        explicacion: 'Ocupa los 60 bytes en los que otro inodo tiene sus punteros.',
      }),
    );
  }
  for (const [orden, bloque] of directos.entries()) {
    if (bloque === 0) continue;
    campos.push(
      hoja({
        id: `${padre}/puntero-${orden}`,
        padre,
        nombre: `Puntero directo ${orden}`,
        valor: `Bloque ${bloque}`,
        explicacion: `Dice dónde está el trozo ${orden} del contenido, contando desde cero.`,
        relaciones: apuntaA(bloque, 'Guarda su número de bloque.'),
      }),
    );
  }
  if (indirecto !== 0) {
    campos.push(
      hoja({
        id: `${padre}/indirecto`,
        padre,
        nombre: 'Puntero indirecto',
        valor: `Bloque ${indirecto}`,
        explicacion:
          'Lleva a un bloque lleno de punteros. Con él se llega a los trozos que no caben en los doce directos.',
        relaciones: apuntaA(indirecto, 'Guarda el número del bloque donde siguen los punteros.'),
      }),
    );
  }
  return campos;
}

function inodoVivo(disco: NombreDeDisco, numero: number): PiezaViva {
  const inodo = inodoDelDisco(disco, numero);
  return {
    id: `inodo-${numero}`,
    padre: `bloque-${Math.floor(sitioDelInodo(disco, numero) / BYTES_DE_UN_BLOQUE)}`,
    nombre: `Inodo ${numero}`,
    termino: 'inodo',
    valor: valorDelInodo(disco, inodo),
    explicacion: EXPLICACION_DEL_INODO[inodo.tipo],
    cifras: [
      {
        nombre: 'empieza en el byte',
        valor: numeroEscrito(sitioDelInodo(disco, numero)),
        categoria: 'observacion',
      },
    ],
    partes: partesDelInodo(inodo).map(({ id }) => id),
    relaciones: [],
  };
}

// — Bloques ———————————————————————————————————————————————————————————————————

function entradasVivas(disco: NombreDeDisco, bloque: number, directorio: string): readonly PiezaViva[] {
  const padre = `bloque-${bloque}`;
  return entradasDelBloque(disco, bloque)
    .filter(({ inodo }) => inodo !== 0)
    .map(({ posicion, inodo, nombre, ocupa }) =>
      hoja({
        id: `${padre}/entrada-${posicion - bloque * BYTES_DE_UN_BLOQUE}`,
        padre,
        nombre: `Entrada \`${nombre}\` de ${directorio === 'raíz' ? 'la raíz' : directorio}`,
        valor: `Inodo ${inodo}`,
        explicacion: `Un nombre de ${cuenta(nombre.length, 'byte', 'bytes')} y un número de inodo. La entrada siguiente está ${numeroEscrito(ocupa)} bytes más allá.`,
        relaciones: apuntaA(
          Math.floor(sitioDelInodo(disco, inodo) / BYTES_DE_UN_BLOQUE),
          `En ese bloque está el inodo ${inodo}.`,
        ),
      }),
    );
}

function punterosVivos(disco: NombreDeDisco, bloque: number): readonly PiezaViva[] {
  const padre = `bloque-${bloque}`;
  return Array.from({ length: BYTES_DE_UN_BLOQUE / 4 }, (_, i) => ({
    trozo: PUNTEROS_DIRECTOS + i,
    destino: numeroDelDisco(disco, bloque * BYTES_DE_UN_BLOQUE + 4 * i, 4),
  }))
    .filter(({ destino }) => destino !== 0)
    .map(({ trozo, destino }) =>
      hoja({
        id: `${padre}/puntero-${trozo}`,
        padre,
        nombre: `Puntero al trozo ${trozo}`,
        valor: `Bloque ${destino}`,
        explicacion: 'Cuatro bytes, igual que los punteros que caben dentro del inodo.',
        relaciones: apuntaA(destino, 'Guarda su número de bloque.'),
      }),
    );
}

function partesDelBloque(disco: NombreDeDisco, bloque: number, papel: Papel): readonly PiezaViva[] {
  switch (papel.clase) {
    case 'superbloque':
      return partesDelSuperbloque(disco);
    case 'descriptor':
      return partesDelDescriptor(disco);
    case 'tabla':
      return Array.from({ length: papel.ultimo - papel.primero + 1 }, (_, i) =>
        inodoVivo(disco, papel.primero + i),
      );
    case 'punteros':
      return punterosVivos(disco, bloque);
    case 'datos':
      return inodoDelDisco(disco, papel.inodo).tipo === 'directorio'
        ? entradasVivas(disco, bloque, nombresDelInodo(disco, papel.inodo))
        : [];
    case 'mapa-de-bloques':
    case 'mapa-de-inodos':
    case 'libre':
      return [];
  }
}

interface Rotulo {
  readonly nombre: string;
  readonly explicacion: string;
}

function rotulo(disco: NombreDeDisco, papel: Papel): Rotulo {
  switch (papel.clase) {
    case 'superbloque':
      return {
        nombre: 'El superbloque',
        explicacion:
          'Los datos del disco entero: cuántos bloques hay, cuánto mide cada uno y cuánto mide un inodo.',
      };
    case 'descriptor':
      return {
        nombre: 'El descriptor del grupo',
        explicacion: 'Dice en qué bloque están los dos mapas y dónde empieza la tabla de inodos.',
      };
    case 'mapa-de-bloques': {
      const ocupados = BLOQUES.filter((bloque) => bloqueOcupado(disco, bloque)).length;
      return {
        nombre: 'El mapa de bloques',
        explicacion: `Un bit por bloque, a uno si está ocupado. Aquí hay ${ocupados} a uno y ${BLOQUES_DEL_DISCO - ocupados} a cero.`,
      };
    }
    case 'mapa-de-inodos': {
      const { inodos } = leerSuperbloque(disco);
      const enUso = Array.from({ length: inodos }, (_, i) => i + 1).filter((n) => estaEnUso(disco, n)).length;
      return {
        nombre: 'El mapa de inodos',
        explicacion: `Un bit por inodo, a uno si está en uso. Aquí hay ${enUso} a uno y ${inodos - enUso} a cero.`,
      };
    }
    case 'tabla':
      return {
        nombre: `Inodos del ${papel.primero} al ${papel.ultimo}`,
        explicacion:
          'Un trozo de la tabla de inodos: fichas del mismo tamaño, una detrás de otra y ordenadas por número.',
      };
    case 'punteros':
      return {
        nombre: `Punteros de ${nombresDelInodo(disco, papel.inodo)}`,
        explicacion: 'Los números de los bloques que no caben en los doce punteros directos del inodo.',
      };
    case 'datos': {
      const nombre = nombresDelInodo(disco, papel.inodo);
      return inodoDelDisco(disco, papel.inodo).tipo === 'directorio'
        ? {
            nombre: `Directorio ${nombre}`,
            explicacion: 'Una lista de nombres, cada uno con su número de inodo.',
          }
        : {
            nombre: `Datos de ${nombre}`,
            explicacion: `El trozo ${papel.orden} del contenido, contando desde cero. Nada en el bloque dice de quién es.`,
          };
    }
    case 'libre':
      return { nombre: 'Libre', explicacion: 'Nadie lo usa. Su bit está a cero en el mapa de bloques.' };
  }
}

const PRIMEROS_BYTES = 16;

/** Un bloque ya leído, menos lo que cambia al abrir otro. */
type BloqueFijo = Omit<PiezaViva, 'valor'>;

/** De un bloque sin leer solo se sabe dónde está. */
const sinLeer = (numero: number): PiezaViva => ({
  id: `bloque-${numero}`,
  padre: null,
  nombre: `Bloque ${numero}`,
  valor: 'En el disco',
  explicacion: 'Todavía no se ha leído, y desde fuera es igual que los demás.',
  cifras: [
    {
      nombre: 'empieza en el byte',
      valor: numeroEscrito(numero * BYTES_DE_UN_BLOQUE),
      categoria: 'observacion',
    },
  ],
  partes: [],
  relaciones: [],
});

function bloqueFijo(disco: NombreDeDisco, bloque: number, partes: readonly PiezaViva[]): BloqueFijo {
  const papel = papelDelBloque(disco, bloque);
  const posicion = bloque * BYTES_DE_UN_BLOQUE;
  const cifras: Cifra[] = [
    { nombre: 'empieza en el byte', valor: numeroEscrito(posicion), categoria: 'observacion' },
  ];
  if (papel.clase === 'datos' && inodoDelDisco(disco, papel.inodo).tipo === 'archivo') {
    const principio = textoDelDisco(disco, posicion, PRIMEROS_BYTES);
    cifras.push({
      nombre: 'primeros bytes',
      valor: principio.replaceAll('\0', '').replaceAll('\n', '↵'),
      categoria: 'observacion',
    });
  }
  return {
    id: `bloque-${bloque}`,
    padre: null,
    ...rotulo(disco, papel),
    cifras,
    partes: partes.map(({ id }) => id),
    relaciones: [],
  };
}

// — Buscar una pieza por su identificador ———————————————————————————————————————

interface BloqueDelPlano {
  readonly numero: number;
  readonly fijo: BloqueFijo;
  /** Todo lo que hay dentro, hasta los campos de cada inodo. */
  readonly interior: ReadonlyMap<IdPieza, PiezaViva>;
}

/** El disco no cambia, así que lo que hay en cada bloque se averigua una vez. */
type Plano = ReadonlyMap<IdPieza, BloqueDelPlano>;

function levantarPlano(disco: NombreDeDisco): Plano {
  return new Map(
    BLOQUES.map((numero) => {
      const papel = papelDelBloque(disco, numero);
      const partes = partesDelBloque(disco, numero, papel);
      const deSusInodos =
        papel.clase === 'tabla'
          ? partes.flatMap((_, i) => partesDelInodo(inodoDelDisco(disco, papel.primero + i)))
          : [];
      const fijo = bloqueFijo(disco, numero, partes);
      const interior = new Map([...partes, ...deSusInodos].map((pieza) => [pieza.id, pieza]));
      return [fijo.id, { numero, fijo, interior }];
    }),
  );
}

const planos = new Map<NombreDeDisco, Plano>();

function planoDe(disco: NombreDeDisco): Plano {
  const plano = planos.get(disco) ?? levantarPlano(disco);
  planos.set(disco, plano);
  return plano;
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { disco, enMemoria, abierto } = estado;
  if (id === 'nucleo') return nucleo(estado);
  if (id === 'camino' || id.startsWith('camino/')) return camino(estado).find((una) => una.id === id) ?? null;
  const plano = planoDe(disco);
  const bloque = plano.get(id);
  if (bloque === undefined) return plano.get(`bloque-${abierto ?? ''}`)?.interior.get(id) ?? null;
  if (!enMemoria.includes(bloque.numero)) return sinLeer(bloque.numero);
  return bloque.numero === abierto
    ? { ...bloque.fijo, valor: 'Abierto, en la memoria' }
    : { ...bloque.fijo, valor: 'En la memoria', partes: [] };
}
