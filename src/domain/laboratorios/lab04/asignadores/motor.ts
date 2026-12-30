/**
 * Motor de la mesa `asignadores`: un programa que pide y libera memoria, y uno o varios asignadores que lo
 * atienden, cada uno en su propio terreno. Se puede avanzar petición a petición o movimiento a movimiento,
 * y el lector puede meter sus propias peticiones en cualquier momento.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type {
  Invariante,
  Motor,
  Narracion,
  PiezaViva,
  Transicion,
} from '#dominio/laboratorios/nucleo/motor.ts';
import { cantidad, numero } from '../comun/textos.ts';
import {
  alineacionDe,
  cambiar,
  crear,
  devolverPaginas,
  entregados,
  liberar,
  liberarTodo,
  mayorPeticion,
  pedir,
  trozosDe,
} from './asignadores.ts';
import type { EleccionDeAsignador, EstadoDeAsignador } from './asignadores.ts';
import { finDelMonton } from './glibc.ts';
import { contarHecho } from './narrar.ts';
import { cubren, medir } from './terreno.ts';
import type { Hecho, IdDeBloque, Movimiento, Peticion } from './terreno.ts';
import { clavesDe, examinarPieza, idDeOrden, nombreDe, piezasDePuesto } from './piezas.ts';

/** Una línea del programa. */
export type Orden =
  | ({ readonly tipo: 'pedir' } & Peticion)
  | { readonly tipo: 'liberar'; readonly id: IdDeBloque }
  | { readonly tipo: 'liberar-todo' }
  /** `realloc`. */
  | { readonly tipo: 'cambiar'; readonly id: IdDeBloque; readonly bytes: number }
  /** `malloc_trim(0)`. */
  | { readonly tipo: 'devolver-paginas' };

/** Una orden con su número, que no cambia aunque el lector meta otras delante. */
export type Linea = Orden & { readonly numero: number };

export interface ConfiguracionDeAsignadores {
  /** Bytes que tiene cada asignador para repartir. El de glibc no lo usa: se los pide al sistema. */
  readonly terreno: number;
  readonly asignadores: readonly [EleccionDeAsignador, ...EleccionDeAsignador[]];
  readonly ordenes: readonly Orden[];
  /** Hasta dónde llega cada paso: un movimiento del asignador o la petición entera. */
  readonly detalle: 'movimiento' | 'peticion';
  /** Cuántas de las primeras órdenes están ya atendidas cuando empieza la historia. */
  readonly yaHechas?: number;
}

/** Un asignador con su terreno y lo que lleva hecho. */
export interface Puesto {
  readonly asignador: EstadoDeAsignador;
  /** Lo que todavía le falta por hacer para atender la petición en curso. */
  readonly pendientes: readonly Movimiento<EstadoDeAsignador>[];
  readonly ultimo: Hecho | null;
  readonly miradas: { readonly estaVez: number; readonly total: number };
  /** El byte más lejano al que ha llegado un bloque: cuánto terreno ha hecho falta hasta ahora. */
  readonly cumbre: number;
  /** Peticiones que no pudo atender. */
  readonly sinAtender: readonly IdDeBloque[];
}

export interface EstadoDeAsignadores {
  readonly puestos: readonly Puesto[];
  /** Cuántas órdenes se han empezado ya: la siguiente es `ordenes[empezadas]`. */
  readonly empezadas: number;
  readonly ordenes: readonly Linea[];
  readonly detalle: 'movimiento' | 'peticion';
  readonly terreno: number;
}

export type AccionDeAsignadores =
  /** Un paso más, de los que diga la escena: un movimiento o una petición. */
  | { readonly tipo: 'avanzar' }
  /** La petición entera, o lo que quede de ella. */
  | { readonly tipo: 'terminar' }
  /** Pide un bloque nuevo; el nombre se lo pone la mesa. */
  | { readonly tipo: 'pedir'; readonly bytes: number; readonly objeto?: string }
  | { readonly tipo: 'liberar'; readonly id: IdDeBloque }
  | { readonly tipo: 'liberar-todo' }
  | { readonly tipo: 'cambiar'; readonly id: IdDeBloque; readonly bytes: number }
  | { readonly tipo: 'devolver-paginas' };

export type SucesoDeAsignadores =
  | {
      readonly tipo: 'orden';
      readonly orden: Orden;
      readonly piezas: readonly IdPieza[];
    }
  | {
      readonly tipo: 'hecho';
      /** Cómo se llama el asignador; `null` si es el único y no hace falta decirlo. */
      readonly quien: string | null;
      readonly hecho: Hecho;
      readonly piezas: readonly IdPieza[];
    }
  | { readonly tipo: 'no-procede'; readonly porque: MotivoDeRechazo };

export type MotivoDeRechazo =
  | { readonly tipo: 'terminado' }
  | { readonly tipo: 'tamano'; readonly maximo: number }
  | { readonly tipo: 'desconocido'; readonly id: IdDeBloque }
  | { readonly tipo: 'nada-vivo' }
  | { readonly tipo: 'solo-glibc' };

/** Lo más grande que puede pedir el lector cuando el terreno no tiene un tamaño fijo. */
const TOPE_EN_GLIBC = 64 * 2 ** 20;

const enCurso = ({ puestos }: EstadoDeAsignadores): boolean =>
  puestos.some(({ pendientes }) => pendientes.length > 0);

/** Cuántas órdenes se han atendido enteras. */
export const atendidas = (estado: EstadoDeAsignadores): number =>
  estado.empezadas - (enCurso(estado) ? 1 : 0);

/** Los bloques que el programa ha pedido y no ha liberado, los haya conseguido o no. */
export function vivos({ ordenes, empezadas }: EstadoDeAsignadores): readonly IdDeBloque[] {
  let lista: readonly IdDeBloque[] = [];
  for (const orden of ordenes.slice(0, empezadas)) {
    if (orden.tipo === 'pedir') lista = [...lista, orden.id];
    else if (orden.tipo === 'liberar') lista = lista.filter((id) => id !== orden.id);
    else if (orden.tipo === 'liberar-todo') lista = [];
  }
  return lista;
}

function iniciar(configuracion: ConfiguracionDeAsignadores): EstadoDeAsignadores {
  const { terreno, asignadores, ordenes, detalle, yaHechas = 0 } = configuracion;
  let estado: EstadoDeAsignadores = {
    puestos: asignadores.map((eleccion) => ({
      asignador: crear(eleccion, terreno),
      pendientes: [],
      ultimo: null,
      miradas: { estaVez: 0, total: 0 },
      cumbre: 0,
      sinAtender: [],
    })),
    empezadas: 0,
    ordenes: ordenes.map((orden, indice) => ({ ...orden, numero: indice + 1 })),
    detalle,
    terreno,
  };
  for (let hechas = 0; hechas < yaHechas; hechas += 1) ({ estado } = avanzar(estado, 'peticion'));
  return estado;
}

type Movimientos = readonly Movimiento<EstadoDeAsignador>[];

/** Todo lo que hará un asignador para atender una orden. */
function planear({ asignador, sinAtender }: Puesto, orden: Orden): Movimientos {
  if ((orden.tipo === 'liberar' || orden.tipo === 'cambiar') && sinAtender.includes(orden.id)) {
    return [{ estado: asignador, hecho: { tipo: 'no-lo-tiene', id: orden.id, porque: 'no-cupo' } }];
  }
  switch (orden.tipo) {
    case 'pedir':
      return pedir(asignador, orden);
    case 'liberar':
      return liberar(asignador, orden.id);
    case 'cambiar':
      return cambiar(asignador, orden);
    case 'devolver-paginas':
      return devolverPaginas(asignador);
    case 'liberar-todo':
      return liberarTodo(asignador);
  }
}

/** Empieza a atender la siguiente orden: cada asignador calcula sus movimientos y todavía no hace ninguno. */
const empezar = (estado: EstadoDeAsignadores, orden: Orden): EstadoDeAsignadores => ({
  ...estado,
  empezadas: estado.empezadas + 1,
  puestos: estado.puestos.map((puesto) => ({ ...puesto, pendientes: planear(puesto, orden) })),
});

/** Un asignador hace el primero de sus movimientos pendientes; `esNueva`, si es el primero de la petición. */
function mover(puesto: Puesto, esNueva: boolean): Puesto {
  const [movimiento, ...pendientes] = puesto.pendientes;
  if (movimiento === undefined) return puesto;
  const { hecho, estado } = movimiento;
  const { miradas, cumbre, sinAtender } = puesto;
  const mira = hecho.tipo === 'mira' || hecho.tipo === 'clasifica' ? 1 : 0;
  return {
    asignador: estado,
    pendientes,
    ultimo: hecho,
    miradas: { estaVez: (esNueva ? 0 : miradas.estaVez) + mira, total: miradas.total + mira },
    cumbre:
      hecho.tipo === 'entrega' || hecho.tipo === 'en-su-sitio'
        ? Math.max(cumbre, hecho.desde + hecho.bytes)
        : cumbre,
    sinAtender: hecho.tipo === 'no-cabe' ? [...sinAtender, hecho.id] : sinAtender,
  };
}

const conPuesto = (estado: EstadoDeAsignadores, indice: number, puesto: Puesto): EstadoDeAsignadores => ({
  ...estado,
  puestos: estado.puestos.with(indice, puesto),
});

type Fichas = ReadonlyMap<IdPieza, PiezaViva>;

/** Dos fichas que se leen igual y no tienen nada más que comparar. */
function sonIguales(una: PiezaViva, otra: PiezaViva): boolean {
  const sencilla = una.cifras === undefined && una.relaciones.length === 0 && otra.relaciones.length === 0;
  const mismasPartes =
    una.partes.length === otra.partes.length &&
    una.partes.every((parte, lugar) => parte === otra.partes[lugar]);
  return (
    sencilla &&
    mismasPartes &&
    una.valor === otra.valor &&
    una.nombre === otra.nombre &&
    una.padre === otra.padre
  );
}

/** Las piezas que no están igual en los dos momentos, contando las que aparecen y las que desaparecen. */
function distintas(antes: Fichas, ahora: Fichas): readonly IdPieza[] {
  const cambiadas = [...ahora].flatMap(([id, ficha]) => {
    const previa = antes.get(id);
    if (previa === undefined) return [id];
    return !sonIguales(previa, ficha) && haCambiado(previa, ficha) ? [id] : [];
  });
  return [...cambiadas, ...[...antes.keys()].filter((id) => !ahora.has(id))];
}

/** Con varios asignadores a la vez solo se cuenta en qué acaba cada uno, no cómo busca. */
const INTERMEDIOS: ReadonlySet<Hecho['tipo']> = new Set<Hecho['tipo']>([
  'redondea',
  'mira',
  'sin-orden',
  'elige-cache',
  'no-funde',
  'clasifica',
  'pareja-ocupada',
  'parte',
  'a-una-lista',
  'funde',
  'junta',
]);

/** Avanza un asignador y cuenta lo que hace. */
function avanzarPuesto(
  inicial: EstadoDeAsignadores,
  indice: number,
  { hasta, esNueva }: { readonly hasta: 'movimiento' | 'peticion'; readonly esNueva: boolean },
): Transicion<EstadoDeAsignadores, SucesoDeAsignadores> {
  const clave = clavesDe(inicial)[indice] ?? '';
  const fichas = (estado: EstadoDeAsignadores): Fichas => piezasDePuesto(estado, indice, clave);
  const varios = inicial.puestos.length > 1;
  const quien = varios ? nombreDe(inicial, indice) : null;
  const contados: { readonly hecho: Hecho; readonly estado: EstadoDeAsignadores }[] = [];
  let estado = inicial;
  let puesto = estado.puestos[indice];
  while (puesto !== undefined && puesto.pendientes.length > 0) {
    puesto = mover(puesto, esNueva && puesto === inicial.puestos[indice]);
    estado = conPuesto(estado, indice, puesto);
    const { ultimo } = puesto;
    if (ultimo !== null) {
      const seCuenta = !(varios && INTERMEDIOS.has(ultimo.tipo));
      const elUnico = puesto.pendientes.length === 0 && contados.length === 0;
      if (seCuenta || elUnico || hasta === 'movimiento') contados.push({ hecho: ultimo, estado });
    }
    if (hasta === 'movimiento') break;
  }
  const sucesos = contados.map(({ hecho, estado: suyo }, lugar): SucesoDeAsignadores => {
    const antes = contados[lugar - 1]?.estado ?? inicial;
    const ahora = lugar === contados.length - 1 ? estado : suyo;
    return { tipo: 'hecho', quien, hecho, piezas: distintas(fichas(antes), fichas(ahora)) };
  });
  return { estado, sucesos };
}

function avanzar(
  inicial: EstadoDeAsignadores,
  hasta: 'movimiento' | 'peticion',
): Transicion<EstadoDeAsignadores, SucesoDeAsignadores> {
  const sucesos: SucesoDeAsignadores[] = [];
  const esNueva = !enCurso(inicial);
  let estado = inicial;
  if (esNueva) {
    const orden = inicial.ordenes[inicial.empezadas];
    if (orden === undefined) {
      return { estado: inicial, sucesos: [{ tipo: 'no-procede', porque: { tipo: 'terminado' } }] };
    }
    estado = empezar(inicial, orden);
    sucesos.push({
      tipo: 'orden',
      orden,
      piezas: [],
    });
  }
  for (const indice of estado.puestos.keys()) {
    const paso = avanzarPuesto(estado, indice, { hasta, esNueva });
    ({ estado } = paso);
    sucesos.push(...paso.sucesos);
  }
  return { estado, sucesos };
}

/** Las piezas del programa que cambian al pasar de un estado a otro: él mismo y las órdenes que avanzan. */
function delPrograma(antes: EstadoDeAsignadores, ahora: EstadoDeAsignadores): readonly IdPieza[] {
  const tocadas = ahora.ordenes.slice(Math.max(0, antes.empezadas - 1), ahora.empezadas);
  return ['programa', ...tocadas.map(idDeOrden)].filter((id) =>
    haCambiado(examinarPieza(antes, id), examinarPieza(ahora, id)),
  );
}

const LETRAS = Array.from({ length: 26 }, (_, indice) => String.fromCodePoint(97 + indice));

/** El primer nombre que no se ha usado: `a`, `b`… `z`, `a2`, `b2`… */
export function nombreLibre({ ordenes }: EstadoDeAsignadores): IdDeBloque {
  const usados = new Set(ordenes.flatMap((orden) => (orden.tipo === 'pedir' ? [orden.id] : [])));
  for (let vuelta = 1; ; vuelta += 1) {
    const libre = LETRAS.map((letra) => (vuelta === 1 ? letra : `${letra}${vuelta}`)).find(
      (nombre) => !usados.has(nombre),
    );
    if (libre !== undefined) return libre;
  }
}

const esGlibc = ({ puestos }: EstadoDeAsignadores): boolean =>
  puestos.some(({ asignador }) => asignador.clase === 'glibc');

const topeDe = (estado: EstadoDeAsignadores): number => (esGlibc(estado) ? TOPE_EN_GLIBC : estado.terreno);

/** La orden que quiere dar el lector, o por qué no se puede. */
function ordenDelLector(
  estado: EstadoDeAsignadores,
  accion: Exclude<AccionDeAsignadores, { tipo: 'avanzar' | 'terminar' }>,
): Orden | MotivoDeRechazo {
  if (accion.tipo === 'pedir' || accion.tipo === 'cambiar') {
    const maximo = topeDe(estado);
    const vale = Number.isSafeInteger(accion.bytes) && accion.bytes >= 1 && accion.bytes <= maximo;
    if (!vale) return { tipo: 'tamano', maximo };
  }
  if (accion.tipo === 'pedir') {
    const { bytes, objeto } = accion;
    return {
      tipo: 'pedir',
      id: nombreLibre(estado),
      bytes,
      ...(objeto === undefined ? {} : { objeto }),
    };
  }
  if (accion.tipo === 'devolver-paginas') return esGlibc(estado) ? accion : { tipo: 'solo-glibc' };
  const suyos = vivos(estado);
  if (accion.tipo === 'liberar-todo') return suyos.length > 0 ? accion : { tipo: 'nada-vivo' };
  return suyos.includes(accion.id) ? accion : { tipo: 'desconocido', id: accion.id };
}

const esMotivo = (uno: Orden | MotivoDeRechazo): uno is MotivoDeRechazo =>
  ['terminado', 'tamano', 'desconocido', 'nada-vivo', 'solo-glibc'].includes(uno.tipo);

function aplicar(
  estado: EstadoDeAsignadores,
  accion: AccionDeAsignadores,
): Transicion<EstadoDeAsignadores, SucesoDeAsignadores> {
  if (accion.tipo === 'avanzar') return avanzar(estado, estado.detalle);
  if (accion.tipo === 'terminar') return avanzar(estado, 'peticion');
  const orden = ordenDelLector(estado, accion);
  if (esMotivo(orden)) return { estado, sucesos: [{ tipo: 'no-procede', porque: orden }] };
  // Lo que estuviera a medias se termina antes de atender al lector.
  const terminado = enCurso(estado) ? avanzar(estado, 'peticion') : { estado, sucesos: [] };
  const { empezadas, ordenes, detalle } = terminado.estado;
  const conOrden = {
    ...terminado.estado,
    ordenes: ordenes.toSpliced(empezadas, 0, { ...orden, numero: ordenes.length + 1 }),
  };
  const paso = avanzar(conOrden, detalle);
  return { estado: paso.estado, sucesos: [...terminado.sucesos, ...paso.sucesos] };
}

/**
 * Aplica la acción, dice qué ha cambiado en el programa y deja de citar las piezas que solo han existido
 * entre dos movimientos.
 */
function reducir(
  inicial: EstadoDeAsignadores,
  accion: AccionDeAsignadores,
): Transicion<EstadoDeAsignadores, SucesoDeAsignadores> {
  const { estado, sucesos } = aplicar(inicial, accion);
  const existe = (id: IdPieza): boolean =>
    examinarPieza(inicial, id) !== null || examinarPieza(estado, id) !== null;
  const suyas = delPrograma(inicial, estado);
  return {
    estado,
    sucesos: sucesos.map((suceso, lugar) =>
      suceso.tipo === 'no-procede'
        ? suceso
        : { ...suceso, piezas: [...(lugar === 0 ? suyas : []), ...suceso.piezas.filter(existe)] },
    ),
  };
}

export function contarOrden(orden: Orden): string {
  switch (orden.tipo) {
    case 'pedir': {
      const que = orden.objeto === undefined ? '' : `, un objeto \`${orden.objeto}\``;
      return `El programa pide ${cantidad(orden.bytes, 'byte', 'bytes')} para \`${orden.id}\`${que}`;
    }
    case 'liberar':
      return `El programa libera \`${orden.id}\``;
    case 'liberar-todo':
      return 'El programa libera todo lo que tenía';
    case 'cambiar':
      return `El programa quiere que \`${orden.id}\` mida ${cantidad(orden.bytes, 'byte', 'bytes')}`;
    case 'devolver-paginas':
      return 'El programa llama a `malloc_trim`';
  }
}

/** Qué va a hacer un movimiento, antes de hacerlo y sin decir en qué acaba. */
const VA_A: Readonly<Record<Hecho['tipo'], string>> = {
  redondea: 'Calcular cuánto hace falta',
  mira: 'Mirar un hueco',
  parte: 'Decidir qué hacer con lo que sobra',
  entrega: 'Entregar el bloque',
  'no-cabe': 'Contestar al programa',
  suelta: 'Marcar el bloque como libre',
  funde: 'Mirar si se puede juntar con un vecino',
  'no-funde': 'Mirar si se puede juntar con un vecino',
  junta: 'Mirar si su pareja está libre',
  'pareja-ocupada': 'Mirar si su pareja está libre',
  'sin-orden': 'Buscar un hueco de ese tamaño',
  muere: 'Marcar el bloque como libre',
  rebobina: 'Vaciar la arena',
  'elige-cache': 'Elegir la caché',
  'trae-slab': 'Buscar un objeto libre',
  cosecha: 'Buscar una página',
  'no-lo-tiene': 'Buscar el bloque',
  'sin-realloc': 'Cambiar el tamaño',
  'prepara-cache': 'Preparar la caché del hilo',
  'de-la-cache': 'Mirar en la caché del hilo',
  'a-la-cache': 'Guardar el trozo en la caché del hilo',
  clasifica: 'Mirar un hueco sin ordenar',
  'a-una-lista': 'Apuntar el hueco en una lista',
  'corta-la-cima': 'Recurrir a la cima',
  'funde-con-la-cima': 'Mirar si se puede juntar con un vecino',
  crece: 'Mirar si cabe en la cima',
  encoge: 'Mirar si sobra cima',
  'crece-por-error': 'Mirar si sobra cima',
  proyecta: 'Hablar con el sistema operativo',
  'quita-proyeccion': 'Hablar con el sistema operativo',
  remapea: 'Hablar con el sistema operativo',
  'en-su-sitio': 'Mirar si puede crecer donde está',
  copia: 'Copiar los datos',
  'olvida-paginas': 'Repasar los huecos',
  'nada-que-devolver': 'Repasar los huecos',
};

function describir(accion: AccionDeAsignadores, estado: EstadoDeAsignadores): string {
  if (accion.tipo === 'avanzar' || accion.tipo === 'terminar') {
    const [pendiente] = estado.puestos.flatMap(({ pendientes }) => pendientes);
    if (pendiente !== undefined) {
      return accion.tipo === 'avanzar' && estado.detalle === 'movimiento'
        ? VA_A[pendiente.hecho.tipo]
        : 'Terminar esta petición';
    }
    const orden = estado.ordenes[estado.empezadas];
    return orden === undefined ? 'El programa ha terminado' : contarOrden(orden);
  }
  const orden = ordenDelLector(estado, accion);
  return esMotivo(orden) ? rotuloDeRechazo(orden) : contarOrden(orden);
}

function rotuloDeRechazo(porque: MotivoDeRechazo): string {
  switch (porque.tipo) {
    case 'terminado':
      return 'El programa ha terminado';
    case 'tamano':
      return `Solo se puede pedir entre 1 y ${numero(porque.maximo)} bytes`;
    case 'desconocido':
      return `El programa no tiene ningún bloque \`${porque.id}\``;
    case 'nada-vivo':
      return 'El programa no tiene ningún bloque que liberar';
    case 'solo-glibc':
      return 'Este terreno no es de ningún sistema operativo al que entregarle páginas';
  }
}

function narrar(suceso: SucesoDeAsignadores): Narracion {
  switch (suceso.tipo) {
    case 'no-procede':
      return { texto: `${rotuloDeRechazo(suceso.porque)}.`, piezas: [] };
    case 'orden':
      return { texto: `${contarOrden(suceso.orden)}.`, piezas: suceso.piezas };
    case 'hecho': {
      const texto = contarHecho(suceso.hecho);
      return {
        texto:
          suceso.quien === null
            ? texto
            : `${suceso.quien}: ${texto.replace(/^[A-ZÁÉÍÓÚ]/u, (letra) => letra.toLowerCase())}`,
        categoria: 'implementacion',
        piezas: suceso.piezas,
      };
    }
  }
}

const siguiente = (estado: EstadoDeAsignadores): AccionDeAsignadores | null =>
  enCurso(estado) || estado.empezadas < estado.ordenes.length ? { tipo: 'avanzar' } : null;

const terrenoDe = ({ asignador }: Puesto): number =>
  asignador.clase === 'glibc' ? finDelMonton(asignador) : asignador.terreno;

const sinJuntar = ({ asignador }: Puesto): boolean => asignador.clase === 'lista' && !asignador.fusion;

/** Dos huecos seguidos que se podrían haber juntado. */
function hayVecinosLibres({ asignador }: Puesto): boolean {
  if (asignador.clase !== 'lista' && asignador.clase !== 'glibc') return false;
  const libres = trozosDe(asignador).map((trozo) => trozo.clase === 'hueco' && trozo.guardado !== 'cache');
  return libres.some((libre, indice) => libre && libres[indice + 1] === true);
}

const invariantes: readonly Invariante<EstadoDeAsignadores>[] = [
  {
    nombre: 'Los bloques, los huecos y lo perdido llenan el terreno sin pisarse',
    seCumple: ({ puestos, terreno }) =>
      puestos.every(
        (puesto) =>
          cubren(trozosDe(puesto.asignador), terrenoDe(puesto)) &&
          (puesto.asignador.clase === 'glibc' || terrenoDe(puesto) === terreno),
      ),
  },
  {
    nombre: 'Cada bloque está alineado y tiene sitio para lo que pidió el programa',
    seCumple: ({ puestos }) =>
      puestos.every(({ asignador }) =>
        trozosDe(asignador).every(
          (trozo) =>
            trozo.clase !== 'bloque' ||
            ((trozo.desde + trozo.cabecera) % alineacionDe(asignador) === 0 &&
              trozo.pedidos > 0 &&
              trozo.pedidos + trozo.cabecera <= trozo.bytes),
        ),
      ),
  },
  {
    nombre: 'Cada bloque que el programa tiene está entregado una vez, o se le dijo que no cabía',
    seCumple: (estado) =>
      enCurso(estado) ||
      estado.puestos.every(({ asignador, sinAtender }) => {
        const suyos = entregados(asignador);
        const esperados = vivos(estado).filter((id) => !sinAtender.includes(id));
        return suyos.length === esperados.length && esperados.every((id) => suyos.includes(id));
      }),
  },
  {
    nombre: 'Al terminar una petición no quedan dos huecos seguidos sin juntar',
    exigible: ({ puestos }) => !puestos.some(sinJuntar),
    seCumple: (estado) => enCurso(estado) || !estado.puestos.some(hayVecinosLibres),
  },
];

export const motorDeAsignadores: Motor<
  ConfiguracionDeAsignadores,
  EstadoDeAsignadores,
  AccionDeAsignadores,
  SucesoDeAsignadores
> = {
  id: 'lab04/asignadores',
  iniciar,
  reducir,
  siguiente,
  describir,
  reloj: {
    momento: atendidas,
    describir: (momento) => (momento === 0 ? 'antes de empezar' : `petición ${numero(momento)}`),
  },
  narrar,
  piezas: (estado) => ['programa', ...clavesDe(estado)],
  examinar: (estado, id): PiezaViva | null => examinarPieza(estado, id),
  invariantes,
};

/** Cuánto hay de cada cosa en un puesto. */
export const medidasDe = ({ asignador }: Puesto): ReturnType<typeof medir> =>
  medir(trozosDe(asignador), mayorPeticion(asignador));
