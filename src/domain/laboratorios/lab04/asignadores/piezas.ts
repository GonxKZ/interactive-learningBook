/**
 * Las piezas de la mesa `asignadores`: el programa con sus órdenes y, por cada asignador, el terreno byte
 * a byte. Un bloque se abre en cabecera, datos y sobra; un slab, en sus objetos; el montón de glibc, en
 * sus trozos, la caché del hilo y la cima.
 */
import type { Cita, IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { cantidad, enumerar, numero, tamano } from '../comun/textos.ts';
import { mayorPeticion, trozosDe } from './asignadores.ts';
import type { EstadoDeAsignador } from './asignadores.ts';
import { PAGINA, POR_TAMANO_EN_CACHE, bytesResidentes, finDelMonton, numeroDeLista } from './glibc.ts';
import type { EstadoDeGlibc } from './glibc.ts';
import { listasDe } from './lista.ts';
import { DATOS_DEL_SLAB } from './slab.ts';
import type { EstadoDeSlab } from './slab.ts';
import { medir } from './terreno.ts';
import type { Medidas, Trozo } from './terreno.ts';
import type { EstadoDeAsignadores, Linea, Orden, Puesto } from './motor.ts';

export const CITA_ARENA: Cita = {
  recurso: '04-paper-1988-hanson-arena-1990',
  lugar: '«Allocation and Deallocation», p. 2',
};
export const CITA_POOL: Cita = {
  recurso: '04-guia_curso-2019-gingerbill-4',
  lugar: 'Pool Allocators',
};
export const CITA_SLAB: Cita = { recurso: '04-paper-1994-bonwick-slab-1994', lugar: '§3.2, p. 5-6' };
export const CITA_COLOR: Cita = { recurso: '04-paper-1994-bonwick-slab-1994', lugar: '§4.3, p. 7' };
export const CITA_BUDDY: Cita = { recurso: '04-paper-1995-wilson-alloc-1995', lugar: '§3.7, p. 38' };
export const CITA_ETIQUETAS: Cita = { recurso: '04-paper-1995-wilson-alloc-1995', lugar: 'p. 28' };
export const CITA_FRAGMENTACION: Cita = { recurso: '04-paper-1995-wilson-alloc-1995', lugar: '§2.1, p. 8' };
export const CITA_AJUSTES: Cita = { recurso: '03-libro-2023-ostep-17-vm-freespace', lugar: 'p. 11-13' };
export const CITA_MALLOPT: Cita = {
  recurso: '04-especificacion-2025-man3-mallopt',
  lugar: 'M_MMAP_THRESHOLD y M_TRIM_THRESHOLD',
};
export const CITA_TRIM: Cita = {
  recurso: '04-especificacion-2025-man3-malloc_trim',
  lugar: 'DESCRIPTION y NOTES',
};

const enBytes = (cuantos: number): string => cantidad(cuantos, 'byte', 'bytes');
const bytesDe = (desde: number, bytes: number): string =>
  bytes === 1 ? `byte ${numero(desde)}` : `bytes ${numero(desde)} a ${numero(desde + bytes - 1)}`;

/** Un nombre estable para cada asignador: `lista`, y `lista-2` si hay otro igual. */
export const clavesDe = ({ puestos }: Pick<EstadoDeAsignadores, 'puestos'>): readonly string[] =>
  puestos.map(({ asignador: { clase } }, indice) => {
    const antes = puestos.slice(0, indice).filter(({ asignador }) => asignador.clase === clase).length;
    return antes === 0 ? clase : `${clase}-${antes + 1}`;
  });

const POLITICAS = {
  primero: 'El primer hueco que sirva',
  siguiente: 'El siguiente hueco que sirva',
  mejor: 'El hueco más justo',
  peor: 'El hueco más grande',
  'por-tamanos': 'Listas por tamaños',
} as const;

function nombreDeAsignador(asignador: EstadoDeAsignador): string {
  switch (asignador.clase) {
    case 'arena':
      return 'Arena';
    case 'pool':
      return `Pool de ${numero(asignador.casilla)}`;
    case 'slab':
      return 'Slab';
    case 'buddy':
      return 'Parejas';
    case 'lista':
      return `${POLITICAS[asignador.politica]}${asignador.fusion ? '' : ', sin juntar'}`;
    case 'glibc':
      return 'El `malloc` de glibc';
  }
}

export const nombreDe = ({ puestos }: Pick<EstadoDeAsignadores, 'puestos'>, indice: number): string => {
  const puesto = puestos[indice];
  return puesto === undefined ? '' : nombreDeAsignador(puesto.asignador);
};

const COMO_FUNCIONA = {
  arena:
    'Un puntero marca hasta dónde se ha entregado. Pedir es moverlo y liberar un bloque suelto no hace nada: se vacía entera, llevando el puntero al principio.',
  pool: 'El terreno está cortado en casillas iguales y las libres están enlazadas entre sí. Pedir es coger la primera y liberar es ponerla la primera.',
  slab: 'Cada clase de objeto tiene su caché, hecha de páginas cortadas en trozos iguales, y un objeto liberado se queda construido para el siguiente que lo pida. Lo que se pide sin decir qué objeto es va a cachés por tamaños, y ahí no hay nada que construir.',
  buddy:
    'Todos los bloques miden una potencia de dos. Uno grande se parte por la mitad las veces que haga falta, y al liberar solo se puede juntar con la mitad de la que salió.',
  lista:
    'Los huecos están apuntados y cada bloque lleva delante una cabecera con su tamaño, que es lo que permite encontrar a sus vecinos al liberarlo.',
  glibc:
    'Lo pequeño se guarda en una caché del hilo; lo mediano, en listas por tamaños; y lo que no hay se corta de la cima, que crece y encoge con `brk`. Un bloque muy grande va aparte, con `mmap`.',
} as const;

const CITAS = {
  arena: CITA_ARENA,
  pool: CITA_POOL,
  slab: CITA_SLAB,
  buddy: CITA_BUDDY,
  lista: CITA_ETIQUETAS,
  glibc: CITA_MALLOPT,
} as const;

export const idDeOrden = ({ numero: suyo }: Linea): IdPieza => `programa/${suyo}`;

const slug = (nombre: string): string =>
  nombre
    .normalize('NFD')
    .replace(/[^\w ]/gu, '')
    .toLowerCase()
    .replaceAll(/[ _]+/gu, '-');

const idDePagina = (clave: string, indice: number): IdPieza => `${clave}/pagina/${indice}`;
const idDeCache = (clave: string, nombre: string): IdPieza => `${clave}/cache/${slug(nombre)}`;
const idDeBloque = (clave: string, id: string): IdPieza => `${clave}/bloque/${id}`;
const idDeHueco = (clave: string, desde: number): IdPieza => `${clave}/hueco/${desde}`;
const idDeCacheDelHilo = (clave: string): IdPieza => `${clave}/cache-del-hilo`;
const idDePuntero = (clave: string): IdPieza => `${clave}/puntero`;

function idDeTrozo(clave: string, trozo: Trozo): IdPieza {
  switch (trozo.clase) {
    case 'bloque':
    case 'muerto':
      return idDeBloque(clave, trozo.id);
    case 'hueco':
      return trozo.guardado === 'cima' ? `${clave}/cima` : idDeHueco(clave, trozo.desde);
    case 'gestion':
      return trozo.uso === 'cache-del-hilo' ? idDeCacheDelHilo(clave) : `${clave}/gestion/${trozo.desde}`;
  }
}

/** Todo lo que hace falta para describir las piezas de un asignador. */
interface Contexto {
  readonly clave: string;
  /** « en la arena», para distinguir las piezas cuando hay varios asignadores; si no, nada. */
  readonly donde: string;
  readonly puesto: Puesto;
  readonly trozos: readonly Trozo[];
  /** El hueco que va detrás de otro en su lista de libres. */
  readonly siguientes: ReadonlyMap<number, number>;
}

const DONDE = {
  arena: ' en la arena',
  pool: ' en el pool',
  slab: ' en el slab',
  buddy: ' en las parejas',
  lista: ' en las listas',
  glibc: ' en glibc',
} as const;

/** De qué pieza cuelga un trozo: en un slab, de su página; en los demás, del asignador. */
const padreDe = ({ clave, puesto: { asignador } }: Contexto, { desde }: Trozo): IdPieza =>
  asignador.clase === 'slab' ? idDePagina(clave, Math.floor(desde / asignador.pagina)) : clave;

function porcentaje(parte: number, total: number): string {
  return total === 0 ? '0 %' : `${numero(Math.round((100 * parte) / total))} %`;
}

function describirUso({ asignador }: Puesto, { datos, dentro, perdidos }: Medidas): string {
  const total = asignador.clase === 'glibc' ? finDelMonton(asignador) : asignador.terreno;
  if (total === 0) return 'Todavía no le ha pedido nada al sistema';
  const ocupa = datos + dentro + perdidos;
  return `Ocupados ${numero(ocupa)} de ${enBytes(total)}, el ${porcentaje(ocupa, total)}`;
}

function cifrasDe(
  { asignador, miradas, cumbre }: Puesto,
  medidas: Medidas,
): NonNullable<PiezaViva['cifras']> {
  const cifra = (nombre: string, valor: string, matiz?: string) =>
    ({ nombre, valor, categoria: 'implementacion', ...(matiz === undefined ? {} : { matiz }) }) as const;
  const comunes = [
    cifra('Lo que pidió el programa', enBytes(medidas.datos)),
    cifra('De más dentro de los bloques', enBytes(medidas.dentro), 'cabeceras y redondeos'),
    cifra('Fuera de los bloques y sin poder usarse', enBytes(medidas.perdidos)),
    cifra('Libres', enBytes(medidas.libres)),
    cifra('Hasta dónde ha llegado', enBytes(cumbre), 'el byte más lejano que ha entregado'),
  ];
  const propias = ((): NonNullable<PiezaViva['cifras']> => {
    if (asignador.clase === 'glibc') {
      const { brk, mmap, munmap, mremap, madvise } = asignador.llamadas;
      return [
        cifra(
          'Memoria física del montón',
          tamano(bytesResidentes(asignador)),
          'si se escribe en todo lo pedido',
        ),
        cifra('Llamadas al sistema', numero(brk + mmap + munmap + mremap + madvise)),
      ];
    }
    const mayor = cifra('Lo más grande que se puede pedir', enBytes(mayorPeticion(asignador)));
    return asignador.clase === 'slab' && asignador.construidos > 0
      ? [mayor, cifra('Objetos construidos', numero(asignador.construidos), 'desde el principio')]
      : [mayor];
  })();
  const busqueda =
    asignador.clase === 'lista' || asignador.clase === 'glibc'
      ? [cifra('Huecos mirados', `${numero(miradas.estaVez)} esta vez, ${numero(miradas.total)} en total`)]
      : [];
  return [...comunes, ...propias, ...busqueda];
}

/** Las piezas que cuelgan del asignador y no son un trozo del terreno. */
function aparte({ clave, puesto: { asignador } }: Contexto): readonly IdPieza[] {
  switch (asignador.clase) {
    case 'arena':
      return [idDePuntero(clave)];
    case 'slab':
      return [
        ...asignador.paginas.map((_, indice) => idDePagina(clave, indice)),
        ...asignador.caches.map(({ nombre }) => idDeCache(clave, nombre)),
      ];
    case 'glibc':
      return asignador.proyecciones.map(({ id }) => idDeBloque(clave, id));
    case 'pool':
    case 'buddy':
    case 'lista':
      return [];
  }
}

function fichaDelAsignador(contexto: Contexto): PiezaViva {
  const { clave, puesto, trozos } = contexto;
  const { asignador } = puesto;
  const medidas = medir(trozos, mayorPeticion(asignador));
  return {
    id: clave,
    padre: null,
    nombre: nombreDeAsignador(asignador),
    valor: describirUso(puesto, medidas),
    explicacion: COMO_FUNCIONA[asignador.clase],
    categoria: 'implementacion',
    cita: CITAS[asignador.clase],
    cifras: cifrasDe(puesto, medidas),
    partes: [
      ...(asignador.clase === 'slab' ? [] : trozos.map((trozo) => idDeTrozo(clave, trozo))),
      ...aparte(contexto),
    ],
    relaciones: [],
  };
}

/** Las tres partes de un bloque: lo que apunta el asignador, lo que pidió el programa y lo que sobra. */
function partesDeBloque(
  id: IdPieza,
  donde: string,
  trozo: Extract<Trozo, { clase: 'bloque' }>,
): readonly PiezaViva[] {
  const { desde, bytes, cabecera, pedidos } = trozo;
  const comun = { padre: id, partes: [], relaciones: [], categoria: 'implementacion' } as const;
  const sobra = bytes - cabecera - pedidos;
  return [
    ...(cabecera === 0
      ? []
      : [
          {
            ...comun,
            id: `${id}/cabecera`,
            nombre: `Cabecera de \`${trozo.id}\`${donde}`,
            valor: `${enBytes(cabecera)}: el trozo mide ${numero(bytes)}`,
            explicacion:
              'Está justo delante de la dirección que recibe el programa. Guarda el tamaño del trozo y si el de delante está en uso, y por eso a `free` le basta con la dirección.',
            cita: CITA_ETIQUETAS,
          },
        ]),
    {
      ...comun,
      id: `${id}/datos`,
      nombre: `Datos de \`${trozo.id}\`${donde}`,
      valor: `${enBytes(pedidos)}, desde el byte ${numero(desde + cabecera)}`,
      explicacion: 'Lo que pidió el programa. El puntero que recibe apunta al primero de estos bytes.',
    },
    ...(sobra === 0
      ? []
      : [
          {
            ...comun,
            id: `${id}/sobra`,
            nombre: `Lo que le sobra a \`${trozo.id}\`${donde}`,
            valor: enBytes(sobra),
            explicacion:
              'El programa no los pidió y no debe escribir aquí, y mientras el bloque esté vivo tampoco los puede usar nadie más. Es la fragmentación interna.',
            cita: CITA_FRAGMENTACION,
          },
        ]),
  ];
}

const POR_QUE_NO_SE_USA = {
  alineacion: 'Se han saltado para que el bloque de detrás empiece en un múltiplo de 16.',
  sobra: 'No llegan para otro bloque del mismo tamaño, así que no se usan nunca.',
  'datos-del-slab':
    'Aquí apunta el slab cuál es su primer objeto libre y cuántos tiene en uso. Al estar siempre al final de la página, se encuentran sin buscar.',
  color:
    'Se dejan vacíos a propósito. Cada slab nuevo empieza un poco más allá que el anterior, para que los objetos de unos y otros no compitan por las mismas líneas de caché.',
  borde:
    'Están en la orilla del terreno y no llegan para un trozo. Gracias a ellos, los datos que van detrás de cada cabecera caen en un múltiplo de 16.',
  'cache-del-hilo': '',
} as const;

const NOMBRE_DE_GESTION = {
  alineacion: 'Hueco de alineación',
  sobra: 'Lo que sobra al final',
  'datos-del-slab': 'Datos del slab',
  color: 'Color del slab',
  borde: 'Orilla del terreno',
  'cache-del-hilo': 'Caché del hilo',
} as const;

function fichaDeLaCacheDelHilo(
  { clave }: Contexto,
  { desde, bytes }: Trozo,
  { cache }: EstadoDeGlibc,
): PiezaViva {
  const guardados = cache.reduce((suma, una) => suma + una.guardados.length, 0);
  return {
    id: idDeCacheDelHilo(clave),
    padre: clave,
    nombre: 'Caché del hilo',
    ingles: 'tcache',
    valor:
      guardados === 0
        ? 'Vacía'
        : `${cantidad(guardados, 'trozo guardado', 'trozos guardados')}, de ${enumerar(cache.map((una) => numero(una.bytes)))} bytes`,
    explicacion: `Una pila por cada tamaño, con ${POR_TAMANO_EN_CACHE} trozos como mucho en cada una. El último que se libera es el primero que sale. Sus cuentas ocupan ${numero(bytes)} bytes del propio montón, desde el ${numero(desde)}.`,
    categoria: 'implementacion',
    partes: [],
    relaciones: cache.flatMap(({ bytes: mide, guardados: [primero] }): readonly RelacionViva[] =>
      primero === undefined
        ? []
        : [
            {
              tipo: 'apunta',
              hacia: idDeHueco(clave, primero + 8),
              explicacion: `Es el próximo trozo de ${numero(mide)} bytes que saldrá.`,
            },
          ],
    ),
  };
}

/** Las listas de huecos libres de un asignador, cada una en el orden en que se recorre. */
function listasDeLibres(asignador: EstadoDeAsignador): readonly (readonly number[])[] {
  switch (asignador.clase) {
    case 'pool':
      return [asignador.libres.map((indice) => indice * asignador.casilla)];
    case 'lista':
      return listasDe(asignador);
    case 'slab':
      return asignador.paginas.flatMap((slab, pagina) =>
        slab === null
          ? []
          : [slab.libres.map((indice) => pagina * asignador.pagina + slab.color + indice * slab.objeto)],
      );
    case 'glibc':
      return [
        asignador.sinOrdenar,
        ...asignador.listas.map(({ huecos }) => huecos),
        ...asignador.cache.map(({ guardados }) => guardados),
      ].map((lista) => lista.map((desde) => desde + 8));
    case 'arena':
    case 'buddy':
      return [];
  }
}

/** Qué hueco va detrás de cada uno en su lista. */
const siguientesDe = (asignador: EstadoDeAsignador): ReadonlyMap<number, number> =>
  new Map(
    listasDeLibres(asignador).flatMap((lista) =>
      lista.slice(1).map((siguiente, indice): [number, number] => [lista[indice] ?? -1, siguiente]),
    ),
  );

/** Con quién se tiene que juntar un bloque del sistema de parejas para volver a ser uno del doble. */
function pareja(
  { clave, trozos }: Contexto,
  { desde, bytes }: Trozo,
  terreno: number,
): readonly RelacionViva[] {
  if (bytes >= terreno) return [];
  const suya = desde ^ bytes;
  const otro = trozos.find((trozo) => trozo.desde <= suya && suya < trozo.desde + trozo.bytes);
  if (otro === undefined) return [];
  const entera = otro.desde === suya && otro.bytes === bytes;
  return [
    {
      tipo: 'necesita',
      hacia: idDeTrozo(clave, otro),
      explicacion: `Es su pareja${entera ? '' : ', que está partida'}: solo juntos pueden volver a ser un bloque de ${numero(2 * bytes)}.`,
    },
  ];
}

function explicarHueco(
  { puesto: { asignador } }: Contexto,
  trozo: Extract<Trozo, { clase: 'hueco' }>,
): string {
  const { desde, bytes, guardado } = trozo;
  if (guardado === 'cima') {
    return 'La parte del montón que no se ha repartido todavía. Es el único hueco que puede crecer, pidiéndole más páginas al sistema, y el único por el que `free` se las entrega.';
  }
  if (guardado === 'cache') {
    return `El programa ya lo liberó, pero para el resto del montón sigue en uso: no se junta con sus vecinos, y solo sirve para quien pida un trozo de ${numero(bytes)} justos.`;
  }
  switch (asignador.clase) {
    case 'arena':
      return 'Lo que queda por entregar. El próximo bloque saldrá del principio.';
    case 'pool':
      return 'Una casilla libre. Mientras lo está, guarda dentro el número de la siguiente libre, así que la lista no gasta memoria aparte.';
    case 'slab': {
      const pagina = asignador.paginas[Math.floor(desde / asignador.pagina)];
      if (pagina === undefined || pagina === null) {
        return 'Una página que no es de ninguna caché. Se la quedará la primera que no tenga nada libre.';
      }
      return pagina.construye
        ? 'Un objeto libre que ya está construido. Quien lo pida se ahorra prepararlo.'
        : 'Un trozo libre. Sirve para cualquier petición de este tamaño o un poco más pequeña.';
    }
    case 'buddy':
      return 'Libre. Atiende peticiones de hasta su tamaño, y si son mucho más pequeñas se partirá otra vez.';
    case 'lista':
      return 'Libre. Guarda dentro su tamaño, otra vez al final, y los enlaces con los huecos anterior y siguiente: por eso ningún trozo puede medir menos de 32 bytes.';
    case 'glibc':
      return `Libre. Si alguno de sus vecinos también lo estuviera se habrían juntado, salvo que lo guarde la caché del hilo. ${bytes < 1024 ? `En su lista, la ${numero(numeroDeLista(bytes))}, todos miden lo mismo.` : 'Por su tamaño, comparte lista con otros parecidos.'}`;
  }
}

function fichaDeHueco(contexto: Contexto, trozo: Extract<Trozo, { clase: 'hueco' }>): PiezaViva {
  const { clave, donde, puesto } = contexto;
  const { asignador, ultimo } = puesto;
  const { desde, bytes, guardado } = trozo;
  const otro = contexto.siguientes.get(desde);
  const mirando = ultimo?.tipo === 'mira' && ultimo.desde === desde;
  const cima = guardado === 'cima';
  return {
    id: idDeTrozo(clave, trozo),
    padre: padreDe(contexto, trozo),
    nombre: cima ? 'La cima' : `Hueco del byte ${numero(desde)}${donde}`,
    ...(cima ? { ingles: 'top chunk' } : {}),
    valor: `${enBytes(bytes)} libres${mirando ? ', y lo está mirando' : ''}`,
    explicacion: explicarHueco(contexto, trozo),
    categoria: 'implementacion',
    partes: [],
    relaciones: [
      ...(otro === undefined
        ? []
        : [
            {
              tipo: 'apunta',
              hacia: idDeHueco(clave, otro),
              explicacion: 'Es el siguiente de su lista de libres.',
            } as const,
          ]),
      ...(asignador.clase === 'buddy' ? pareja(contexto, trozo, asignador.terreno) : []),
    ],
  };
}

function fichasDeTrozo(contexto: Contexto, trozo: Trozo): readonly PiezaViva[] {
  const { clave, donde, puesto } = contexto;
  const { asignador } = puesto;
  const id = idDeTrozo(clave, trozo);
  const { desde, bytes } = trozo;
  const comun = {
    id,
    padre: padreDe(contexto, trozo),
    partes: [],
    relaciones: [],
    categoria: 'implementacion',
  } as const;
  switch (trozo.clase) {
    case 'hueco':
      return [fichaDeHueco(contexto, trozo)];
    case 'muerto':
      return [
        {
          ...comun,
          nombre: `\`${trozo.id}\`${donde}`,
          valor: `${enBytes(bytes)} que ya no usa nadie`,
          explicacion:
            'El programa lo ha liberado y la arena no se ha enterado: no apunta dónde está cada bloque. Volverá a estar libre cuando se vacíe todo.',
          cita: CITA_ARENA,
        },
      ];
    case 'gestion':
      if (trozo.uso === 'cache-del-hilo') {
        return asignador.clase === 'glibc' ? [fichaDeLaCacheDelHilo(contexto, trozo, asignador)] : [];
      }
      return [
        {
          ...comun,
          nombre: `${NOMBRE_DE_GESTION[trozo.uso]}, byte ${numero(desde)}${donde}`,
          valor: `${enBytes(bytes)}: ${bytesDe(desde, bytes)}`,
          explicacion: POR_QUE_NO_SE_USA[trozo.uso],
          ...(trozo.uso === 'color' ? { cita: CITA_COLOR } : {}),
        },
      ];
    case 'bloque': {
      const partes = partesDeBloque(id, donde, trozo);
      return [
        {
          ...comun,
          nombre: `\`${trozo.id}\`${donde}`,
          valor: `${enBytes(trozo.pedidos)} pedidos, ${numero(bytes)} ocupados`,
          explicacion: `Ocupa los ${bytesDe(desde, bytes)}. El programa tiene un puntero al ${numero(desde + trozo.cabecera)} y cuenta con ${enBytes(trozo.pedidos)}.`,
          partes: partes.map((parte) => parte.id),
          relaciones: asignador.clase === 'buddy' ? pareja(contexto, trozo, asignador.terreno) : [],
        },
        ...partes,
      ];
    }
  }
}

/** Las partes iguales de una página: objetos si la caché es de uno con nombre, y si no, trozos. */
const enPartes = (cuantas: number, construye: boolean): string =>
  construye ? cantidad(cuantas, 'objeto', 'objetos') : cantidad(cuantas, 'trozo', 'trozos');

function fichasDeSlab(contexto: Contexto, estado: EstadoDeSlab): readonly PiezaViva[] {
  const { clave, trozos } = contexto;
  const comun = { padre: clave, categoria: 'implementacion', cita: CITA_SLAB } as const;
  const paginas = estado.paginas.map((slab, indice): PiezaViva => {
    const id = idDePagina(clave, indice);
    const dentro = trozos
      .filter(({ desde }) => Math.floor(desde / estado.pagina) === indice)
      .map((trozo) => idDeTrozo(clave, trozo));
    if (slab === null) {
      return {
        ...comun,
        id,
        nombre: `Página ${numero(indice)}`,
        valor: 'Sin dueño',
        explicacion: 'Cualquier caché que se quede sin nada libre puede tomarla.',
        partes: dentro,
        relaciones: [],
      };
    }
    const { cuantos, objeto, bloques, cache, construye } = slab;
    return {
      ...comun,
      id,
      nombre: `Slab de la página ${numero(indice)}`,
      valor: `${numero(bloques.length)} de ${enPartes(cuantos, construye)} en uso`,
      explicacion: `Una página cortada en ${enPartes(cuantos, construye)} de ${enBytes(objeto)}, con ${DATOS_DEL_SLAB} bytes de cuentas al final. ${bloques.length === 0 ? 'Nadie usa ninguno, así que otra caché puede quedarse la página.' : 'Mientras quede uno en uso, la página es de su caché.'}`,
      partes: dentro,
      relaciones: [
        {
          tipo: 'alimenta',
          hacia: idDeCache(clave, cache),
          explicacion: `Es de la caché ${cache}.`,
        },
      ],
    };
  });
  const caches = estado.caches.map(({ nombre, construye }): PiezaViva => {
    const suyos = estado.paginas.filter((slab) => slab?.cache === nombre);
    const enUso = suyos.reduce((suma, slab) => suma + (slab?.bloques.length ?? 0), 0);
    const total = suyos.reduce((suma, slab) => suma + (slab?.cuantos ?? 0), 0);
    return {
      ...comun,
      id: idDeCache(clave, nombre),
      nombre: `Caché ${nombre}`,
      valor: `${enPartes(enUso, construye)} en uso y ${numero(total - enUso)} sin usar, en ${cantidad(suyos.length, 'slab', 'slabs')}`,
      explicacion: construye
        ? 'Todos sus objetos son iguales y ya están construidos: pedir uno es sacarlo de la lista de libres.'
        : 'Atiende peticiones de cosas distintas que caben en el mismo tamaño. No sabe qué va a guardar cada trozo, así que no construye nada.',
      partes: [],
      relaciones: [],
    };
  });
  return [...paginas, ...caches];
}

function fichasDeGlibc({ clave }: Contexto, { proyecciones }: EstadoDeGlibc): readonly PiezaViva[] {
  return proyecciones.map(({ id, pedidos, bytes }): PiezaViva => ({
    id: idDeBloque(clave, id),
    padre: clave,
    nombre: `\`${id}\``,
    valor: `${tamano(pedidos)} en una zona propia de ${tamano(bytes)}`,
    explicacion: `Está fuera del montón, en ${cantidad(bytes / PAGINA, 'página', 'páginas')} que se pidieron con \`mmap\` solo para él. Al liberarlo se le entregan enteras al sistema.`,
    categoria: 'implementacion',
    cita: CITA_MALLOPT,
    partes: [],
    relaciones: [],
  }));
}

function fichaDelPuntero(contexto: Contexto, avance: number): PiezaViva {
  const { clave, trozos } = contexto;
  const hueco = trozos.find(({ clase }) => clase === 'hueco');
  return {
    id: idDePuntero(clave),
    padre: clave,
    nombre: 'El puntero',
    valor: `En el byte ${numero(avance)}`,
    explicacion:
      'Es lo único que la arena tiene que recordar. Todo lo que queda a su izquierda está entregado; todo lo de la derecha, libre.',
    categoria: 'implementacion',
    cita: CITA_ARENA,
    partes: [],
    relaciones:
      hueco === undefined
        ? []
        : [
            {
              tipo: 'apunta',
              hacia: idDeTrozo(clave, hueco),
              explicacion: 'De aquí saldrá el próximo bloque.',
            },
          ],
  };
}

/** Todas las piezas de un asignador, con su ficha. */
function fichasDePuesto(clave: string, varios: boolean, puesto: Puesto): ReadonlyMap<IdPieza, PiezaViva> {
  const { asignador } = puesto;
  const donde = varios ? DONDE[asignador.clase] : '';
  const contexto: Contexto = {
    clave,
    donde,
    puesto,
    trozos: trozosDe(asignador),
    siguientes: siguientesDe(asignador),
  };
  const fichas = [
    fichaDelAsignador(contexto),
    ...contexto.trozos.flatMap((trozo) => fichasDeTrozo(contexto, trozo)),
    ...(asignador.clase === 'arena' ? [fichaDelPuntero(contexto, asignador.avance)] : []),
    ...(asignador.clase === 'slab' ? fichasDeSlab(contexto, asignador) : []),
    ...(asignador.clase === 'glibc' ? fichasDeGlibc(contexto, asignador) : []),
  ];
  return new Map(fichas.map((ficha) => [ficha.id, ficha]));
}

type Fichas = ReadonlyMap<IdPieza, PiezaViva>;

/**
 * Las últimas fichas de cada asignador. Un estado no cambia nunca, se sustituye por otro, así que guardarlas
 * evita calcularlas otra vez cada vez que se pregunta por una pieza.
 */
const guardadas = new WeakMap<
  EstadoDeAsignador,
  Pick<Puesto, 'ultimo' | 'miradas' | 'cumbre'> & { readonly varios: boolean; readonly fichas: Fichas }
>();

function fichasDe(clave: string, varios: boolean, puesto: Puesto): Fichas {
  const { asignador, ultimo, miradas, cumbre } = puesto;
  const ya = guardadas.get(asignador);
  const vale =
    ya?.ultimo === ultimo && ya.miradas === miradas && ya.cumbre === cumbre && ya.varios === varios;
  if (vale) return ya.fichas;
  const fichas = fichasDePuesto(clave, varios, puesto);
  guardadas.set(asignador, { ultimo, miradas, cumbre, varios, fichas });
  return fichas;
}

/** Las piezas de un asignador, por su identificador. */
export function piezasDePuesto(
  { puestos }: EstadoDeAsignadores,
  indice: number,
  clave: string,
): ReadonlyMap<IdPieza, PiezaViva> {
  const puesto = puestos[indice];
  return puesto === undefined ? new Map() : fichasDe(clave, puestos.length > 1, puesto);
}

function escribirOrden(orden: Orden): { readonly nombre: string; readonly explicacion: string } {
  switch (orden.tipo) {
    case 'pedir':
      return {
        nombre: `\`${orden.id} = malloc(${orden.bytes})\``,
        explicacion: `Pide ${enBytes(orden.bytes)} seguidos y apunta en \`${orden.id}\` dónde están${orden.objeto === undefined ? '' : `. Son para un objeto \`${orden.objeto}\``}.`,
      };
    case 'liberar':
      return {
        nombre: `\`free(${orden.id})\``,
        explicacion: `Promete que no va a volver a usar el bloque \`${orden.id}\`.`,
      };
    case 'liberar-todo':
      return {
        nombre: 'Liberarlo todo',
        explicacion:
          'Una arena se vacía de una vez. En los demás asignadores hay que liberar bloque a bloque.',
      };
    case 'cambiar':
      return {
        nombre: `\`${orden.id} = realloc(${orden.id}, ${orden.bytes})\``,
        explicacion: `Pide que el bloque mida ${enBytes(orden.bytes)} y conserve lo que tenía. Puede cambiar de sitio, y entonces la dirección anterior deja de valer.`,
      };
    case 'devolver-paginas':
      return {
        nombre: '`malloc_trim(0)`',
        explicacion: 'Le pide a glibc que entregue al sistema todas las páginas enteras que no usa.',
      };
  }
}

function comoVa({
  hecha,
  empezada,
  sinSitio,
  puestos,
}: {
  readonly hecha: boolean;
  readonly empezada: boolean;
  readonly sinSitio: number;
  readonly puestos: number;
}): string {
  if (!hecha) return empezada ? 'En marcha' : 'Pendiente';
  if (sinSitio === 0) return 'Hecha';
  return puestos === 1 ? 'No cupo' : `No cupo en ${numero(sinSitio)} de los ${numero(puestos)}`;
}

function examinarPrograma(estado: EstadoDeAsignadores, id: IdPieza): PiezaViva | null {
  const { ordenes, empezadas, puestos } = estado;
  const aMedias = puestos.some(({ pendientes }) => pendientes.length > 0);
  if (id === 'programa') {
    return {
      id,
      padre: null,
      nombre: 'El programa',
      valor: `${numero(empezadas)} de ${cantidad(ordenes.length, 'orden', 'órdenes')}${aMedias ? ', la última a medias' : ''}`,
      explicacion:
        'Lo que el programa pide y libera, en orden. No sabe dónde cae cada bloque ni le importa, mientras no se pisen.',
      categoria: 'ilustracion',
      partes: ordenes.map(idDeOrden),
      relaciones: [],
    };
  }
  const indice = ordenes.findIndex((linea) => idDeOrden(linea) === id);
  const orden = ordenes[indice];
  if (orden === undefined) return null;
  const hecha = indice < empezadas - (aMedias ? 1 : 0);
  const sinSitio = puestos.filter(
    ({ sinAtender }) => orden.tipo === 'pedir' && sinAtender.includes(orden.id),
  ).length;
  return {
    id,
    padre: 'programa',
    ...escribirOrden(orden),
    valor: comoVa({ hecha, empezada: indice < empezadas, sinSitio, puestos: puestos.length }),
    categoria: 'ilustracion',
    partes: [],
    relaciones: [],
  };
}

/** Qué asignador tiene esa clave: `lista-2` es el segundo de la clase `lista`. */
function indiceDe({ puestos }: EstadoDeAsignadores, clave: string): number {
  const [clase, numeroSuyo = '1'] = clave.split('-');
  let faltan = Number(numeroSuyo);
  return puestos.findIndex(({ asignador }) => {
    if (asignador.clase === clase) faltan -= 1;
    return asignador.clase === clase && faltan === 0;
  });
}

export function examinarPieza(estado: EstadoDeAsignadores, id: IdPieza): PiezaViva | null {
  if (id.startsWith('programa')) return examinarPrograma(estado, id);
  const [clave = ''] = id.split('/');
  return piezasDePuesto(estado, indiceDe(estado, clave), clave).get(id) ?? null;
}
