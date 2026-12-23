/** Lo que la mesa cuenta con palabras: qué va a hacer cada acción y qué ha pasado en cada suceso. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { hex } from '../comun/direcciones.ts';
import { enumerar, unaOVarias } from '../comun/numeros.ts';
import { nombrar, proximaOrden } from './consultas.ts';
import type {
  AccionDeFallos,
  EstadoDeFallos,
  MotivoDeNoProceder,
  Orden,
  Origen,
  PaginaNombrada,
  Region,
  SucesoDeFallos,
} from './tipos.ts';
import { PAGINAS_MAXIMAS_POR_REGION } from './tipos.ts';

export const idDeProceso = (nombre: string): string => `proceso-${nombre.toLowerCase()}`;
export const idDeRegion = (proceso: string, region: string): string => `${idDeProceso(proceso)}/${region}`;
export const idDePagina = ({ proceso, en }: PaginaNombrada): string | null =>
  en === null ? null : `${idDeRegion(proceso, en.region)}/pagina-${en.indice}`;
export const idDeMarco = (marco: number): string => `ram/marco-${marco}`;
export const ID_DE_CEROS = 'ram/ceros';
export const idDeArchivo = (nombre: string): string =>
  `archivo-${nombre
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/gu, '-')
    .replaceAll(/^-|-$/gu, '')}`;
export const idDePaginaDeArchivo = (nombre: string, pagina: number): string =>
  `${idDeArchivo(nombre)}/pagina-${pagina}`;

export const mayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);
export const enPaginas = (cuantas: number): string => unaOVarias(cuantas, 'página', 'páginas');
const enMarcos = (cuantos: number): string => unaOVarias(cuantos, 'marco', 'marcos');
export const direccionDe = (pagina: number): string => `\`${hex(pagina * 4096)}\``;
const elProceso = (nombre: string): string => `el proceso ${nombre}`;

/** «la página 2 de `datos`» o, si no es de ninguna región, «la dirección 0x7f3a00000000». */
export const laPagina = ({ pagina, en }: PaginaNombrada): string =>
  en === null
    ? `la dirección ${direccionDe(pagina)}`
    : `la página ${numeroEscrito(en.indice)} de \`${en.region}\``;

/** «4 páginas privadas, del archivo `notas.txt`». */
const cuantasYDeQue = ({ paginas, archivo, compartida }: Region): string =>
  `${unaOVarias(paginas, `página ${compartida ? 'compartida' : 'privada'}`, `páginas ${compartida ? 'compartidas' : 'privadas'}`)}${archivo === null ? '' : `, del archivo \`${archivo.nombre}\``}`;

function describirOrden(estado: EstadoDeFallos, orden: Orden): string {
  switch (orden.tipo) {
    case 'reservar': {
      const { region, proceso } = orden;
      return `${mayuscula(elProceso(proceso))} reserva ${cuantasYDeQue(region)}, en \`${region.nombre}\``;
    }
    case 'leer':
      return `${mayuscula(elProceso(orden.proceso))} lee ${laPagina(nombrar(estado, orden.proceso, orden.pagina))}`;
    case 'escribir':
      return `${mayuscula(elProceso(orden.proceso))} escribe «${orden.contenido}» en ${laPagina(nombrar(estado, orden.proceso, orden.pagina))}`;
    case 'fork':
      return `${mayuscula(elProceso(orden.proceso))} crea al proceso ${orden.hijo} con \`fork\``;
    case 'olvidar':
      return `${mayuscula(elProceso(orden.proceso))} devuelve ${orden.cuantas === 1 ? 'el contenido' : `el contenido de ${enPaginas(orden.cuantas)} a partir`} de ${laPagina(nombrar(estado, orden.proceso, orden.pagina))}`;
    case 'soltar':
      return `${mayuscula(elProceso(orden.proceso))} suelta \`${orden.region}\``;
    case 'terminar':
      return `Termina ${elProceso(orden.proceso)}`;
    case 'leer-de-fuera':
      return `Otro programa lee la página ${numeroEscrito(orden.pagina)} de \`${orden.archivo}\``;
  }
}

const EN_BUSCA_DE: Readonly<Record<Origen, string>> = {
  'ceros-prestada': 'El sistema operativo recurre a la página de ceros',
  'a-cero': 'El sistema operativo busca un marco y lo llena de ceros',
  copia: 'El sistema operativo busca un marco y copia la página en él',
  propia: 'El sistema operativo deja la página en el marco en el que está',
  cache: 'El sistema operativo usa la página que ya está en la memoria',
  disco: 'El sistema operativo lee la página del disco',
};

function describirSiguiente(estado: EstadoDeFallos): string {
  const { enCurso } = estado;
  if (enCurso === null) {
    const proxima = proximaOrden(estado);
    return proxima === null ? 'No queda nada en el guion' : describirOrden(estado, proxima.orden);
  }
  switch (enCurso.fase) {
    case 'region':
      return 'El sistema operativo mira de qué región es la dirección';
    case 'marco':
      return EN_BUSCA_DE[enCurso.origen ?? 'a-cero'];
    case 'enchufar':
      return 'El sistema operativo apunta el resultado en la tabla de páginas';
    case 'repetir':
      return 'El procesador repite la instrucción que había fallado';
  }
}

export function describir(accion: AccionDeFallos, estado: EstadoDeFallos): string {
  switch (accion.tipo) {
    case 'paso':
      return describirSiguiente(estado);
    case 'orden-entera':
      return estado.enCurso === null
        ? describirSiguiente(estado)
        : 'El sistema operativo termina de atender el fallo';
    case 'mandar':
      return describirOrden(estado, accion.orden);
  }
}

const NO_PROCEDE: Readonly<Record<MotivoDeNoProceder, string>> = {
  'nada-que-hacer': 'No queda nada pendiente. Prueba con una orden tuya.',
  'a-medias': 'Hay un fallo de página a medias. Deja que acabe.',
  'proceso-desconocido': 'No hay ningún proceso que se llame así.',
  'proceso-terminado': 'Ese proceso ya ha terminado y no puede hacer nada más.',
  'nombre-usado': 'Ese nombre ya está en uso.',
  'nombre-imposible':
    'Los procesos se nombran con una letra mayúscula, y las regiones, con minúsculas, cifras y guiones.',
  'region-desconocida': 'Ese proceso no tiene ninguna región que se llame así.',
  'region-imposible': `Una región tiene entre 1 y ${numeroEscrito(PAGINAS_MAXIMAS_POR_REGION)} páginas y tiene que caber en el espacio del programa.`,
  'region-encima': 'Ahí ya hay otra región del mismo proceso.',
  'pagina-imposible': 'En el espacio de un programa no hay páginas así.',
  'archivo-desconocido': 'No hay ningún archivo con ese nombre, o es más corto.',
};

function queHaceFalta({
  que,
  porPermiso,
  deArchivo,
}: Extract<SucesoDeFallos, { tipo: 'region-encontrada' }>): string {
  switch (que) {
    case 'ceros-prestada':
      return 'Ahí no hay nada guardado, así que solo puede leer ceros.';
    case 'a-cero':
      return porPermiso
        ? 'En la tabla tiene la página de ceros, que es de todos. Para escribir necesita un marco suyo.'
        : 'No tiene marco. Hay que darle uno, lleno de ceros.';
    case 'copia':
      if (!deArchivo) return 'Ese marco lo usa alguien más, así que hay que copiarlo antes de escribir.';
      return porPermiso
        ? 'Ese marco es el del archivo. Como la región es privada, hay que copiarlo antes de escribir.'
        : 'La página del archivo ya está en la memoria. Como la región es privada, se escribirá en una copia.';
    case 'propia':
      return 'No hace falta ningún marco nuevo. Basta con darle permiso para escribir.';
    case 'cache':
      return deArchivo
        ? 'La página del archivo ya está en la memoria, porque alguien la había usado antes.'
        : 'Es de todos los que comparten la región, y ya tiene un marco.';
    case 'disco':
      return 'La página del archivo no está en la memoria. Hay que ir a buscarla al disco.';
  }
}

function comoSeConsigue(suceso: Extract<SucesoDeFallos, { tipo: 'marco-conseguido' }>): string {
  const { origen, marco, desde, delArchivo } = suceso;
  const cual = marco === null ? '' : `el marco ${marco}`;
  const suya =
    delArchivo === null ? '' : `la página ${numeroEscrito(delArchivo.pagina)} de \`${delArchivo.nombre}\``;
  switch (origen) {
    case 'ceros-prestada':
      return 'Le vale la página de ceros, un marco que comparten todos los procesos. No se gasta ninguno.';
    case 'a-cero':
      return `El sistema operativo coge ${cual} y lo llena de ceros.`;
    case 'copia':
      return `El sistema operativo coge ${cual} y copia en él lo que hay en el marco ${desde ?? 0}.`;
    case 'propia':
      return `La página se queda en ${cual}.`;
    case 'cache':
      return `${mayuscula(suya === '' ? 'la página' : suya)} está en ${cual}. No hay que copiar nada.`;
    case 'disco':
      return desde === null
        ? `El sistema operativo lee del disco ${suya} y la deja en ${cual}.`
        : `El sistema operativo lee del disco ${suya}, la deja en el marco ${desde} y la copia en ${cual}, donde se podrá escribir.`;
  }
}

const PORQUE_LA_SENAL = {
  'sin-region': 'Esa dirección no es de ninguna región suya.',
  'solo-lectura': 'En esa región no se puede escribir.',
  'fuera-del-archivo': 'La región es suya, pero el archivo se acaba antes.',
} as const satisfies Readonly<Record<Extract<SucesoDeFallos, { tipo: 'senal' }>['porque'], string>>;

/** Los marcos que ya no usa nadie después de quitar algo. */
const quedanLibres = (libres: readonly number[]): string => {
  if (libres.length === 0) return 'Con eso no se vacía ningún marco.';
  const cuales = enumerar(libres.map(String));
  return libres.length === 1 ? `Queda libre el marco ${cuales}.` : `Quedan libres los marcos ${cuales}.`;
};

/** En qué páginas pierden los dos el permiso de escribir, si en alguna lo tenían. */
function seProtegen(protegidas: number, compartidas: number): string {
  if (protegidas === 0) return '';
  const quita = ' A los dos se les quita el permiso de escribir en';
  if (protegidas < compartidas) return `${quita} ${enPaginas(protegidas)}, porque en las demás no lo tenían.`;
  return `${quita} ${protegidas === 1 ? 'esa página' : enPaginas(protegidas)}.`;
}

function contarBifurca(suceso: Extract<SucesoDeFallos, { tipo: 'bifurca' }>): string {
  const { proceso, hijo, copiadas, protegidas, compartidas, sinApuntar } = suceso;
  const nace = `Nace ${elProceso(hijo)}, con las mismas regiones que ${proceso}.`;
  const aparte =
    sinApuntar.length === 0
      ? ''
      : ` Las páginas de ${enumerar(sinApuntar.map((una) => `\`${una}\``))} no se apuntan en la tabla de ${hijo}. Las encontrará él cuando las use, con un fallo.`;
  if (copiadas > 0) {
    return `${nace} ${copiadas === 1 ? 'Se copia 1 página en un marco nuevo' : `Se copian ${enPaginas(copiadas)}, cada una en un marco nuevo`}.${aparte}`;
  }
  if (compartidas === 0)
    return `${nace}${aparte === '' ? ' Todavía no hay ningún marco que repartir.' : aparte}`;
  const usan = `Los dos usan ${compartidas === 1 ? 'el mismo marco' : `los mismos ${enMarcos(compartidas)}`}, y no se copia nada.`;
  return `${nace} ${usan}${seProtegen(protegidas, compartidas)}${aparte}`;
}

function contarSinCompromiso(suceso: Extract<SucesoDeFallos, { tipo: 'sin-compromiso' }>): string {
  const { proceso, paginas, prometidas, limite, para } = suceso;
  const pide =
    para === 'mmap'
      ? `${mayuscula(elProceso(proceso))} pide ${enPaginas(paginas)}${prometidas === null ? ' de una vez' : ''}`
      : `El hijo de ${proceso} podría llegar a necesitar ${enPaginas(paginas)}`;
  const yaHay =
    prometidas === null || prometidas === 0
      ? ''
      : `, ya hay ${unaOVarias(prometidas, 'prometida', 'prometidas')}`;
  return `${pide}${yaHay} y la memoria entera tiene ${enMarcos(limite)}. El sistema operativo se niega, y \`${para}\` devuelve un error.`;
}

function contar(suceso: SucesoDeFallos): Narracion {
  switch (suceso.tipo) {
    case 'reserva': {
      const { proceso, region, comprometidas } = suceso;
      const promete =
        comprometidas === 0
          ? 'El sistema operativo no se compromete a nada, porque lo que haya ahí se podrá volver a poner cuando haga falta.'
          : 'El sistema operativo se compromete a ponerles un marco si hacen falta.';
      return {
        texto: `${mayuscula(elProceso(proceso))} ya tiene ${unaOVarias(region.paginas, 'página', 'páginas')} de direcciones en \`${region.nombre}\`, a partir de ${direccionDe(region.inicio)}, y ningún marco. ${promete}`,
        piezas: [
          idDeRegion(proceso, region.nombre),
          idDeProceso(proceso),
          ...(comprometidas > 0 ? ['cuentas'] : []),
        ],
      };
    }
    case 'sin-compromiso':
      return { texto: contarSinCompromiso(suceso) };
    case 'fork-sin-sitio':
      return {
        texto: `Para copiar la memoria de ${suceso.proceso} hacen falta ${enMarcos(suceso.hacenFalta)} y ${suceso.hay === 0 ? 'no hay ninguno' : `solo hay ${numeroEscrito(suceso.hay)}`}. El sistema operativo se niega, y \`fork\` devuelve un error.`,
      };
    case 'acceso-directo':
      return contarAcceso(suceso);
    case 'falla': {
      const { pagina, clase, porPermiso } = suceso;
      const quiere = `${mayuscula(elProceso(pagina.proceso))} quiere ${clase === 'leer' ? 'leer' : 'escribir en'} ${laPagina(pagina)}`;
      const porque = porPermiso
        ? 'La tabla de páginas dice dónde está, pero no deja escribir.'
        : 'La tabla de páginas no dice en qué marco está.';
      return {
        texto: `${quiere}. ${porque} Es un fallo de página, y entra el sistema operativo.`,
        piezas: ['fallo'],
      };
    }
    case 'region-encontrada':
      return {
        texto: `La dirección es de \`${suceso.pagina.en?.region ?? ''}\` y el acceso está permitido. ${queHaceFalta(suceso)}`,
        piezas: ['fallo'],
      };
    case 'senal':
      return {
        texto: `${PORQUE_LA_SENAL[suceso.porque]} El sistema operativo le manda ${suceso.senal}, y el proceso termina.`,
        piezas: [idDeProceso(suceso.pagina.proceso), 'cuentas'],
      };
    case 'marco-conseguido': {
      const { origen, marco, desde } = suceso;
      const nuevos = [
        ...(origen === 'disco' && desde !== null ? [desde] : []),
        ...(marco !== null && (origen === 'a-cero' || origen === 'copia' || origen === 'disco')
          ? [marco]
          : []),
      ];
      return { texto: comoSeConsigue(suceso), piezas: ['fallo', ...nuevos.map(idDeMarco)] };
    }
    case 'enchufa':
      return contarEnchufa(suceso);
    case 'bifurca':
      return { texto: contarBifurca(suceso), piezas: [idDeProceso(suceso.hijo)] };
    case 'olvida': {
      const { pagina, cuantas, quitadas, libres } = suceso;
      const que = cuantas === 1 ? laPagina(pagina) : `${enPaginas(cuantas)} a partir de ${laPagina(pagina)}`;
      return {
        texto:
          quitadas.length === 0
            ? `No había nada que devolver en ${que}.`
            : `${mayuscula(elProceso(pagina.proceso))} ya no necesita lo que había en ${que}. Las direcciones siguen siendo suyas. ${quedanLibres(libres)}`,
        piezas: [...quitadas.flatMap((una) => idDePagina(una) ?? []), ...libres.map(idDeMarco)],
      };
    }
    case 'suelta':
      return {
        texto: `\`${suceso.region}\` deja de ser de ${suceso.proceso}, y sus direcciones ya no valen. ${quedanLibres(suceso.libres)}`,
        piezas: [idDeRegion(suceso.proceso, suceso.region), idDeProceso(suceso.proceso)],
      };
    case 'termina':
      return {
        texto: `${mayuscula(elProceso(suceso.proceso))} termina y devuelve todo lo que tenía. ${quedanLibres(suceso.libres)}`,
        piezas: [idDeProceso(suceso.proceso)],
      };
    case 'recupera':
      return {
        texto: `No quedaba ningún marco libre. El marco ${suceso.marco} guardaba la página ${numeroEscrito(suceso.pagina)} de \`${suceso.archivo}\`, que ahora no usa nadie. ${suceso.guardada ? 'Alguien la había cambiado, así que primero se escribe en el disco.' : 'El disco tiene una copia igual, así que se puede soltar.'}`,
        piezas: [idDeMarco(suceso.marco)],
      };
    case 'sin-marcos':
      return {
        texto: `No queda ningún marco ni nada que se pueda soltar. El sistema operativo elige al que más ocupa, ${elProceso(suceso.victima)}, con ${enPaginas(suceso.residentes)} en la memoria, y lo termina con SIGKILL. ${quedanLibres(suceso.libres)}`,
        piezas: [idDeProceso(suceso.victima)],
      };
    case 'lee-de-fuera': {
      const cual = `la página ${numeroEscrito(suceso.pagina)} de \`${suceso.archivo}\``;
      return suceso.estaba
        ? { texto: `Otro programa lee ${cual}, que ya estaba en el marco ${suceso.marco}.` }
        : {
            texto: `Otro programa lee ${cual}. El sistema operativo la trae del disco y la deja en el marco ${suceso.marco}, por si alguien la vuelve a pedir.`,
            piezas: [idDeMarco(suceso.marco), idDePaginaDeArchivo(suceso.archivo, suceso.pagina)],
          };
    }
    case 'no-procede':
      return { texto: NO_PROCEDE[suceso.motivo] };
  }
}

function contarAcceso(suceso: Extract<SucesoDeFallos, { tipo: 'acceso-directo' }>): Narracion {
  const { pagina, clase, marco, contenido, trasFallo, cambia } = suceso;
  const quien = elProceso(pagina.proceso);
  const donde = marco === null ? 'en la página de ceros' : `en el marco ${marco}`;
  const que =
    clase === 'leer'
      ? `${quien} lee ${laPagina(pagina)}, que está ${donde}: «${contenido}»`
      : `${quien} escribe «${contenido}» en ${laPagina(pagina)}, ${donde}`;
  return {
    texto: trasFallo
      ? `El procesador repite la instrucción, y ahora ${que}.`
      : `${mayuscula(que)}. La tabla de páginas ya dice dónde está, y el sistema operativo ni se entera.`,
    piezas: [
      'cuentas',
      ...(trasFallo ? ['fallo'] : []),
      ...(cambia && marco !== null ? [idDeMarco(marco)] : []),
    ],
  };
}

function contarEnchufa(suceso: Extract<SucesoDeFallos, { tipo: 'enchufa' }>): Narracion {
  const { pagina, marco, escribible, mayor, vecinas } = suceso;
  const apunta = `La tabla de páginas de ${pagina.proceso} lleva ahora ${marco === null ? 'a la página de ceros' : `al marco ${marco}`}, ${escribible ? 'con permiso para escribir' : 'sin permiso para escribir'}.`;
  const clase = mayor
    ? 'Como ha habido que leer del disco, es un fallo mayor.'
    : 'Es un fallo menor, porque no ha hecho falta leer nada del disco.';
  const dePaso =
    vecinas.length === 0
      ? ''
      : ` De paso apunta ${vecinas.length === 1 ? 'otra página vecina que ya estaba' : `otras ${numeroEscrito(vecinas.length)} páginas vecinas que ya estaban`} en la memoria.`;
  const suya = idDePagina(pagina);
  return {
    texto: `${apunta} ${clase}${dePaso}`,
    piezas: [
      'fallo',
      'cuentas',
      idDeProceso(pagina.proceso),
      ...(suya === null ? [] : [suya]),
      ...vecinas.flatMap((vecina) => idDePagina(vecina) ?? []),
    ],
  };
}

/** Si la orden se cumple en un solo paso, el fallo empieza y acaba dentro de él y no se puede señalar. */
export function narrar(suceso: SucesoDeFallos): Narracion {
  const { piezas = [], ...resto } = contar(suceso);
  const visibles = suceso.deUnaVez === true ? piezas.filter((id) => id !== 'fallo') : piezas;
  return visibles.length === 0 ? resto : { ...resto, piezas: visibles };
}

export const describirMomento = (fallos: number): string => unaOVarias(fallos, 'fallo', 'fallos');
