/**
 * Qué pasa en cada caso, paso a paso, en los tres ordenadores.
 *
 * Un caso es una lista de cambios, y lo que un paso no dice sigue como estaba. Aquí no hay medidas ni materiales: eso está
 * en `montaje.ts`, que dibuja cualquiera de estos estados.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';

export interface Mono {
  /** Por dónde va la petición. */
  readonly va: 'programa' | 'otro' | 'nucleo' | 'archivos' | 'memoria' | 'controlador' | 'disco';
  /** Los hilos por los que ya ha pasado. */
  readonly hilos: readonly ('entra' | 'mira' | 'llama' | 'ordena')[];
  /** Quién tiene el procesador. */
  readonly corre: 'tuyo' | 'otro';
  /** A qué dirección apunta lo que está ejecutando tu programa. */
  readonly apunta: 'nada' | 'cuarta' | 'disco';
  /** Si el otro programa ha tocado una casilla vacía. */
  readonly apuntaElOtro: boolean;
  /** Si ya se sabe qué bloque hace falta. */
  readonly pedido: boolean;
  readonly leyendo: boolean;
  /** El bloque entero, guardado en la memoria del núcleo. */
  readonly copia: boolean;
  /** Los 100 bytes, en una página de tu programa. */
  readonly trozo: boolean;
  readonly negado: boolean;
  readonly cerrado: boolean;
  /** La única página sin dueño. */
  readonly libre: 'libre' | 'a-cero' | 'tuya';
  /** La primera de las tuyas. */
  readonly primera: 'tuya' | 'elegida' | 'del-otro';
  /** Si lo que había en ella está ya en el disco. */
  readonly guardada: boolean;
  readonly paquete: 'no' | 'red' | 'memoria' | 'programa';
  readonly averia: 0 | 1 | 2;
}

export const MENSAJES = ['mensaje-1', 'mensaje-2', 'aviso', 'mensaje-3', 'mensaje-4'] as const;
export type Mensaje = (typeof MENSAJES)[number];
/** Los que faltan en la lista no se han mandado todavía. */
type Sobres = Readonly<Partial<Record<Mensaje, 'dentro' | 'entregado'>>>;

export interface Micro {
  readonly va:
    'programa' | 'archivos' | 'controlador' | 'paginador' | 'mensajes' | 'nucleo' | 'espacios' | 'disco';
  readonly corre: 'programa' | 'archivos' | 'controlador' | 'paginador' | 'nadie';
  readonly sobres: Sobres;
  /** El mensaje de un fallo de página, que escribe el núcleo. */
  readonly falta: 'no' | 'dentro' | 'entregado';
  readonly apunta: 'nada' | 'cuarta' | 'otro' | 'vuelta';
  readonly pedido: boolean;
  /** Si el disco tiene ya la orden de leer. */
  readonly orden: boolean;
  readonly leyendo: boolean;
  /** Dónde ha dejado el disco el bloque. */
  readonly copia: 'no' | 'controlador' | 'archivos' | 'volando' | 'ajena' | 'parada';
  readonly trozo: boolean;
  readonly prestada: 'no' | 'elegida' | 'puesta';
  /** Las veces que se ha entrado en el núcleo o salido de él, y las que se ha copiado el mensaje. */
  readonly cuenta: readonly [cruces: number, copias: number] | null;
  /** Si el servidor de archivos espera dentro del núcleo a que alguien le mande algo. */
  readonly espera: boolean;
  readonly archivos: 'bien' | 'roto' | 'fuera';
  readonly controlador: 'bien' | 'roto' | 'fuera' | 'nuevo';
  readonly negado: boolean;
  readonly cerrado: boolean;
  /** La pared que mira a qué memoria escribe el disco. */
  readonly pared: boolean;
}

export interface Exo {
  readonly va: 'programa' | 'archivos' | 'memoria' | 'nucleo' | 'comprobar' | 'duenos' | 'retirar' | 'disco';
  readonly hilos: readonly ('pide' | 'mira' | 'lee' | 'devuelve' | 'pide-pagina' | 'reclama')[];
  readonly corre: 'tuyo' | 'otro';
  readonly apunta: boolean;
  readonly apuntaElOtro: boolean;
  /** El bloque del que se habla, y los que llevan su número a la vista. */
  readonly bloque: number;
  readonly numeros: readonly number[];
  readonly levantada: boolean;
  readonly negado: boolean;
  readonly leyendo: boolean;
  readonly copia: boolean;
  readonly trozo: boolean;
  /** Si el dueño del bloque 3 ha dejado que lo leas. */
  readonly permiso: boolean;
  /** Si el bloque 7, que estaba libre, ya es tuyo. */
  readonly septimo: boolean;
  /** La página 5: sin dueño, apuntada a tu nombre o ya en tu mapa. */
  readonly quinta: 'libre' | 'apuntada' | 'puesta';
  readonly segunda: 'tuya' | 'elegida' | 'libre' | 'del-otro';
  readonly guardada: boolean;
  /** Si se ha dado un plazo, y si se ha dejado apuntado qué página falta. */
  readonly plazo: boolean;
  readonly nota: boolean;
  readonly averia: 0 | 1 | 2;
}

export interface Estado {
  readonly mono: Mono;
  readonly micro: Micro;
  readonly exo: Exo;
  readonly recorrido: string | null;
  readonly paso: number;
}

/** Los tres programas están a punto de pedir lo mismo. */
export const REPOSO: Estado = {
  mono: {
    va: 'programa',
    hilos: [],
    corre: 'tuyo',
    apunta: 'nada',
    apuntaElOtro: false,
    pedido: false,
    leyendo: false,
    copia: false,
    trozo: false,
    negado: false,
    cerrado: false,
    libre: 'libre',
    primera: 'tuya',
    guardada: false,
    paquete: 'no',
    averia: 0,
  },
  micro: {
    va: 'programa',
    corre: 'programa',
    sobres: {},
    falta: 'no',
    apunta: 'nada',
    pedido: false,
    orden: false,
    leyendo: false,
    copia: 'no',
    trozo: false,
    prestada: 'no',
    cuenta: null,
    espera: false,
    archivos: 'bien',
    controlador: 'bien',
    negado: false,
    cerrado: false,
    pared: false,
  },
  exo: {
    va: 'programa',
    hilos: [],
    corre: 'tuyo',
    apunta: false,
    apuntaElOtro: false,
    bloque: 1,
    numeros: [],
    levantada: false,
    negado: false,
    leyendo: false,
    copia: false,
    trozo: false,
    permiso: false,
    septimo: false,
    quinta: 'libre',
    segunda: 'tuya',
    guardada: false,
    plazo: false,
    nota: false,
    averia: 0,
  },
  recorrido: null,
  paso: 0,
};

/** Los primeros mensajes de una lectura, ya entregados. */
const entregados = (cuantos: number): Sobres =>
  Object.fromEntries(MENSAJES.slice(0, cuantos).map((id) => [id, 'entregado']));
/** Los mismos, con el último todavía en el núcleo. */
const mandando = (cuantos: number): Sobres => ({
  ...entregados(cuantos - 1),
  ...Object.fromEntries(MENSAJES.slice(cuantos - 1, cuantos).map((id) => [id, 'dentro'])),
});

interface Cambio {
  readonly mono?: Partial<Mono>;
  readonly micro?: Partial<Micro>;
  readonly exo?: Partial<Exo>;
}
const enMono = (...pasos: readonly Partial<Mono>[]): readonly Cambio[] => pasos.map((mono) => ({ mono }));
const enMicro = (...pasos: readonly Partial<Micro>[]): readonly Cambio[] => pasos.map((micro) => ({ micro }));
const enExo = (...pasos: readonly Partial<Exo>[]): readonly Cambio[] => pasos.map((exo) => ({ exo }));

/** Con la página 5 ya tuya no queda ninguna libre, que es cuando hay que retirar. */
const SIN_LIBRES: Partial<Exo> = { quinta: 'puesta', apuntaElOtro: true };

const CASOS = {
  'leer-en-el-monolitico': enMono(
    {},
    { va: 'archivos', hilos: ['entra'], pedido: true },
    { va: 'memoria', hilos: ['entra', 'mira'] },
    { va: 'controlador', hilos: ['entra', 'mira', 'llama'] },
    {
      va: 'disco',
      hilos: ['entra', 'mira', 'llama', 'ordena'],
      leyendo: true,
      copia: true,
      corre: 'otro',
    },
    { va: 'programa', leyendo: false, trozo: true, corre: 'tuyo' },
  ),
  // El bloque sigue donde acabó la primera lectura: en el núcleo, en el servidor de archivos o en el propio programa.
  'leer-otra-vez': [
    {
      mono: { copia: true, pedido: true },
      micro: { copia: 'archivos', pedido: true },
      exo: { copia: true, numeros: [1] },
    },
    ...enMono(
      { va: 'archivos', hilos: ['entra'] },
      { va: 'memoria', hilos: ['entra', 'mira'] },
      { va: 'programa', trozo: true },
    ),
    ...enMicro(
      { va: 'archivos', sobres: { 'mensaje-1': 'entregado' }, corre: 'archivos' },
      {
        va: 'programa',
        sobres: { 'mensaje-1': 'entregado', 'mensaje-4': 'entregado' },
        corre: 'programa',
        trozo: true,
      },
    ),
    ...enExo({ va: 'archivos', trozo: true }),
  ],
  'tocar-el-disco': enMono(
    {},
    { va: 'archivos', hilos: ['entra'], negado: true },
    { va: 'programa', apunta: 'disco' },
    { va: 'nucleo' },
    { cerrado: true, corre: 'otro' },
  ),
  'repartir-la-memoria': enMono(
    { apunta: 'cuarta' },
    { va: 'memoria', libre: 'a-cero' },
    { va: 'programa', libre: 'tuya' },
    { va: 'memoria', apunta: 'nada', apuntaElOtro: true, corre: 'otro', primera: 'elegida' },
    { va: 'disco', guardada: true },
    { va: 'otro', primera: 'del-otro' },
  ),
  'llega-un-paquete': enMono(
    { paquete: 'red', corre: 'otro' },
    { paquete: 'memoria' },
    { paquete: 'programa', corre: 'tuyo' },
  ),

  'leer-en-el-micronucleo': enMicro(
    {},
    { va: 'mensajes', sobres: mandando(1) },
    { va: 'archivos', sobres: entregados(1), corre: 'archivos', pedido: true },
    { va: 'mensajes', sobres: mandando(2) },
    { va: 'controlador', sobres: entregados(2), corre: 'controlador', orden: true },
    { va: 'disco', leyendo: true, corre: 'nadie' },
    { va: 'mensajes', sobres: mandando(3), leyendo: false, copia: 'controlador' },
    { sobres: mandando(4), corre: 'controlador' },
    { sobres: mandando(5), corre: 'archivos', copia: 'archivos' },
    { va: 'programa', sobres: entregados(5), corre: 'programa', trozo: true },
  ),
  'pagina-en-el-micronucleo': enMicro(
    { apunta: 'cuarta' },
    { va: 'nucleo', corre: 'nadie' },
    { va: 'mensajes', falta: 'dentro' },
    { va: 'paginador', falta: 'entregado', corre: 'paginador', prestada: 'elegida' },
    { va: 'espacios', corre: 'nadie', prestada: 'puesta' },
    { va: 'programa', corre: 'programa' },
  ),
  'un-mensaje': enMicro(
    { va: 'mensajes', sobres: { 'mensaje-1': 'dentro' }, cuenta: [2, 1] },
    { va: 'archivos', sobres: { 'mensaje-1': 'entregado' }, cuenta: [4, 2], corre: 'archivos' },
    { va: 'mensajes', sobres: { 'mensaje-1': 'entregado', 'mensaje-4': 'dentro' }, cuenta: [6, 3] },
    {
      va: 'programa',
      sobres: { 'mensaje-1': 'entregado', 'mensaje-4': 'entregado' },
      cuenta: [8, 4],
      corre: 'programa',
    },
    { sobres: {}, cuenta: [0, 0], espera: true },
    {
      va: 'archivos',
      sobres: { 'mensaje-1': 'entregado' },
      cuenta: [2, 0],
      espera: false,
      corre: 'archivos',
    },
    {
      va: 'programa',
      sobres: { 'mensaje-1': 'entregado', 'mensaje-4': 'entregado' },
      cuenta: [4, 0],
      espera: true,
      corre: 'programa',
    },
  ),
  turnos: enMicro(
    { apunta: 'vuelta' },
    { va: 'nucleo', corre: 'nadie' },
    { corre: 'archivos' },
    { va: 'programa', corre: 'programa' },
  ),
  'tocar-la-memoria-del-otro': enMicro(
    { apunta: 'otro' },
    { va: 'espacios', corre: 'nadie' },
    { va: 'paginador', falta: 'entregado', corre: 'paginador', negado: true },
    { va: 'nucleo', cerrado: true, corre: 'archivos' },
  ),
  'falla-el-controlador': enMicro(
    {
      va: 'controlador',
      sobres: entregados(2),
      corre: 'controlador',
      pedido: true,
      controlador: 'roto',
    },
    { va: 'nucleo', sobres: entregados(1), corre: 'nadie', controlador: 'fuera' },
    { controlador: 'nuevo', corre: 'controlador' },
    { va: 'mensajes', sobres: mandando(2), corre: 'archivos' },
    { va: 'disco', sobres: entregados(2), corre: 'nadie', orden: true, leyendo: true },
  ),
  'el-disco-escribe-solo': enMicro(
    { va: 'controlador', sobres: entregados(2), corre: 'controlador', pedido: true, orden: true },
    { va: 'disco', corre: 'nadie', leyendo: true, copia: 'volando' },
    { corre: 'programa', leyendo: false, copia: 'ajena' },
    { corre: 'nadie', copia: 'parada', pared: true },
  ),

  'leer-en-el-exonucleo': enExo(
    {},
    { va: 'archivos' },
    { va: 'comprobar', hilos: ['pide'], numeros: [1] },
    { va: 'duenos', hilos: ['pide', 'mira'], levantada: true },
    { va: 'disco', hilos: ['pide', 'mira', 'lee'], leyendo: true, corre: 'otro' },
    { va: 'archivos', leyendo: false, copia: true, trozo: true, corre: 'tuyo' },
  ),
  'pagina-en-el-exonucleo': enExo(
    { apunta: true },
    { va: 'nucleo', hilos: ['devuelve'] },
    { va: 'memoria', hilos: ['devuelve', 'pide-pagina'] },
    { va: 'duenos', quinta: 'apuntada' },
    { va: 'programa', quinta: 'puesta' },
  ),
  'pedir-un-bloque-ajeno': enExo(
    { va: 'archivos', bloque: 3, numeros: [3], hilos: ['pide'] },
    { va: 'duenos', hilos: ['pide', 'mira'] },
    { va: 'comprobar', negado: true },
    { va: 'archivos', negado: false, permiso: true, corre: 'otro' },
    { va: 'comprobar', levantada: true, corre: 'tuyo' },
    { va: 'disco', hilos: ['pide', 'mira', 'lee'], leyendo: true, corre: 'otro' },
  ),
  'elegir-el-bloque': enExo(
    { va: 'archivos', numeros: [4, 1, 6], bloque: 7 },
    { va: 'duenos', numeros: [4, 1, 6, 7] },
    { va: 'comprobar', hilos: ['pide', 'mira'], levantada: true, septimo: true },
    { va: 'disco', hilos: ['pide', 'mira', 'lee'], leyendo: true },
  ),
  'retirar-una-pagina': enExo(
    { ...SIN_LIBRES, va: 'retirar', hilos: ['reclama'] },
    { va: 'memoria', segunda: 'elegida' },
    { va: 'disco', guardada: true, numeros: [14] },
    { va: 'retirar', segunda: 'libre' },
    { va: 'duenos', segunda: 'del-otro', corre: 'otro' },
  ),
  'retirar-a-la-fuerza': enExo(
    { ...SIN_LIBRES, va: 'memoria', hilos: ['reclama'], plazo: true },
    { va: 'nucleo', segunda: 'libre', guardada: true, numeros: [14] },
    { va: 'memoria', nota: true },
    { va: 'programa', segunda: 'del-otro' },
  ),

  'se-estrella-el-de-los-archivos': [
    { mono: { averia: 1 } },
    { mono: { averia: 2 } },
    { micro: { archivos: 'roto' } },
    { micro: { archivos: 'fuera' } },
    { exo: { averia: 1 } },
    { exo: { averia: 2 } },
  ],
} as const satisfies Readonly<Record<string, readonly Cambio[]>>;

const conCambio = (estado: Estado, { mono, micro, exo }: Cambio): Estado => ({
  ...estado,
  mono: { ...estado.mono, ...mono },
  micro: { ...estado.micro, ...micro },
  exo: { ...estado.exo, ...exo },
});

const PASOS: Readonly<Record<string, readonly Estado[]>> = Object.fromEntries(
  Object.entries(CASOS).map(([recorrido, cambios]) => {
    const estados: Estado[] = [];
    cambios.forEach((cambio, paso) => {
      estados.push({ ...conCambio(estados.at(-1) ?? REPOSO, cambio), recorrido, paso });
    });
    return [recorrido, estados];
  }),
);

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso(PASOS[suRecorrido(PASOS, recorrido)] ?? [], paso)) satisfies EstadoDelPaso<Estado>;
