/** Las piezas de la mesa: cada proceso con sus regiones y sus páginas, los marcos, los archivos y las cuentas. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { escritor, numeroEscrito } from '#dominio/texto/numeros.ts';
import { enumerar, unaOVarias } from '../comun/numeros.ts';
import {
  comprometidas,
  contiene,
  libresEn,
  nombrar,
  proporcional,
  reservadas,
  residentes,
  usosDeMarcos,
} from './consultas.ts';
import {
  direccionDe,
  enPaginas,
  ID_DE_CEROS,
  idDeArchivo,
  idDeMarco,
  idDePaginaDeArchivo,
  idDeProceso,
  idDeRegion,
  laPagina,
} from './textos.ts';
import type { Enchufe, EstadoDeFallos, Fallo, Marco, Proceso, RegionReservada } from './tipos.ts';

const MMAP = '03-especificacion-2025-man-man2_mmap';
const SMAPS = '03-especificacion-2025-man-man5_proc_pid_smaps';
const GETRUSAGE = '03-especificacion-2025-man-man2_getrusage';
const COMPROMISO = '03-especificacion-2025-kdoc-mm_overcommit_accounting';
const XV6 = '03-libro-2025-xv6-riscv-rev5';

/** Las cifras de la mesa salen de simular un ejemplo, no de medir una máquina. */
const cifra = (nombre: string, valor: string | number): Cifra => ({
  nombre,
  valor: typeof valor === 'number' ? numeroEscrito(valor) : valor,
  categoria: 'ilustracion',
});

const pieza = (
  id: IdPieza,
  padre: IdPieza | null,
  nombre: string,
  valor: string,
  explicacion: string,
  extra: Partial<Pick<PiezaViva, 'partes' | 'relaciones' | 'cifras' | 'cita'>> = {},
): PiezaViva => ({ id, padre, nombre, valor, explicacion, partes: [], relaciones: [], ...extra });

/** Hasta este tamaño se ve cada página de una región o de un archivo; de las más grandes, solo las que se usan. */
export const PAGINAS_A_LA_VISTA = 64;

/** Las páginas que se dibujan: todas si caben y, si no, las que cumplen algo. */
const aLaVista = (cuantas: number, seUsa: (indice: number) => boolean): readonly number[] => {
  const todas = Array.from({ length: cuantas }, (_, indice) => indice);
  return cuantas <= PAGINAS_A_LA_VISTA ? todas : todas.filter(seUsa);
};

const hastaCentesimas = escritor({ maximumFractionDigits: 2 });

/** «2,5 páginas»: lo que toca pagar de cada marco no siempre es un número entero. */
export const enPartes = (cuantas: number): string =>
  `${hastaCentesimas(cuantas)} ${hastaCentesimas(cuantas) === '1' ? 'página' : 'páginas'}`;

// ── Los procesos ──

/** Lo que le pasa al programa si usa la página, según cómo esté en su tabla. */
function siLaUsa(
  estado: EstadoDeFallos,
  { archivo, compartida, escribir }: RegionReservada,
  enchufe: Enchufe | undefined,
  indice: number,
): string {
  if (enchufe === undefined) {
    if (archivo === null) {
      return 'Por ahora solo es una dirección. La próxima vez que el programa la use habrá un fallo de página.';
    }
    if (archivo.desde + indice < (estado.disco[archivo.nombre]?.length ?? 0)) {
      return 'La tabla de páginas no dice dónde está. La próxima vez que el programa la use habrá un fallo de página.';
    }
    return escribir
      ? 'El archivo se acaba antes de llegar aquí, así que usarla termina el proceso con SIGBUS.'
      : 'El archivo se acaba antes de llegar aquí, así que leerla termina el proceso con SIGBUS. También lo termina escribir en ella, con SIGSEGV, porque la región es solo para leer.';
  }
  if (!escribir) {
    return `${enchufe.marco === null ? 'Se lee en la página de ceros.' : 'Se puede leer sin avisar a nadie.'} Escribir en ella termina el proceso, porque la región es solo para leer.`;
  }
  if (enchufe.marco === null) {
    return 'No guarda nada, así que se lee en la página de ceros. No gasta ningún marco hasta que el programa escriba en ella.';
  }
  if (enchufe.escribible) return 'El programa la usa sin que el sistema operativo se entere.';
  return compartida
    ? 'Se puede leer sin avisar a nadie. La próxima escritura será un fallo, y así el sistema operativo sabrá que hay que guardarla.'
    : 'Se puede leer sin avisar a nadie. La próxima escritura será un fallo, y el sistema operativo mirará si hay que copiarla.';
}

const comoEsta = (enchufe: Enchufe | undefined): string => {
  if (enchufe === undefined) return 'Sin marco';
  const donde = enchufe.marco === null ? 'Página de ceros' : `Marco ${enchufe.marco}`;
  return `${donde}, ${enchufe.escribible ? 'leer y escribir' : 'solo leer'}`;
};

function paginaDeRegion(
  estado: EstadoDeFallos,
  proceso: Proceso,
  region: RegionReservada,
  indice: number,
): PiezaViva {
  const numero = region.inicio + indice;
  const enchufe = proceso.tabla[numero];
  const id = `${idDeRegion(proceso.nombre, region.nombre)}/pagina-${indice}`;
  const relaciones: readonly RelacionViva[] =
    enchufe === undefined
      ? []
      : [
          {
            tipo: 'apunta',
            hacia: enchufe.marco === null ? ID_DE_CEROS : idDeMarco(enchufe.marco),
            explicacion: 'Es donde está la página, según la tabla de páginas.',
          },
        ];
  return pieza(
    id,
    idDeRegion(proceso.nombre, region.nombre),
    `Página ${numeroEscrito(indice)} de \`${region.nombre}\`, en ${proceso.nombre}`,
    comoEsta(enchufe),
    `Empieza en ${direccionDe(numero)}. ${siLaUsa(estado, region, enchufe, indice)}`,
    { relaciones },
  );
}

function queEsLaRegion({ archivo, compartida, escribir }: RegionReservada): string {
  const permiso = escribir ? 'Se puede leer y escribir.' : 'Solo se puede leer.';
  if (archivo === null) {
    return compartida
      ? `Memoria sin archivo que comparten este proceso y los que nazcan de él. ${permiso}`
      : `Memoria sin archivo, solo de este proceso. Empieza llena de ceros. ${permiso}`;
  }
  const desde = archivo.desde === 0 ? '' : `, a partir de la página ${numeroEscrito(archivo.desde)}`;
  const queEs = `Lo que hay en ella es lo que hay en \`${archivo.nombre}\`${desde}. ${permiso}`;
  if (!escribir) return queEs;
  return compartida
    ? `${queEs} Lo que se escribe es para todos los que usen el archivo.`
    : `${queEs} Lo que se escribe se queda en este proceso y no llega al archivo.`;
}

function piezasDeRegion(
  estado: EstadoDeFallos,
  proceso: Proceso,
  region: RegionReservada,
): readonly PiezaViva[] {
  const { inicio, paginas, archivo } = region;
  const id = idDeRegion(proceso.nombre, region.nombre);
  const visibles = aLaVista(paginas, (indice) => proceso.tabla[inicio + indice] !== undefined);
  const suyas = visibles.map((indice) => paginaDeRegion(estado, proceso, region, indice));
  const conMarco = Object.entries(proceso.tabla).filter(
    ([pagina, { marco }]) => marco !== null && contiene(region, Number(pagina)),
  ).length;
  return [
    pieza(
      id,
      idDeProceso(proceso.nombre),
      `Región \`${region.nombre}\` de ${proceso.nombre}`,
      `${enPaginas(paginas)}, ${conMarco === 0 ? 'ninguna' : numeroEscrito(conMarco)} con marco`,
      queEsLaRegion(region),
      {
        partes: suyas.map((una) => una.id),
        cifras: [cifra('Páginas', paginas), cifra('Con marco', conMarco)],
        relaciones:
          archivo === null
            ? []
            : [
                {
                  tipo: 'necesita',
                  hacia: idDeArchivo(archivo.nombre),
                  explicacion: 'Sus páginas se llenan con las de este archivo.',
                },
              ],
        cita: { recurso: MMAP, lugar: 'DESCRIPTION' },
      },
    ),
    ...suyas,
  ];
}

function piezasDelProceso(estado: EstadoDeFallos, proceso: Proceso): readonly PiezaViva[] {
  const { nombre, regiones, menores, mayores, copias, senal } = proceso;
  const [suyas, enMemoria] = [reservadas(estado, nombre), residentes(estado, nombre)];
  return [
    pieza(
      idDeProceso(nombre),
      null,
      `Proceso ${nombre}`,
      senal === null
        ? `${enPaginas(suyas)} de direcciones, ${numeroEscrito(enMemoria)} en la memoria`
        : `Terminado con ${senal}`,
      senal === null
        ? 'Tiene las direcciones que ha pedido. Los marcos llegan después, cuando las usa.'
        : 'El sistema operativo lo ha terminado y ha recogido todo lo que tenía.',
      {
        partes: regiones.map((region) => idDeRegion(nombre, region.nombre)),
        cifras: [
          cifra('Reservado', enPaginas(suyas)),
          cifra('Residente', enPaginas(enMemoria)),
          cifra('Su parte de lo compartido', enPartes(proporcional(estado, nombre))),
          cifra('Fallos menores', menores),
          cifra('Fallos mayores', mayores),
          cifra('Páginas copiadas', copias),
        ],
        cita: { recurso: SMAPS, lugar: 'DESCRIPTION' },
      },
    ),
    ...regiones.flatMap((region) => piezasDeRegion(estado, proceso, region)),
  ];
}

const FASES: Readonly<Record<Fallo['fase'], string>> = {
  region: 'Falta saber de qué región es',
  marco: 'Falta el marco',
  enchufar: 'Falta apuntarlo en la tabla de páginas',
  repetir: 'Falta repetir la instrucción',
};

function elFallo(estado: EstadoDeFallos, { orden, fase, marco, porPermiso }: Fallo): PiezaViva {
  const pagina = nombrar(estado, orden.proceso, orden.pagina);
  const quiere = `El proceso ${orden.proceso} quiere ${orden.tipo === 'leer' ? 'leer' : 'escribir en'} ${laPagina(pagina)}`;
  const loQueFalta =
    fase === 'repetir'
      ? `${quiere}. La tabla de páginas ya está arreglada. Falta que el procesador repita la instrucción.`
      : `${quiere}, y la tabla de páginas ${porPermiso ? 'no le deja escribir ahí' : 'no dice dónde está'}. El programa espera mientras el sistema operativo lo arregla.`;
  const relaciones: readonly RelacionViva[] =
    marco === null
      ? []
      : [{ tipo: 'necesita', hacia: idDeMarco(marco), explicacion: 'Es el marco con el que se atiende.' }];
  return pieza('fallo', null, 'Fallo de página', FASES[fase], loQueFalta, {
    relaciones,
    cita: { recurso: XV6, lugar: '§5.1 y §5.3' },
  });
}

// ── La memoria ──

/** Qué procesos usan un marco, cada uno una vez. */
const quienesUsan = ({ procesos }: EstadoDeFallos, cual: number): readonly string[] =>
  procesos
    .filter(({ tabla }) => Object.values(tabla).some(({ marco }) => marco === cual))
    .map(({ nombre }) => nombre);

function queGuarda(estado: EstadoDeFallos, { cache, sucio }: Marco, usos: number): string {
  if (cache === null) {
    if (usos === 0) return 'Lo acaba de conseguir el sistema operativo para el fallo que está atendiendo.';
    return usos === 1
      ? 'Solo lo usa un proceso.'
      : `Lo usan varios procesos desde \`fork\`. ${estado.configuracion.protegerAlCopiar ? 'Ninguno puede escribir en él sin que se copie antes.' : 'Si alguno tiene permiso para escribir, los demás verán lo que escriba.'}`;
  }
  if (!(cache.objeto in estado.disco))
    return 'Es memoria compartida: lo que escribe un proceso lo ven todos los que la comparten.';
  const deArchivo = `Es la página ${numeroEscrito(cache.pagina)} de \`${cache.objeto}\`.`;
  if (sucio) return `${deArchivo} Alguien la ha cambiado, y el disco todavía no lo sabe.`;
  return usos === 0
    ? `${deArchivo} Ahora no la usa nadie. Se queda por si alguien la vuelve a pedir, y se suelta si hace falta el sitio.`
    : `${deArchivo} La usan todos los que leen esa página, menos quien ya tenga una copia suya.`;
}

function unMarco(estado: EstadoDeFallos, marco: Marco | null, cual: number, usos: number): PiezaViva {
  const id = idDeMarco(cual);
  if (marco === null) {
    return pieza(id, 'ram', `Marco ${cual}`, 'Libre', 'Son 4096 bytes de RAM que no está usando nadie.');
  }
  const { cache, contenido, sucio } = marco;
  const deArchivo = cache !== null && cache.objeto in estado.disco;
  const usuarios = quienesUsan(estado, cual);
  const deQuien = deArchivo
    ? `de \`${cache.objeto}\`${sucio ? ', sin guardar' : ''}`
    : usuarios.length === 0
      ? 'todavía sin apuntar'
      : `de ${enumerar(usuarios)}`;
  return pieza(id, 'ram', `Marco ${cual}`, `«${contenido}», ${deQuien}`, queGuarda(estado, marco, usos), {
    cifras: [cifra('Líneas de tablas que lo usan', usos)],
    relaciones: deArchivo
      ? [
          {
            tipo: 'copia',
            hacia: idDePaginaDeArchivo(cache.objeto, cache.pagina),
            explicacion: sucio
              ? 'Salió de esta página del archivo, y ahora tiene algo más nuevo.'
              : 'Es la copia que hay en la memoria de esta página del archivo.',
          },
        ]
      : [],
  });
}

function laRam(estado: EstadoDeFallos): readonly PiezaViva[] {
  const { marcos, disco, procesos } = estado;
  const usos = usosDeMarcos(estado);
  const libres = libresEn(estado);
  const deArchivos = marcos.filter((marco) => {
    const cache = marco?.cache ?? null;
    return cache !== null && cache.objeto in disco;
  }).length;
  const leenCeros = procesos.flatMap(({ tabla }) =>
    Object.values(tabla).filter(({ marco }) => marco === null),
  ).length;
  return [
    pieza(
      'ram',
      null,
      'Memoria',
      `${unaOVarias(marcos.length - libres, 'marco ocupado', 'marcos ocupados')} de ${numeroEscrito(marcos.length)}`,
      'La RAM, partida en marcos de 4096 bytes. En cada uno cabe una página.',
      {
        partes: [...marcos.map((_, cual) => idDeMarco(cual)), ID_DE_CEROS],
        cifras: [
          cifra('Ocupados', marcos.length - libres),
          cifra('Libres', libres),
          cifra('Con páginas de archivos', deArchivos),
        ],
      },
    ),
    ...marcos.map((marco, cual) => unMarco(estado, marco, cual, usos.get(cual) ?? 0)),
    pieza(
      ID_DE_CEROS,
      'ram',
      'Página de ceros',
      leenCeros === 0
        ? 'Ahora no la usa nadie'
        : `La ${leenCeros === 1 ? 'usa' : 'usan'} ${enPaginas(leenCeros)}`,
      'Un marco lleno de ceros que el sistema operativo presta a quien lee memoria en la que no hay nada guardado. Es uno para todos, nadie puede escribir en él y no está en la cuenta de los marcos.',
      { cifras: [cifra('Páginas que la usan', leenCeros)] },
    ),
  ];
}

// ── El disco ──

function piezasDeArchivo(estado: EstadoDeFallos, nombre: string): readonly PiezaViva[] {
  const id = idDeArchivo(nombre);
  const paginas = estado.disco[nombre] ?? [];
  const enMemoria = estado.cache[nombre] ?? {};
  const cuantas = Object.keys(enMemoria).length;
  const suyas = aLaVista(paginas.length, (pagina) => enMemoria[pagina] !== undefined).map((pagina) => {
    const cual = enMemoria[pagina];
    const marco = cual === undefined ? null : (estado.marcos[cual] ?? null);
    const donde =
      marco === null
        ? 'solo en el disco'
        : marco.sucio
          ? `y en el marco ${cual ?? 0}, algo más nuevo`
          : `también en el marco ${cual ?? 0}`;
    return pieza(
      idDePaginaDeArchivo(nombre, pagina),
      id,
      `Página ${numeroEscrito(pagina)} de \`${nombre}\``,
      `«${paginas[pagina] ?? ''}», ${donde}`,
      marco === null
        ? 'Solo está en el disco. El próximo acceso que la necesite será un fallo mayor.'
        : 'Ya está en la memoria. Usarla será un fallo menor, o ninguno.',
    );
  });
  return [
    pieza(
      id,
      null,
      `Archivo \`${nombre}\``,
      `${enPaginas(paginas.length)}, ${cuantas === 0 ? 'ninguna' : numeroEscrito(cuantas)} en la memoria`,
      'Está en el disco. Las páginas que alguien ha leído se quedan además en la memoria, y sirven para todos los procesos.',
      {
        partes: suyas.map((una) => una.id),
        cifras: [cifra('Páginas', paginas.length), cifra('En la memoria', cuantas)],
      },
    ),
    ...suyas,
  ];
}

// ── Las cuentas ──

const QUE_PROMETE = {
  segun:
    'El sistema operativo mira cada petición por separado y la acepta si cabría ella sola en la memoria, sin sumar lo que ya ha prometido.',
  siempre: 'El sistema operativo acepta cualquier petición, quepa o no.',
  nunca: 'El sistema operativo no promete más marcos de los que tiene.',
} as const;

function lasCuentas(estado: EstadoDeFallos): PiezaViva {
  const { cuentas, configuracion } = estado;
  const { accesos, menores, mayores, copias, aCero, lecturasDeDisco, escriturasEnDisco } = cuentas;
  return pieza(
    'cuentas',
    null,
    'Cuentas',
    `${unaOVarias(menores, 'fallo menor', 'fallos menores')} y ${unaOVarias(mayores, 'mayor', 'mayores')}`,
    `Un fallo es mayor si ha habido que leer del disco, y menor si no. ${QUE_PROMETE[configuracion.compromiso]}`,
    {
      cifras: [
        cifra('Accesos', accesos),
        cifra('Comprometido', enPaginas(comprometidas(estado))),
        cifra('Fallos menores', menores),
        cifra('Fallos mayores', mayores),
        cifra('Páginas llenadas de ceros', aCero),
        cifra('Páginas copiadas', copias),
        cifra('Páginas leídas del disco', lecturasDeDisco),
        cifra('Páginas escritas en el disco', escriturasEnDisco),
      ],
      cita:
        configuracion.compromiso === 'segun'
          ? { recurso: GETRUSAGE, lugar: 'ru_minflt y ru_majflt' }
          : { recurso: COMPROMISO, lugar: 'introducción' },
    },
  );
}

const todas = (estado: EstadoDeFallos): readonly PiezaViva[] => [
  ...estado.procesos.flatMap((proceso) => piezasDelProceso(estado, proceso)),
  ...(estado.enCurso === null ? [] : [elFallo(estado, estado.enCurso)]),
  ...laRam(estado),
  ...Object.keys(estado.disco).flatMap((nombre) => piezasDeArchivo(estado, nombre)),
  lasCuentas(estado),
];

/** Cada estado se examina muchas veces, una por pieza, y siempre da las mismas. */
const guardadas = new WeakMap<EstadoDeFallos, ReadonlyMap<IdPieza, PiezaViva>>();

function porId(estado: EstadoDeFallos): ReadonlyMap<IdPieza, PiezaViva> {
  const antes = guardadas.get(estado);
  if (antes !== undefined) return antes;
  const mapa = new Map(todas(estado).map((una) => [una.id, una]));
  guardadas.set(estado, mapa);
  return mapa;
}

export const piezas = (estado: EstadoDeFallos): readonly IdPieza[] =>
  [...porId(estado).values()].filter(({ padre }) => padre === null).map(({ id }) => id);

export const examinar = (estado: EstadoDeFallos, id: IdPieza): PiezaViva | null =>
  porId(estado).get(id) ?? null;
