/**
 * Limpieza: quitar de lo que escribe un programa lo que solo dice algo de la máquina en la que se ejecutó.
 *
 * Lo que se guarda tiene que poder publicarse y tiene que ser lo mismo cada vez que se ejecuta. Por eso
 * se quitan las rutas de esta máquina, el nombre de quien la usa, los números de proceso y los nombres
 * de los archivos temporales, que el sistema elige al azar. Todo lo demás se guarda tal cual.
 *
 * Cada sustitución deja una marca entre ‹ y › para que el lector vea que ahí había algo. Las direcciones
 * de memoria se tratan aparte, en `direcciones.ts`, porque para reconocerlas hacen falta dos ejecuciones.
 */

/** Lo que escribió un programa por cada canal. */
export interface Escrito {
  readonly salida: string;
  readonly errores: string;
}

export interface MaquinaDeEjecucion {
  /** Carpeta en la que se ejecutó el ejemplo, tal como la ve el programa: «/tmp/ejemplo». */
  readonly carpeta: string;
  /** Carpetas personales que pueden aparecer: la de verdad y la que tiene el programa dentro del aislamiento. */
  readonly casas: readonly string[];
  readonly usuario: string;
  /** Nombre de la máquina. */
  readonly nombre: string;
}

const ESC = String.fromCharCode(0x1b);
const BEL = String.fromCharCode(0x07);
/** Colores, movimientos del cursor y enlaces de la terminal: le dicen cosas a la pantalla, no al lector. */
const ESCAPES_DE_TERMINAL = new RegExp(
  `${ESC}\\][^${BEL}${ESC}]*(?:${BEL}|${ESC}\\\\)|${ESC}\\[[0-?]*[ -/]*[@-~]|${ESC}[@-Z\\\\-_]`,
  'gu',
);

/** Lo que puede seguir a una ruta sin formar parte de su nombre. */
const FIN_DE_NOMBRE = String.raw`(?![\p{L}\p{N}._-])`;
const RUTA_EN_TMP = /\/tmp\/(?<nombre>[^\s/'"`:;,()[\]{}<>|]+)(?<dentro>\/[^\s'"`:;,()[\]{}<>|]+)?/gu;
/**
 * Nombres que las herramientas sacan al azar para sus temporales: GCC («cc0Xunv6.o»), LLVM
 * («banco-4a6e4f.o»), rustc («rustcNxlZei»), nvcc («tmpxft_00001a2b_00000000-6_k.cpp») y Python
 * («tmpk3j_x9a2»). Un nombre corriente lo ha elegido el programa y se deja como está.
 */
const NOMBRE_AL_AZAR =
  /^(?:cc[A-Za-z0-9]{6}\.|[^/]+-[0-9a-f]{6}\.|rustc[A-Za-z0-9]{6}$|tmpxft_[0-9a-f]{8}_[0-9a-f]{8}-|tmp[a-z0-9_]{8}$)/u;
const EXTENSION = /\.[A-Za-z0-9]{1,8}$/u;

const escapar = (literal: string): string => literal.replace(/[.*+?^${}()|[\]\\/]/gu, String.raw`\$&`);
/** Un nombre suelto: puede ir seguido de un punto, como «portatil.local» o el final de una frase. */
const palabra = (literal: string): RegExp =>
  new RegExp(String.raw`(?<![\p{L}\p{N}_-])${escapar(literal)}(?![\p{L}\p{N}_-])`, 'gu');

/** Números de proceso y de hilo, en las formas en que los escriben los detectores, los lenguajes y GDB. */
const PROCESOS_EN_CUALQUIER_CANAL: readonly (readonly [RegExp, string])[] = [
  [/\bpid=\d+/gu, 'pid=‹pid›'],
  [/\btid=\d+/gu, 'tid=‹tid›'],
  [/(thread '[^'\n]*' )\(\d+\)( panicked)/gu, '$1(‹tid›)$2'],
  [/hs_err_pid\d+/gu, 'hs_err_pid‹pid›'],
  [/\(process \d+\)/gu, '(process ‹pid›)'],
  [/\(LWP \d+\)/gu, '(LWP ‹tid›)'],
  [/Parent PID: \d+/gu, 'Parent PID: ‹pid›'],
];
/**
 * Cuando una señal mata una orden que no es la última, bash lo cuenta con el número de proceso, un
 * relleno de espacios y, según cómo guarde la máquina los volcados de memoria, «(core dumped)».
 */
const AVISO_DE_BASH = /^(bash: line \d+: )\s*\d+ (.*)$/gmu;
const contarComoBash = (texto: string): string =>
  texto.replace(
    AVISO_DE_BASH,
    (_aviso, inicio: string, resto: string) =>
      `${inicio}‹pid› ${resto.replace(/\s*\(core dumped\)/u, '').replace(/ {2,}/u, ' ')}`,
  );
/** AddressSanitizer y Valgrind empiezan sus líneas con el proceso, y escriben siempre por los errores. */
const PROCESO_DE_LOS_DETECTORES = /^==\d+==/gmu;

function sustituir(texto: string, cambios: readonly (readonly [RegExp, string])[]): string {
  return cambios.reduce((parcial, [patron, por]) => parcial.replace(patron, por), texto);
}

export function limpiarEscrito(escrito: Escrito, maquina: MaquinaDeEjecucion): Escrito {
  const carpeta = escapar(maquina.carpeta);
  const rutas: (readonly [RegExp, string])[] = [
    [new RegExp(`file://${carpeta}/`, 'gu'), ''],
    [new RegExp(`${carpeta}/`, 'gu'), ''],
    [new RegExp(`${carpeta}${FIN_DE_NOMBRE}`, 'gu'), '.'],
    ...maquina.casas.map((casa): readonly [RegExp, string] => [
      new RegExp(`${escapar(casa)}(?=/|${FIN_DE_NOMBRE})`, 'gu'),
      '~',
    ]),
  ];
  const personas: (readonly [RegExp, string])[] = [];
  if (maquina.usuario !== '') personas.push([palabra(maquina.usuario), '‹usuario›']);
  if (maquina.nombre !== '') personas.push([palabra(maquina.nombre), '‹máquina›']);

  // Un mismo temporal se llama igual en los dos canales.
  const temporales = new Map<string, number>();
  const numerarTemporales = (texto: string): string =>
    texto.replace(RUTA_EN_TMP, (ruta, nombre: string, dentro: string | undefined) => {
      if (!NOMBRE_AL_AZAR.test(nombre)) return ruta;
      const numero = temporales.get(ruta) ?? temporales.size + 1;
      temporales.set(ruta, numero);
      return `‹temporal ${numero}›${EXTENSION.exec(dentro ?? nombre)?.[0] ?? ''}`;
    });

  const limpiar = (texto: string): string =>
    contarComoBash(
      sustituir(numerarTemporales(sustituir(texto.replace(ESCAPES_DE_TERMINAL, ''), rutas)), [
        ...personas,
        ...PROCESOS_EN_CUALQUIER_CANAL,
      ]),
    );
  const salida = limpiar(escrito.salida);
  const errores = limpiar(escrito.errores).replace(PROCESO_DE_LOS_DETECTORES, '==‹pid›==');
  return { salida, errores };
}

// Cambio de prueba: no se fusiona.
