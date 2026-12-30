/**
 * Qué pasa en cada caso, paso a paso, en el proceso `hola`, en su hijo y en lo que comparten.
 *
 * Un caso es una lista de cambios, y lo que un paso no dice sigue como estaba. Aquí no hay medidas ni materiales: eso está
 * en `montaje.ts`, que dibuja cualquiera de estos estados.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';

/** Lo que se ve de las instrucciones de cada programa: su nombre y unos renglones. */
export const PROGRAMAS = {
  hola: { nombre: 'hola', renglones: ['"hola\\n"', 'printf', 'fork', 'wait'] },
  'sin-fork': { nombre: 'hola', renglones: ['"hola\\n"', 'printf', 'return'] },
  'sin-wait': { nombre: 'hola', renglones: ['"hola\\n"', 'printf', 'fork', 'return'] },
  'mil-veces': { nombre: 'hola', renglones: ['"hola\\n"', 'for 1000', 'printf', 'return'] },
  'con-manejador': { nombre: 'hola', renglones: ['"hola\\n"', 'fork', 'wait', 'una_mas'] },
  'con-error': { nombre: 'hola', renglones: ['"hola\\n"', 'printf', 'fprintf', 'fork'] },
  'que-abre': { nombre: 'hola', renglones: ['"hola\\n"', 'printf', 'open', 'fork'] },
  'que-escribe': { nombre: 'hola', renglones: ['"hola\\n"', 'printf', '*p = 0', 'fork'] },
  'que-se-cambia': { nombre: 'hola', renglones: ['"hola\\n"', 'printf', 'execve', 'una_mas'] },
  baja: { nombre: 'baja', renglones: ['main', 'baja', 'baja', '…'] },
  bash: { nombre: 'bash', renglones: ['open', 'dup2', 'close', 'execve'] },
  pwd: { nombre: 'pwd', renglones: ['getcwd', 'puts', 'return'] },
  passwd: { nombre: 'passwd', renglones: ['getuid', 'open', 'write'] },
} as const satisfies Readonly<
  Record<string, { readonly nombre: string; readonly renglones: readonly string[] }>
>;
export type Programa = keyof typeof PROGRAMAS;

/** Las seis primeras filas de una tabla: el nombre de lo que hay abierto en cada una, o nada si está libre. */
export type Filas = readonly [string, string, string, string, string, string];

export interface Proceso {
  readonly programa: Programa;
  /** El renglón de `main` por el que va, o ninguno si no está en el dibujo. */
  readonly renglon: number | null;
  /** Si lo que se está ejecutando es la biblioteca, y `main` espera a que vuelva. */
  readonly enLaBiblioteca: boolean;
  /** El nombre de lo que viene ahora. */
  readonly siguiente: string;
  /** Lo último que ha devuelto una llamada. */
  readonly resultado: string;
  readonly pila: readonly string[];
  /** Si la pila ha crecido hasta su tope. */
  readonly llena: boolean;
  /** Dónde están los registros. El que ha terminado ya no tiene. */
  readonly registros: 'procesador' | 'ficha' | 'nada';
  /** El búfer de la salida: cuánto cabe y cuánto hay. Hasta el primer `printf` no lo ha pedido nadie. */
  readonly bufer: { readonly caben: number; readonly hay: number } | null;
  /** Los últimos cinco bytes que han entrado en él, y dónde están. */
  readonly letras: readonly string[];
  readonly palabra: 'texto' | 'bufer' | 'fila' | 'primera-linea' | 'segunda-linea' | 'tapada' | 'fuera';
  /** Cuándo se vacía el búfer. */
  readonly vacia: 'nadie-lo-sabe' | 'en-cada-linea' | 'al-llenarse';
  /** El núcleo apunta primero las páginas y el montón crece después. */
  readonly monton: 'vacio' | 'apuntado' | 'pedido';
  readonly estado: 'R' | 'S' | 'T' | 'Z';
  readonly como: string;
  readonly padre: string;
  readonly carpeta: string;
  /** El nombre que se busca en esa carpeta. */
  readonly busca: string;
  /** El dueño con el que se hacen las comprobaciones, y lo que se compara con él. */
  readonly dueno: string;
  readonly compara: string;
  readonly topeDeFilas: string;
  /** Lo que mediría la pila con una página más, y su límite, en KiB. */
  readonly noCabe: string;
  /** El número y el nombre de la señal que se le ha apuntado. */
  readonly senal: readonly [numero: number, nombre: string] | null;
  readonly manejador: boolean;
  readonly filas: Filas;
  /** Si ha abierto `salida.txt` por su cuenta, y su fila lleva a otra ficha. */
  readonly loAbreEl: boolean;
  /** Lo que tiene cada proceso en cada momento. Al hijo se lo va dando `fork`, y al que acaba se lo quitan. */
  readonly tiene: Readonly<Record<Parte, boolean>>;
}
export type Parte = 'numero' | 'registros' | 'memoria' | 'tabla' | 'hilos';

/** Adónde va una petición, por dónde entra en el núcleo. */
export type Destino = 'fila-0' | 'fila-1' | 'fila-2' | 'fila-3' | 'tablas' | 'dueno' | 'carpeta';

export interface Estado {
  readonly padre: Proceso;
  readonly hijo: Proceso;
  /** De quién son las tablas con las que traduce el procesador. */
  readonly mapa: 'padre' | 'hijo' | 'nadie';
  /** Por qué byte se va en `salida.txt`, si está abierto. */
  readonly abierto: number | null;
  /** Otra ficha de archivo abierto. */
  readonly otro: { readonly nombre: string; readonly posicion: number } | null;
  readonly archivo: { readonly bytes: number; readonly renglones: readonly string[] } | null;
  readonly pantalla: readonly string[];
  readonly peticion: { readonly texto: string; readonly hacia: Destino } | null;
  /** Contra qué se ha chocado. */
  readonly choca: 'frontera' | 'pila' | null;
  readonly recorrido: string | null;
  readonly paso: number;
}

/** La terminal es estrecha y parte los renglones largos. */
const ORDEN = ['$ ./hola', '> salida.txt'] as const;
export const TERMINAL = 'terminal';
export const SALIDA = 'salida.txt';
export const NOTAS = 'notas.txt';
const LIBRE = '';
const TODO = { numero: true, registros: true, memoria: true, tabla: true, hilos: true } as const;
const NADA = { numero: false, registros: false, memoria: false, tabla: false, hilos: false } as const;
/** Al que termina solo le queda la ficha. */
const SOLO_LA_FICHA = { ...TODO, memoria: false, hilos: false } as const;

const HOLA: Proceso = {
  programa: 'hola',
  renglon: 2,
  enLaBiblioteca: false,
  siguiente: 'fork',
  resultado: '5',
  pila: ['main'],
  llena: false,
  registros: 'procesador',
  bufer: { caben: 4096, hay: 5 },
  letras: ['h', 'o', 'l', 'a', '\\n'],
  palabra: 'bufer',
  vacia: 'al-llenarse',
  monton: 'pedido',
  estado: 'R',
  como: 'corre',
  padre: 'bash',
  carpeta: '/tmp',
  busca: '',
  dueno: '1000',
  compara: '',
  topeDeFilas: '1024',
  noCabe: '',
  senal: null,
  manejador: false,
  filas: [TERMINAL, SALIDA, TERMINAL, LIBRE, LIBRE, LIBRE],
  loAbreEl: false,
  tiene: TODO,
};

/** La orden ya ha abierto el archivo, `printf` ha vuelto y lo siguiente es `fork`. */
export const REPOSO: Estado = {
  padre: HOLA,
  hijo: {
    ...HOLA,
    renglon: 3,
    siguiente: 'wait',
    resultado: '0',
    registros: 'ficha',
    como: 'listo',
    padre: '6',
    tiene: NADA,
  },
  mapa: 'padre',
  abierto: 0,
  otro: null,
  archivo: { bytes: 0, renglones: [] },
  pantalla: ORDEN,
  peticion: null,
  choca: null,
  recorrido: null,
  paso: 0,
};

/* ---- Los casos ---- */

interface Cambio extends Partial<Omit<Estado, 'padre' | 'hijo' | 'recorrido' | 'paso'>> {
  readonly padre?: Partial<Proceso>;
  readonly hijo?: Partial<Proceso>;
}

/** `hola` antes del primer `printf`: ni búfer ni palabra que guardar en él. */
const ANTES_DE_IMPRIMIR = {
  renglon: 1,
  siguiente: 'printf',
  resultado: '0',
  bufer: null,
  palabra: 'texto',
  vacia: 'nadie-lo-sabe',
  monton: 'vacio',
} as const satisfies Partial<Proceso>;
const EN_PRINTF = { enLaBiblioteca: true, pila: ['main', 'printf'] } as const satisfies Partial<Proceso>;
const FUERA_DE_PRINTF = { enLaBiblioteca: false, pila: ['main'] } as const satisfies Partial<Proceso>;
/** Después de volver de `main`, la biblioteca termina el programa. */
const EN_EXIT = {
  enLaBiblioteca: true,
  renglon: null,
  siguiente: 'exit',
  pila: ['exit'],
} as const satisfies Partial<Proceso>;
const SIN_NADA_PENDIENTE = { bufer: { caben: 4096, hay: 0 } } as const satisfies Partial<Proceso>;

/** Lo que queda de un proceso cuando termina: su ficha, con los archivos cerrados, y nada en la memoria. */
const ACABADO = {
  estado: 'Z',
  como: 'código 0',
  registros: 'nada',
  filas: [LIBRE, LIBRE, LIBRE, LIBRE, LIBRE, LIBRE],
  tiene: SOLO_LA_FICHA,
} as const satisfies Partial<Proceso>;
/** Una señal que lo acaba se lleva la memoria con lo que tuviera dentro. */
const MUERTO = { ...ACABADO, palabra: 'fuera' } as const satisfies Partial<Proceso>;

const CORRE = { registros: 'procesador', estado: 'R', como: 'corre' } as const satisfies Partial<Proceso>;
const LISTO = { registros: 'ficha', estado: 'R', como: 'listo' } as const satisfies Partial<Proceso>;
/** `hola` después de `fork`: los dos van a llamar a `wait`. */
const TRAS_FORK = { renglon: 3, siguiente: 'wait', resultado: '7' } as const satisfies Partial<Proceso>;
const NACIDO = { tiene: TODO } as const satisfies Partial<Proceso>;

const conFilas = (...filas: Filas): Pick<Proceso, 'filas'> => ({ filas });
const TODO_A_LA_TERMINAL = conFilas(TERMINAL, TERMINAL, TERMINAL, LIBRE, LIBRE, LIBRE);
const RECIEN_ABIERTO = { abierto: 0, archivo: { bytes: 0, renglones: [] } } as const satisfies Cambio;
const SIN_ARCHIVO = { abierto: null, archivo: null } as const satisfies Cambio;
const UNA_LINEA = { bytes: 5, renglones: [] } as const;
const DOS_LINEAS = { bytes: 10, renglones: [] } as const;

const CASOS = {
  'el-viaje-de-la-palabra': [
    { padre: { ...ANTES_DE_IMPRIMIR, ...EN_PRINTF } },
    { padre: { vacia: 'al-llenarse' }, peticion: { texto: 'fstat(1, …)', hacia: 'fila-1' } },
    { padre: { monton: 'pedido', ...SIN_NADA_PENDIENTE }, peticion: null },
    {
      padre: {
        ...FUERA_DE_PRINTF,
        renglon: 2,
        siguiente: 'fork',
        resultado: '5',
        bufer: { caben: 4096, hay: 5 },
        palabra: 'bufer',
      },
    },
  ],
  'si-acabara-ahora': [
    { padre: { programa: 'sin-fork', ...EN_EXIT } },
    { peticion: { texto: 'write(1, …, 5)', hacia: 'fila-1' } },
    { padre: { palabra: 'fila', ...SIN_NADA_PENDIENTE } },
    { padre: { palabra: 'primera-linea' }, abierto: 5, archivo: UNA_LINEA, peticion: null },
  ],
  'con-la-pantalla': [
    {
      padre: { ...ANTES_DE_IMPRIMIR, ...EN_PRINTF, ...TODO_A_LA_TERMINAL },
      ...SIN_ARCHIVO,
      pantalla: ['$ ./hola'],
    },
    {
      padre: { vacia: 'en-cada-linea', monton: 'pedido', bufer: { caben: 1024, hay: 0 } },
      peticion: { texto: 'fstat(1, …)', hacia: 'fila-1' },
    },
    { padre: { bufer: { caben: 1024, hay: 5 }, palabra: 'bufer' }, peticion: null },
    {
      padre: { bufer: { caben: 1024, hay: 0 }, palabra: 'fuera' },
      peticion: { texto: 'write(1, …, 5)', hacia: 'fila-1' },
      pantalla: ['$ ./hola', 'hola'],
    },
    {
      padre: { ...FUERA_DE_PRINTF, ...TRAS_FORK },
      hijo: {
        ...NACIDO,
        bufer: { caben: 1024, hay: 0 },
        palabra: 'fuera',
        vacia: 'en-cada-linea',
        ...TODO_A_LA_TERMINAL,
      },
      peticion: null,
    },
  ],
  'mil-veces': [
    {
      padre: {
        ...ANTES_DE_IMPRIMIR,
        ...EN_PRINTF,
        renglon: 2,
        programa: 'mil-veces',
        vacia: 'al-llenarse',
        monton: 'pedido',
        ...SIN_NADA_PENDIENTE,
      },
    },
    {
      padre: {
        bufer: { caben: 4096, hay: 4096 },
        letras: ['o', 'l', 'a', '\\n', 'h'],
        palabra: 'bufer',
        resultado: '5',
      },
    },
    { padre: { palabra: 'fila' }, peticion: { texto: 'write(1, …, 4096)', hacia: 'fila-1' } },
    {
      padre: { bufer: { caben: 4096, hay: 4 }, letras: ['o', 'l', 'a', '\\n', ''], palabra: 'bufer' },
      archivo: { bytes: 4096, renglones: ['819 hola', 'h'] },
      abierto: 4096,
      peticion: null,
    },
    { padre: { bufer: { caben: 4096, hay: 904 }, letras: ['h', 'o', 'l', 'a', '\\n'] } },
    {
      padre: { ...EN_EXIT, ...SIN_NADA_PENDIENTE, palabra: 'fuera' },
      archivo: { bytes: 5000, renglones: ['1000 hola', ''] },
      abierto: 5000,
      peticion: { texto: 'write(1, …, 904)', hacia: 'fila-1' },
    },
  ],
  'un-mensaje-de-error': [
    {
      padre: {
        programa: 'con-error',
        siguiente: 'fprintf',
        pila: ['main', 'fprintf'],
        enLaBiblioteca: true,
      },
    },
    { peticion: { texto: 'write(2, …, 14)', hacia: 'fila-2' } },
    {
      padre: { ...FUERA_DE_PRINTF, renglon: 3, siguiente: 'fork', resultado: '14' },
      peticion: null,
      pantalla: [...ORDEN, 'falta un dato'],
    },
  ],
  'pedir-mas-memoria': [
    { padre: { ...ANTES_DE_IMPRIMIR, ...EN_PRINTF, vacia: 'al-llenarse' } },
    { padre: { monton: 'apuntado' }, peticion: { texto: 'brk(…)', hacia: 'tablas' } },
    { padre: { monton: 'pedido' }, peticion: null },
    { padre: SIN_NADA_PENDIENTE },
  ],

  'lo-que-copia-fork': [
    { padre: { registros: 'ficha' }, hijo: { tiene: { ...NADA, numero: true } } },
    { hijo: { tiene: { ...NADA, numero: true, registros: true } } },
    { hijo: { tiene: { ...NADA, numero: true, registros: true, memoria: true } } },
    { hijo: { tiene: { ...TODO, hilos: false } } },
    { padre: { ...CORRE, ...TRAS_FORK }, hijo: { tiene: TODO } },
    { hijo: { ...ACABADO, palabra: 'primera-linea' }, abierto: 5, archivo: UNA_LINEA },
    {
      padre: { ...EN_EXIT, ...SIN_NADA_PENDIENTE, palabra: 'segunda-linea' },
      abierto: 10,
      archivo: DOS_LINEAS,
    },
  ],
  'esperar-al-hijo': [
    {
      padre: { ...TRAS_FORK, estado: 'S', como: 'espera', registros: 'ficha' },
      hijo: { ...NACIDO, ...CORRE },
      mapa: 'hijo',
    },
    { hijo: { ...EN_EXIT, resultado: '−1' } },
    { hijo: { ...SIN_NADA_PENDIENTE, palabra: 'primera-linea' }, abierto: 5, archivo: UNA_LINEA },
    { hijo: ACABADO, mapa: 'nadie' },
    { padre: LISTO, hijo: { tiene: NADA } },
    { padre: { ...CORRE, ...EN_EXIT, resultado: '7' }, mapa: 'padre' },
    { padre: { ...SIN_NADA_PENDIENTE, palabra: 'segunda-linea' }, abierto: 10, archivo: DOS_LINEAS },
  ],
  'se-queda-sin-padre': [
    {
      padre: { ...ACABADO, programa: 'sin-wait', palabra: 'primera-linea' },
      hijo: { ...CORRE, ...NACIDO, programa: 'sin-wait', siguiente: 'return' },
      mapa: 'hijo',
      abierto: 5,
      archivo: UNA_LINEA,
    },
    { hijo: { padre: '1' } },
    { hijo: { ...ACABADO, palabra: 'segunda-linea' }, mapa: 'nadie', abierto: null, archivo: DOS_LINEAS },
    { hijo: { tiene: NADA } },
  ],
  'le-quitan-el-turno': [
    { padre: TRAS_FORK, hijo: NACIDO },
    { padre: LISTO },
    { mapa: 'hijo' },
    { hijo: CORRE },
    { padre: CORRE, hijo: LISTO, mapa: 'padre' },
  ],
  'cambiar-de-carpeta': [
    { padre: { ...TRAS_FORK, ...LISTO }, hijo: { ...NACIDO, ...CORRE, carpeta: '/' }, mapa: 'hijo' },
    {
      padre: { busca: NOTAS, ...conFilas(TERMINAL, SALIDA, TERMINAL, NOTAS, LIBRE, LIBRE) },
      hijo: { busca: NOTAS, ...conFilas(TERMINAL, SALIDA, TERMINAL, NOTAS, LIBRE, LIBRE) },
    },
    { hijo: { ...SIN_NADA_PENDIENTE, palabra: 'primera-linea' }, abierto: 5, archivo: UNA_LINEA },
  ],
  'cada-uno-abre': [
    { padre: TRAS_FORK, hijo: { ...NACIDO, loAbreEl: true }, otro: { nombre: SALIDA, posicion: 0 } },
    {
      hijo: { ...SIN_NADA_PENDIENTE, palabra: 'primera-linea' },
      otro: { nombre: SALIDA, posicion: 5 },
      archivo: UNA_LINEA,
    },
    { padre: { ...SIN_NADA_PENDIENTE, palabra: 'primera-linea' }, hijo: { palabra: 'tapada' }, abierto: 5 },
  ],

  'lo-que-tira-exec': [
    { padre: { programa: 'que-se-cambia', siguiente: 'execve', manejador: true } },
    {
      padre: {
        tiene: { ...TODO, memoria: false },
        registros: 'ficha',
        bufer: null,
        monton: 'vacio',
        palabra: 'fuera',
        vacia: 'nadie-lo-sabe',
      },
      mapa: 'nadie',
    },
    {
      padre: {
        tiene: TODO,
        registros: 'procesador',
        programa: 'pwd',
        renglon: 0,
        siguiente: 'getcwd',
        resultado: '0',
      },
      mapa: 'padre',
    },
    { padre: { manejador: false } },
    { peticion: { texto: 'getcwd(…)', hacia: 'carpeta' } },
    {
      padre: {
        ...EN_EXIT,
        vacia: 'al-llenarse',
        monton: 'pedido',
        ...SIN_NADA_PENDIENTE,
        letras: ['/', 't', 'm', 'p', '\\n'],
        palabra: 'primera-linea',
      },
      peticion: { texto: 'write(1, …, 5)', hacia: 'fila-1' },
      abierto: 5,
      archivo: UNA_LINEA,
    },
  ],
  'como-llego-aqui': [
    {
      padre: {
        ...ANTES_DE_IMPRIMIR,
        palabra: 'fuera',
        programa: 'bash',
        renglon: 0,
        siguiente: 'open',
        ...TODO_A_LA_TERMINAL,
      },
      ...SIN_ARCHIVO,
    },
    {
      padre: {
        renglon: 1,
        siguiente: 'dup2',
        resultado: '3',
        ...conFilas(TERMINAL, TERMINAL, TERMINAL, SALIDA, LIBRE, LIBRE),
      },
      ...RECIEN_ABIERTO,
    },
    {
      padre: {
        renglon: 2,
        siguiente: 'close',
        resultado: '1',
        ...conFilas(TERMINAL, SALIDA, TERMINAL, SALIDA, LIBRE, LIBRE),
      },
    },
    {
      padre: {
        renglon: 3,
        siguiente: 'execve',
        resultado: '0',
        ...conFilas(TERMINAL, SALIDA, TERMINAL, LIBRE, LIBRE, LIBRE),
      },
    },
    { padre: { programa: 'hola', renglon: 1, siguiente: 'printf', palabra: 'texto' } },
  ],
  'el-orden-importa': [
    { pantalla: ['$ ./hola', '> salida.txt 2>&1'] },
    { padre: conFilas(TERMINAL, SALIDA, SALIDA, LIBRE, LIBRE, LIBRE) },
    { pantalla: ['$ ./hola', '2>&1 > salida.txt'], padre: TODO_A_LA_TERMINAL, ...SIN_ARCHIVO },
    { padre: conFilas(TERMINAL, SALIDA, TERMINAL, LIBRE, LIBRE, LIBRE), ...RECIEN_ABIERTO },
  ],
  'sin-entrada': [
    {
      padre: {
        programa: 'que-abre',
        siguiente: 'open',
        ...conFilas(LIBRE, SALIDA, TERMINAL, LIBRE, LIBRE, LIBRE),
      },
      pantalla: ['$ ./hola <&-', '> salida.txt'],
    },
    {
      padre: {
        ...conFilas(NOTAS, SALIDA, TERMINAL, LIBRE, LIBRE, LIBRE),
        resultado: '0',
        renglon: 3,
        siguiente: 'fork',
      },
      otro: { nombre: NOTAS, posicion: 0 },
    },
    {
      padre: { resultado: '24' },
      peticion: { texto: 'read(0, …)', hacia: 'fila-0' },
      otro: { nombre: NOTAS, posicion: 24 },
    },
  ],
  'no-caben-mas': [
    {
      padre: { programa: 'que-abre', siguiente: 'open', topeDeFilas: '6' },
      pantalla: ['$ ulimit -n 6', ...ORDEN],
    },
    { padre: { resultado: '5', ...conFilas(TERMINAL, SALIDA, TERMINAL, 'a.txt', 'b.txt', 'c.txt') } },
    { padre: { resultado: '−1' } },
    { padre: { resultado: '4', ...conFilas(TERMINAL, SALIDA, TERMINAL, 'a.txt', 'd.txt', 'c.txt') } },
  ],

  'ctrl-c': [
    { pantalla: [...ORDEN, '^C'] },
    { padre: { senal: [2, 'SIGINT'] } },
    { padre: { estado: 'Z', como: 'señal 2', registros: 'nada' }, mapa: 'nadie' },
    { padre: { ...MUERTO, como: 'señal 2' }, abierto: null },
    { pantalla: ['^C', '$ echo $?', '130'] },
  ],
  'ctrl-z': [
    { pantalla: [...ORDEN, '^Z'], padre: { senal: [20, 'SIGTSTP'] } },
    { padre: { estado: 'T', como: 'parado', registros: 'ficha', senal: null }, mapa: 'nadie' },
    { pantalla: ['^Z', '[1]+  Stopped', '$'] },
    { pantalla: ['[1]+  Stopped', '$ fg'], padre: { senal: [18, 'SIGCONT'], estado: 'R', como: 'listo' } },
    { padre: { ...CORRE, senal: null }, mapa: 'padre' },
  ],
  'con-un-manejador': [
    { padre: { programa: 'con-manejador', renglon: 1, manejador: true } },
    { padre: { senal: [10, 'SIGUSR1'] } },
    { padre: { pila: ['main', 'registros'] } },
    { padre: { pila: ['main', 'registros', 'una_mas'], siguiente: 'una_mas', renglon: 3, senal: null } },
    { padre: { pila: ['main'], siguiente: 'fork', renglon: 1 } },
  ],
  'la-pila-se-llena': [
    {
      padre: {
        ...ANTES_DE_IMPRIMIR,
        palabra: 'fuera',
        programa: 'baja',
        renglon: 1,
        siguiente: 'baja',
        pila: ['main', 'baja'],
      },
    },
    { padre: { renglon: 2, pila: ['main', 'baja', 'baja'] } },
    { padre: { llena: true } },
    { choca: 'pila', padre: { noCabe: '8196 > 8192' } },
    {
      choca: null,
      padre: { ...MUERTO, senal: [11, 'SIGSEGV'], como: 'señal 11', noCabe: '' },
      mapa: 'nadie',
      abierto: null,
    },
  ],
  'tocar-su-ficha': [
    { padre: { programa: 'que-escribe', siguiente: '*p = 0' }, choca: 'frontera' },
    { padre: { senal: [11, 'SIGSEGV'] }, choca: null },
    { padre: { ...MUERTO, como: 'señal 11' }, mapa: 'nadie', abierto: null },
  ],
  'abrir-lo-de-otro': [
    {
      padre: { programa: 'que-abre', siguiente: 'open', compara: '0 ≠ 1000' },
      peticion: { texto: 'open(…)', hacia: 'dueno' },
    },
    { padre: { compara: '', resultado: '−1', renglon: 3, siguiente: 'fork' }, peticion: null },
    {
      padre: {
        ...ANTES_DE_IMPRIMIR,
        palabra: 'fuera',
        programa: 'passwd',
        siguiente: 'open',
        dueno: '0',
        compara: '0 = 0',
      },
      peticion: { texto: 'open(…)', hacia: 'dueno' },
    },
    {
      padre: {
        renglon: 2,
        siguiente: 'write',
        resultado: '3',
        ...conFilas(TERMINAL, SALIDA, TERMINAL, 'shadow', LIBRE, LIBRE),
      },
      peticion: { texto: 'open(…)', hacia: 'fila-3' },
    },
  ],
} as const satisfies Readonly<Record<string, readonly Cambio[]>>;

const conCambio = (estado: Estado, { padre, hijo, ...resto }: Cambio): Estado => ({
  ...estado,
  ...resto,
  padre: { ...estado.padre, ...padre },
  hijo: { ...estado.hijo, ...hijo },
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
