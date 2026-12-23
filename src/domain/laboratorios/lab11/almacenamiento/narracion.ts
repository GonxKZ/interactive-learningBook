/** Cómo se cuenta lo que ocurre en la mesa `lab11/almacenamiento`. */
import type { Narracion, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { cuantos, enumerar, numero } from '../comun/texto.ts';
import type { Escritura, Operacion } from './comun.ts';
import type { AccionDeAlmacen, EstadoDeAlmacen } from './estado.ts';
import type { MotivoDeRechazo, ResumenDeObra, Salida, SucesoDeAlmacen } from './sucesos.ts';

export const bytes = (cantidad: number): string => cuantos(cantidad, 'byte');
/** «una página», «12 páginas». */
const unas = (cantidad: number, singular: string, plural = `${singular}s`): string =>
  cantidad === 1 ? `una ${singular}` : cuantos(cantidad, singular, plural);
const unos = (cantidad: number, singular: string, plural = `${singular}s`): string =>
  cantidad === 1 ? `un ${singular}` : cuantos(cantidad, singular, plural);
const paginas = (cantidad: number): string => unas(cantidad, 'página');
export const lasPaginas = (ids: readonly number[]): string =>
  ids.length === 1 ? `la página ${ids[0] ?? 0}` : `las páginas ${enumerar(ids.map(String))}`;
const lasTablas = (ids: readonly number[]): string =>
  ids.length === 1 ? `la tabla ${ids[0] ?? 0}` : `las tablas ${enumerar(ids.map(String))}`;

const queEs = ({ clave, borra }: Escritura): string =>
  borra ? `el borrado de ${clave}` : `la clave ${clave}`;

const porqueSeApunta = (apuntes: number): string =>
  apuntes === 0
    ? ''
    : ` Antes ha habido que llevar al registro ${unos(apuntes, 'apunte')} que ${apuntes === 1 ? 'faltaba' : 'faltaban'}.`;

function contarSalidas(salen: readonly Salida[]): string {
  return salen
    .map(({ pagina, escrita }) =>
      escrita === null
        ? ` Para hacerle sitio sale la ${pagina}, que no tenía cambios.`
        : ` Para hacerle sitio hay que escribir antes la ${pagina}, que tenía cambios.${porqueSeApunta(escrita.apuntes.length)}`,
    )
    .join('');
}

function contarVisita({
  clave,
  pagina,
  hoja,
  acierto,
  salen,
}: Extract<SucesoDeAlmacen, { tipo: 'visita' }>): string {
  const donde = hoja
    ? `la página ${pagina}, que es la hoja donde va la clave ${clave}`
    : `la página ${pagina}, que dice por dónde seguir hacia la clave ${clave}`;
  return `${acierto ? 'Está en memoria' : 'Se lee del disco'} ${donde}.${contarSalidas(salen)}`;
}

function contarCambio({
  escritura,
  hoja,
  estaba,
  enDisco,
  cambiadas,
  nuevas,
}: Extract<SucesoDeAlmacen, { tipo: 'cambia' }>): string {
  const { clave, version, borra } = escritura;
  if (borra && !estaba)
    return `La clave ${clave} no está en la página ${hoja}, que es la suya. No hay nada que quitar.`;
  const que = borra
    ? `La clave ${clave} se quita de la página ${hoja}`
    : `La clave ${clave}, versión ${version}, se escribe en la página ${hoja}`;
  if (nuevas.length === 0) {
    const elDisco = enDisco
      ? 'El disco todavía tiene la de antes'
      : borra
        ? 'En las páginas del disco no está'
        : 'El disco todavía no la tiene';
    return `${que}, en memoria. ${elDisco}.`;
  }
  return `${que}, donde ya no caben todas. Se parte por la mitad: ${nuevas.length === 1 ? 'nace' : 'nacen'} ${lasPaginas(nuevas)}, y con ${nuevas.length === 1 ? 'ella' : 'ellas'} cambian ${paginas(cambiadas.length)} en memoria.`;
}

function contarConfirmacion({
  escritura,
  bytes: apuntados,
  paginas: enteras,
  memtable,
}: Extract<SucesoDeAlmacen, { tipo: 'confirma' }>): string {
  const apunta =
    apuntados === 0
      ? `Se contesta al cliente sin haber apuntado ${queEs(escritura)} en ningún disco.`
      : enteras === 0
        ? `Se apunta ${queEs(escritura)} al final del registro, ${bytes(apuntados)}, y se contesta al cliente.`
        : `Se apunta ${queEs(escritura)} al final del registro con ${enteras === 1 ? 'la página entera' : `${paginas(enteras)} enteras`}, ${bytes(apuntados)}, y se contesta al cliente.`;
  return memtable === null
    ? apunta
    : `${apunta} Queda ordenada en memoria, con ${memtable.hay} de ${memtable.caben}.`;
}

const MIRADAS = {
  'fuera-de-rango': 'no hace falta abrirla, porque sus claves no llegan hasta ahí',
  'el-filtro-dice-que-no': 'su filtro dice que no está, y no se lee nada',
  'no-estaba': 'se lee una página y no estaba',
  encontrada: 'se lee una página y ahí está',
  recorrida: 'se lee el trozo que cae en ese tramo',
  'nada-en-el-tramo': 'se lee una página y no hay ninguna clave de ese tramo',
} as const;

const conCuantas = (leidas: number): string =>
  leidas === 0
    ? 'Sin leer nada del disco'
    : `Con ${paginas(leidas)} ${leidas === 1 ? 'leída' : 'leídas'} del disco`;

function contarTramo({
  desde,
  hasta,
  cuantas,
  leidas,
  mal,
}: Extract<SucesoDeAlmacen, { tipo: 'responde-tramo' }>): string {
  const dice = `${conCuantas(leidas)}, se contesta con ${unas(cuantas, 'clave')} entre la ${desde} y la ${hasta}.`;
  return mal === 0
    ? dice
    : `${dice} Está mal: ${unas(mal, 'clave')} no ${mal === 1 ? 'es la que se confirmó' : 'son las que se confirmaron'}.`;
}

function contarRespuesta({
  clave,
  version,
  debia,
  leidas,
}: Extract<SucesoDeAlmacen, { tipo: 'responde' }>): string {
  const cuesta = conCuantas(leidas);
  const dice =
    version === null
      ? `se contesta que la clave ${clave} no está`
      : `se contesta con la versión ${version} de la clave ${clave}`;
  if (version === debia) return `${cuesta}, ${dice}.`;
  const deberia =
    debia === null
      ? 'Está mal: esa clave se había borrado.'
      : `Está mal: se había confirmado la versión ${debia}.`;
  return `${cuesta}, ${dice}. ${deberia}`;
}

const ATENDIDA: Readonly<Record<Operacion['tipo'], string>> = {
  pon: 'Se guarda',
  borra: 'Se borra',
  lee: 'Se busca',
  recorre: 'Se leen',
};

function contarTanda({
  unica,
  escrituras,
  borrados,
  consultas,
  leidas,
  escritas,
  nuevas,
  mal,
}: Extract<SucesoDeAlmacen, { tipo: 'tanda' }>): string {
  const hechas = [
    ...(escrituras === 0 ? [] : [unas(escrituras, 'escritura')]),
    ...(borrados === 0 ? [] : [unos(borrados, 'borrado')]),
    ...(consultas === 0 ? [] : [unas(consultas, 'consulta')]),
  ];
  const partes = [
    unica === null
      ? `Se atienden ${enumerar(hechas)}.`
      : `${ATENDIDA[unica.tipo]} ${unica.tipo === 'recorre' ? `las claves de la ${unica.clave} a la ${unica.hasta}` : `la clave ${unica.clave}`}.`,
  ];
  if (leidas > 0) partes.push(`Se ${leidas === 1 ? 'lee' : 'leen'} ${paginas(leidas)} del disco.`);
  if (escritas > 0) {
    partes.push(
      escritas === 1
        ? 'Sale de la memoria una página con cambios y hay que escribirla.'
        : `Salen de la memoria ${paginas(escritas)} con cambios y hay que escribirlas.`,
    );
  }
  if (nuevas > 0) {
    partes.push(`${nuevas === 1 ? 'Nace' : 'Nacen'} ${paginas(nuevas)} al partirse las llenas.`);
  }
  if (mal > 0) {
    partes.push(
      mal === 1
        ? 'Una respuesta está mal: no es lo último que se confirmó.'
        : `${numero(mal)} respuestas están mal: no son lo último que se confirmó.`,
    );
  }
  return partes.join(' ');
}

function contarEscritura(obra: ResumenDeObra): string {
  if (obra.causa === 'volcado') {
    const llena = obra.llena ? 'La memoria se ha llenado. ' : '';
    const van = `${obra.escrituras === 1 ? 'La escritura que hay en memoria va' : `Las ${cuantos(obra.escrituras, 'escritura')} que hay en memoria van`} en orden a un archivo nuevo`;
    return `${llena}${van}, ${lasTablas(obra.salen)}: ${bytes(obra.bytes)}.`;
  }
  const entran = `Se ${obra.entran.length === 1 ? 'reescribe' : 'funden'} ${lasTablas(obra.entran)}`;
  const tiradas =
    (obra.tiradas === 0
      ? ''
      : ` ${obra.tiradas === 1 ? 'Se queda' : 'Se quedan'} por el camino ${unas(obra.tiradas, 'escritura')} que ya no ${obra.tiradas === 1 ? 'valía' : 'valían'}.`) +
    (obra.lapidas === 0
      ? ''
      : ` ${obra.lapidas === 1 ? 'Se tira' : 'Se tiran'} ${unas(obra.lapidas, 'lápida')}.`);
  return obra.salen.length === 0
    ? `${entran} y no queda nada que guardar.${tiradas}`
    : `${entran} en ${lasTablas(obra.salen)}, del nivel ${obra.hasta}: ${bytes(obra.bytes)}.${tiradas}`;
}

function contarEstreno({ causa, hasta, entran, salen }: ResumenDeObra): string {
  if (causa === 'mudanza') {
    return `${mayuscula(lasTablas(entran))} no pisa a ninguna del nivel ${hasta}, así que baja sin volver a escribirla.`;
  }
  if (causa === 'volcado') {
    return `La lista de tablas que valen incluye ya ${lasTablas(salen)}. El registro se puede vaciar.`;
  }
  const entra = salen.length === 0 ? '' : ` ${salen.length === 1 ? 'Entra' : 'Entran'} ${lasTablas(salen)}.`;
  return `La lista de tablas que valen cambia de una vez.${entra} ${entran.length === 1 ? 'Sale' : 'Salen'} ${lasTablas(entran)}.`;
}

const mayuscula = (frase: string): string => frase.charAt(0).toUpperCase() + frase.slice(1);

const LOS_APUNTES = 6;

function sinLlegarAlRegistro(apuntes: readonly number[]): string {
  if (apuntes.length > LOS_APUNTES)
    return `${numero(apuntes.length)} apuntes que no habían llegado al registro`;
  return apuntes.length === 1
    ? `el apunte ${apuntes[0] ?? 0}, que no había llegado al registro`
    : `los apuntes ${enumerar(apuntes.map(String))}, que no habían llegado al registro`;
}

function contarCorte({
  aMedias,
  porDelante,
  enMemoria,
  sinApuntar,
  motor,
  sinContestar,
}: Extract<SucesoDeAlmacen, { tipo: 'se-va-la-luz' }>): string {
  const rota =
    aMedias === null ? '' : ` La página ${aMedias} se queda a medio escribir.${porqueSeApunta(porDelante)}`;
  const cliente =
    sinContestar === null ? '' : ` Nadie había contestado todavía a quien pidió ${queEs(sinContestar)}.`;
  const que =
    motor === 'arbol'
      ? `${paginas(enMemoria)} con cambios`
      : `${unas(enMemoria, 'escritura')} que no ${enMemoria === 1 ? 'está' : 'están'} en ninguna tabla de las que valen`;
  const cosas = [
    ...(enMemoria === 0 ? [] : [que]),
    ...(sinApuntar.length === 0 ? [] : [sinLlegarAlRegistro(sinApuntar)]),
  ];
  const memoria =
    cosas.length === 0
      ? ' En memoria no había nada que perder.'
      : ` Se borra la memoria, y con ella ${enumerar(cosas)}.`;
  return `Se va la luz.${rota}${memoria}${cliente}`;
}

const COMO_SE_REHACE = {
  aplicado: 'y se repite, porque la página no lo tenía',
  // Se decide solo por el número. Si el registro no va por delante de las páginas, el número puede engañar.
  'ya-estaba': 'y no se repite: por su número, la página ya lo lleva',
  'pagina-rota': 'y no se puede repetir: la página está rota',
} as const;

const NO_PROCEDE: Readonly<Record<MotivoDeRechazo, string>> = {
  'no-hay-luz': 'No hay luz. Primero hay que encender.',
  'ya-hay-luz': 'Ya está encendido.',
  'esta-ocupado': 'Hay algo a medias. Deja que termine.',
  'nada-que-guardar': 'No queda nada por hacer.',
  'no-se-escribe': 'Ahora no se está escribiendo ninguna página.',
  'clave-rara': 'La clave tiene que ser un número entero entre 0 y 9999.',
};

/** «la clave 12», o «una clave que no vale» si lo que se ha pedido no es un número. */
const cual = (clave: number): string =>
  Number.isFinite(clave) ? `la clave ${clave}` : 'una clave que no vale';

function pedido(operacion: Operacion): string {
  switch (operacion.tipo) {
    case 'pon':
      return `guardar ${cual(operacion.clave)}`;
    case 'borra':
      return `borrar ${cual(operacion.clave)}`;
    case 'lee':
      return `leer ${cual(operacion.clave)}`;
    case 'recorre':
      return Number.isFinite(operacion.clave) && Number.isFinite(operacion.hasta)
        ? `leer las claves de la ${operacion.clave} a la ${operacion.hasta}`
        : 'leer un tramo de claves que no vale';
  }
}

const losApuntes = (cantidad: number): string =>
  cantidad === 1 ? 'el apunte' : `los ${cuantos(cantidad, 'apunte')}`;

const seTira = (apuntes: number): string =>
  `${losApuntes(apuntes)} del registro se ${apuntes === 1 ? 'tira' : 'tiran'}`;
const SIN_APUNTES = 'En el registro no había nada.';

export function contar(suceso: SucesoDeAlmacen): string {
  switch (suceso.tipo) {
    case 'visita':
      return contarVisita(suceso);
    case 'cambia':
      return contarCambio(suceso);
    case 'confirma':
      return contarConfirmacion(suceso);
    case 'mira-memtable':
      return suceso.esta
        ? 'Entre las escrituras de la memoria hay algo de lo que se busca.'
        : `Entre las escrituras de la memoria no hay nada de lo que se busca${suceso.tablas === 0 ? ', y todavía no hay ninguna tabla' : '. Quedan las tablas, de la más nueva a la más antigua'}.`;
    case 'mira-tabla':
      return `Tabla ${suceso.tabla}, del nivel ${suceso.nivel}: ${MIRADAS[suceso.mirada]}.`;
    case 'responde':
      return contarRespuesta(suceso);
    case 'responde-tramo':
      return contarTramo(suceso);
    case 'tanda':
      return contarTanda(suceso);
    case 'escribe-pagina': {
      const { pagina, aMedias } = suceso.escrita;
      const como = aMedias ? 'se queda a medio escribir' : 'pasa entera al disco';
      return `La página ${pagina} ${como}.${porqueSeApunta(suceso.escrita.apuntes.length)}`;
    }
    case 'cierra-control':
      return `En memoria no queda ninguna página con cambios${suceso.apuntes === 0 ? `. ${SIN_APUNTES}` : `, así que ${seTira(suceso.apuntes)}.`}`;
    case 'controla':
      return `Punto de control: ${lasPaginas(suceso.paginas)} ${suceso.paginas.length === 1 ? 'pasa' : 'pasan'} al disco. ${suceso.apuntes === 0 ? SIN_APUNTES : `${mayuscula(seTira(suceso.apuntes))}.`}`;
    case 'escribe-tablas':
    case 'reordena':
      return contarEscritura(suceso.obra);
    case 'estrena':
      return contarEstreno(suceso.obra);
    case 'tira': {
      const { entran, salen } = suceso.obra;
      const una = entran.length === 1;
      const ellas = una ? 'ella' : 'ellas';
      const queda =
        salen.length === 0
          ? `De ${ellas} no ha quedado nada`
          : `Lo que quedaba de ${ellas} está en ${lasTablas(salen)}`;
      return `Se ${una ? 'borra' : 'borran'} ${lasTablas(entran)}. ${queda}.`;
    }
    case 'se-va-la-luz':
      return contarCorte(suceso);
    case 'vuelve-la-luz': {
      const sobran =
        suceso.sobran.length === 0
          ? ''
          : ` ${suceso.sobran.length === 1 ? 'Se borra' : 'Se borran'} ${lasTablas(suceso.sobran)}, que no ${suceso.sobran.length === 1 ? 'llegó' : 'llegaron'} a la lista de las que valen.`;
      return `Vuelve la luz.${sobran} ${suceso.apuntes === 0 ? 'El registro está vacío y no hay nada que rehacer.' : `En el registro hay ${unos(suceso.apuntes, 'apunte')}.`}`;
    }
    case 'rehace':
      return `Se lee el apunte ${suceso.lsn}, ${queEs(suceso.escritura)}, ${COMO_SE_REHACE[suceso.como]}.`;
    case 'recupera-memtable':
      return `Se ${suceso.apuntes === 1 ? 'lee' : 'leen'} ${losApuntes(suceso.apuntes)} del registro, y la memoria vuelve a tener lo que tenía.`;
    case 'pide':
      return `Un cliente quiere ${pedido(suceso.operacion)}.`;
    case 'no-procede':
      return NO_PROCEDE[suceso.motivo];
  }
}

/** Las piezas que cambian con cada suceso. */
function afectadas(suceso: SucesoDeAlmacen): readonly string[] {
  switch (suceso.tipo) {
    case 'visita':
      return suceso.acierto ? [] : [`marco-${suceso.pagina}`];
    case 'cambia':
      return suceso.cambiadas.map((id) => `marco-${id}`);
    case 'confirma':
      return suceso.memtable === null
        ? suceso.bytes === 0
          ? []
          : ['registro']
        : [`nueva-${suceso.escritura.clave}`];
    case 'escribe-pagina':
      return [`pagina-${suceso.escrita.pagina}`, 'cuentas'];
    case 'cierra-control':
      return suceso.apuntes === 0 ? [] : ['registro'];
    case 'controla':
      return [...suceso.paginas.map((id) => `pagina-${id}`), 'cuentas'];
    case 'escribe-tablas':
    case 'estrena':
    case 'reordena':
      return suceso.obra.salen.map((id) => `tabla-${id}`);
    case 'mira-memtable':
    case 'mira-tabla':
    case 'responde':
    case 'responde-tramo':
    case 'tanda':
    case 'tira':
    case 'se-va-la-luz':
    case 'vuelve-la-luz':
    case 'rehace':
    case 'recupera-memtable':
    case 'pide':
    case 'no-procede':
      return [];
  }
}

export function narrarSuceso(suceso: SucesoDeAlmacen): Narracion {
  const piezas = afectadas(suceso);
  return { texto: contar(suceso), ...(piezas.length === 0 ? {} : { piezas }) };
}

const sinPunto = (frase: string): string => frase.replace(/[.:].*$/su, '');

/** Lo que haría cada acción, en pocas palabras y sin punto. */
export function describirAccion(
  accion: AccionDeAlmacen,
  estado: EstadoDeAlmacen,
  reducir: (estado: EstadoDeAlmacen, accion: AccionDeAlmacen) => Transicion<EstadoDeAlmacen, SucesoDeAlmacen>,
): string {
  switch (accion.tipo) {
    case 'seguir': {
      const [primero] = reducir(estado, accion).sucesos;
      return primero === undefined || primero.tipo === 'no-procede'
        ? 'Sigue la escena'
        : sinPunto(contar(primero));
    }
    case 'pedir':
      return `Un cliente quiere ${pedido(accion.operacion)}`;
    case 'cortar-la-luz':
      return accion.aMedias ? 'Se va la luz a mitad de escribir una página' : 'Se va la luz';
    case 'encender':
      return 'Vuelve la luz';
    case 'escribir-pagina':
      return Number.isFinite(accion.pagina)
        ? `La página ${accion.pagina} pasa al disco ya`
        : 'Una página que no existe pasa al disco';
    case 'poner-al-dia':
      return estado.datos.clase === 'arbol'
        ? 'Las páginas con cambios pasan al disco'
        : 'Lo que hay en memoria pasa a una tabla';
  }
}
