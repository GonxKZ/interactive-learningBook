/**
 * Una petición a Linux en x86-64, registro a registro: desde las instrucciones que preparan los datos
 * hasta el número que devuelve la función de la biblioteca.
 *
 * Los errores no están escritos caso por caso. Salen de las comprobaciones, en el orden en que las hace el
 * núcleo, así que dos datos malos a la vez dan el error de la primera.
 */

export type Peticion = 'write' | 'getpid' | 'exit' | 'inventada';
export type Direccion = 'texto' | 'ocho' | 'nucleo';

export interface Configuracion {
  readonly peticion: Peticion;
  readonly descriptor: 1 | 2 | 7;
  readonly direccion: Direccion;
  readonly cuantos: number;
  /** El núcleo rechaza las direcciones de su mitad y está preparado para que falle la copia de las demás. */
  readonly desconfia: boolean;
}

export const REGISTROS = ['rax', 'rdi', 'rsi', 'rdx', 'rcx', 'r11', 'rsp'] as const;
export type Registro = (typeof REGISTROS)[number];
/** Los que rellena el programa. A `rcx` y `r11` los pisa `syscall`, y `rsp` ya venía puesto. */
export type RegistroDeDatos = Exclude<Registro, 'rcx' | 'r11' | 'rsp'>;
export type Registros = Readonly<Record<Registro, number>>;

/** Lo que hará el núcleo en su siguiente paso. */
export type Tarea =
  | 'cambiar-de-pila'
  | 'guardar'
  | 'buscar-la-funcion'
  | 'buscar-el-archivo'
  | 'copiar'
  | 'escribir'
  | 'apuntar-el-numero'
  | 'acabar'
  | 'restaurar'
  | 'volver';

export interface Estado {
  readonly configuracion: Configuracion;
  /** Instrucción del programa por la que va, contada desde cero. */
  readonly linea: number;
  readonly nivel: 0 | 3;
  /** `null` mientras corre el programa. */
  readonly tarea: Tarea | null;
  readonly registros: Registros;
  /** El `rsp` del programa, desde que el núcleo carga el suyo hasta que lo guarda con los demás. */
  readonly pilaApuntada: number | null;
  /** La copia que hace el núcleo al entrar; `null` si no hay ninguna. */
  readonly guardados: Registros | null;
  /** Los bytes que ha copiado el núcleo en su memoria. */
  readonly bufer: string;
  readonly pantalla: string;
  /** Lo que contesta el núcleo. */
  readonly respuesta: number | null;
  /** Lo que devuelve la función de la biblioteca, ya traducido. */
  readonly resultado: number | null;
  readonly errno: number | null;
  readonly terminado: boolean;
  readonly estrellado: boolean;
}

export type Hecho =
  | { readonly tipo: 'carga'; readonly registro: RegistroDeDatos; readonly valor: number }
  | { readonly tipo: 'cruza'; readonly vuelta: number }
  | { readonly tipo: 'cambia-de-pila' | 'guarda' | 'restaura' }
  | { readonly tipo: 'encuentra-la-funcion'; readonly numero: number; readonly peticion: Peticion }
  | { readonly tipo: 'no-hay-funcion'; readonly numero: number }
  | { readonly tipo: 'encuentra-el-archivo' | 'no-hay-archivo'; readonly descriptor: number }
  | {
      readonly tipo: 'copia';
      readonly cuantos: number;
      readonly pedidos: number;
      readonly deQuien: 'programa' | 'nucleo';
    }
  | { readonly tipo: 'es-del-nucleo' | 'falla-la-copia' | 'se-estrella'; readonly direccion: number }
  | { readonly tipo: 'escribe'; readonly cuantos: number }
  | { readonly tipo: 'apunta-el-numero'; readonly pid: number }
  | { readonly tipo: 'acaba' }
  | { readonly tipo: 'vuelve'; readonly respuesta: number }
  | { readonly tipo: 'traduce'; readonly respuesta: number; readonly errno: number | null }
  | { readonly tipo: 'ya-ha-terminado'; readonly como: 'vuelto' | 'acabado' | 'estrellado' };

export interface Paso {
  readonly estado: Estado;
  readonly hecho: Hecho;
}

/** Donde el enlazador deja el programa y sus datos cuando no se le pide otra cosa. */
const DEL_CODIGO = 0x401000;
export const DEL_TEXTO = 0x402000;
export const PAGINA = 4096;
export const DEL_NUCLEO = 0xffffffff81000000;
const LA_OCHO = 8;

/** Donde deja Linux la pila de este programa si no la mueve al azar. Cambia con las variables de entorno. */
export const PILA_DEL_PROGRAMA = 0x7fffffffd6e0;
/** Una página de la zona donde Linux pone las pilas del núcleo. Cada hilo tiene la suya. */
export const PILA_DEL_NUCLEO = 0xffffc90000ab8000;

/** Las banderas al empezar: el bit 9, el de las interrupciones, y el 1, que siempre está encendido. */
const BANDERAS = 0x202;
const PID = 4137;

const NUMEROS: Readonly<Record<Peticion, number>> = { write: 1, getpid: 39, exit: 60, inventada: 9999 };
const DIRECCIONES: Readonly<Record<Direccion, number>> = {
  texto: DEL_TEXTO,
  ocho: LA_OCHO,
  nucleo: DEL_NUCLEO,
};
/** Los descriptores que un programa recibe abiertos y llevan a la pantalla. */
export const ABIERTOS: readonly number[] = [1, 2];

const EBADF = 9;
const EFAULT = 14;
const ENOSYS = 38;

export const BYTES_DEL_PROGRAMA = 'hola\nclave=tortilla\n';
export const MEMORIA_DEL_NUCLEO = 'datos de otro usuario\n';

/** Lee bytes de una página que empieza por `texto` y sigue con ceros. */
const leer = (texto: string, cuantos: number): string => texto.slice(0, cuantos).padEnd(cuantos, '\0');

export interface Instruccion {
  readonly texto: string;
  readonly bytes: number;
  /** Lo que deja en un registro; `null` en la que cruza. */
  readonly carga: { readonly registro: RegistroDeDatos; readonly valor: number } | null;
}

const poner = (registro: RegistroDeDatos, corto: string, valor: number): Instruccion => ({
  texto: `movl $${valor}, %${corto}`,
  bytes: 5,
  carga: { registro, valor },
});

function apuntar(direccion: Direccion): Instruccion {
  const textos = {
    texto: 'leaq texto(%rip), %rsi',
    ocho: 'movq $8, %rsi',
    nucleo: 'movq $0xffffffff81000000, %rsi',
  };
  return {
    texto: textos[direccion],
    bytes: 7,
    carga: { registro: 'rsi', valor: DIRECCIONES[direccion] },
  };
}

const CRUZAR: Instruccion = { texto: 'syscall', bytes: 2, carga: null };

/** Las instrucciones del programa, hasta la que entra en el núcleo. */
export function codigoDe({
  peticion,
  descriptor,
  direccion,
  cuantos,
}: Configuracion): readonly Instruccion[] {
  const numero = poner('rax', 'eax', NUMEROS[peticion]);
  if (peticion === 'getpid') return [numero, CRUZAR];
  if (peticion === 'exit') return [poner('rdi', 'edi', 0), numero, CRUZAR];
  return [poner('rdi', 'edi', descriptor), apuntar(direccion), poner('rdx', 'edx', cuantos), numero, CRUZAR];
}

/** Dónde sigue el programa cuando vuelve: la instrucción que va detrás de `syscall`. */
export const vueltaDe = (configuracion: Configuracion): number =>
  codigoDe(configuracion).reduce((direccion, { bytes }) => direccion + bytes, DEL_CODIGO);

export function iniciar(configuracion: Configuracion): Estado {
  return {
    configuracion,
    linea: 0,
    nivel: 3,
    tarea: null,
    registros: { rax: 0, rdi: 0, rsi: 0, rdx: 0, rcx: 0, r11: 0, rsp: PILA_DEL_PROGRAMA },
    pilaApuntada: null,
    guardados: null,
    bufer: '',
    pantalla: '',
    respuesta: null,
    resultado: null,
    errno: null,
    terminado: false,
    estrellado: false,
  };
}

/** El núcleo ya sabe qué contestar: lo apunta en el sitio de `rax`, para cuando restaure los registros. */
const contestar = (estado: Estado, respuesta: number): Estado => ({
  ...estado,
  tarea: 'restaurar',
  respuesta,
  guardados: estado.guardados === null ? null : { ...estado.guardados, rax: respuesta },
});

function ejecutar(estado: Estado): Paso {
  const codigo = codigoDe(estado.configuracion);
  const instruccion = codigo[estado.linea];
  const siguiente = { ...estado, linea: estado.linea + 1 };
  if (instruccion === undefined) return traducir(estado);
  if (instruccion.carga !== null) {
    const { registro, valor } = instruccion.carga;
    return {
      estado: { ...siguiente, registros: { ...estado.registros, [registro]: valor } },
      hecho: { tipo: 'carga', registro, valor },
    };
  }
  const vuelta = vueltaDe(estado.configuracion);
  return {
    estado: {
      ...siguiente,
      nivel: 0,
      tarea: 'cambiar-de-pila',
      registros: { ...estado.registros, rcx: vuelta, r11: BANDERAS },
    },
    hecho: { tipo: 'cruza', vuelta },
  };
}

function buscarLaFuncion(estado: Estado): Paso {
  const numero = estado.registros.rax;
  const { peticion } = estado.configuracion;
  if (peticion === 'inventada') {
    return { estado: contestar(estado, -ENOSYS), hecho: { tipo: 'no-hay-funcion', numero } };
  }
  const tareas = { write: 'buscar-el-archivo', getpid: 'apuntar-el-numero', exit: 'acabar' } as const;
  return {
    estado: { ...estado, tarea: tareas[peticion] },
    hecho: { tipo: 'encuentra-la-funcion', numero, peticion },
  };
}

/** Cuántos bytes seguidos se pueden leer desde una dirección. En la 8 no hay ninguno. */
function legiblesDesde(direccion: number, pedidos: number): number {
  if (direccion >= DEL_NUCLEO) return pedidos;
  return direccion === DEL_TEXTO ? PAGINA : 0;
}

function copiar(estado: Estado): Paso {
  const { rsi: direccion, rdx: pedidos } = estado.registros;
  const { desconfia } = estado.configuracion;
  const esDelNucleo = direccion >= DEL_NUCLEO;
  if (esDelNucleo && desconfia) {
    return { estado: contestar(estado, -EFAULT), hecho: { tipo: 'es-del-nucleo', direccion } };
  }
  const cuantos = Math.min(pedidos, legiblesDesde(direccion, pedidos));
  if (cuantos < pedidos && !desconfia) {
    return {
      estado: { ...estado, tarea: null, terminado: true, estrellado: true },
      hecho: { tipo: 'se-estrella', direccion: direccion + cuantos },
    };
  }
  if (cuantos < pedidos && cuantos === 0) {
    return { estado: contestar(estado, -EFAULT), hecho: { tipo: 'falla-la-copia', direccion } };
  }
  return {
    estado: {
      ...estado,
      tarea: 'escribir',
      bufer: leer(esDelNucleo ? MEMORIA_DEL_NUCLEO : BYTES_DEL_PROGRAMA, cuantos),
    },
    hecho: { tipo: 'copia', cuantos, pedidos, deQuien: esDelNucleo ? 'nucleo' : 'programa' },
  };
}

function trabajar(estado: Estado, tarea: Tarea): Paso {
  const { registros } = estado;
  switch (tarea) {
    case 'cambiar-de-pila':
      return {
        estado: {
          ...estado,
          tarea: 'guardar',
          registros: { ...registros, rsp: PILA_DEL_NUCLEO },
          pilaApuntada: registros.rsp,
        },
        hecho: { tipo: 'cambia-de-pila' },
      };
    case 'guardar':
      return {
        estado: {
          ...estado,
          tarea: 'buscar-la-funcion',
          guardados: { ...registros, rsp: estado.pilaApuntada ?? registros.rsp },
          pilaApuntada: null,
        },
        hecho: { tipo: 'guarda' },
      };
    case 'buscar-la-funcion':
      return buscarLaFuncion(estado);
    case 'buscar-el-archivo': {
      const descriptor = registros.rdi;
      return ABIERTOS.includes(descriptor)
        ? { estado: { ...estado, tarea: 'copiar' }, hecho: { tipo: 'encuentra-el-archivo', descriptor } }
        : { estado: contestar(estado, -EBADF), hecho: { tipo: 'no-hay-archivo', descriptor } };
    }
    case 'copiar':
      return copiar(estado);
    case 'escribir': {
      const cuantos = estado.bufer.length;
      return {
        estado: { ...contestar(estado, cuantos), pantalla: estado.pantalla + estado.bufer, bufer: '' },
        hecho: { tipo: 'escribe', cuantos },
      };
    }
    case 'apuntar-el-numero':
      return { estado: contestar(estado, PID), hecho: { tipo: 'apunta-el-numero', pid: PID } };
    case 'acabar':
      return { estado: { ...estado, tarea: null, terminado: true }, hecho: { tipo: 'acaba' } };
    case 'restaurar':
      return {
        estado: {
          ...estado,
          tarea: 'volver',
          registros: estado.guardados ?? registros,
          guardados: null,
        },
        hecho: { tipo: 'restaura' },
      };
    case 'volver':
      return {
        estado: { ...estado, tarea: null, nivel: 3 },
        hecho: { tipo: 'vuelve', respuesta: registros.rax },
      };
  }
}

/** La función de la biblioteca mira si el número es uno de los que quieren decir error. */
function traducir(estado: Estado): Paso {
  const respuesta = estado.registros.rax;
  const errno = respuesta < 0 && respuesta >= -4095 ? -respuesta : null;
  return {
    estado: { ...estado, resultado: errno === null ? respuesta : -1, errno, terminado: true },
    hecho: { tipo: 'traduce', respuesta, errno },
  };
}

export function dar(estado: Estado): Paso {
  if (estado.terminado) {
    const como = estado.estrellado ? 'estrellado' : estado.resultado === null ? 'acabado' : 'vuelto';
    return { estado, hecho: { tipo: 'ya-ha-terminado', como } };
  }
  return estado.tarea === null ? ejecutar(estado) : trabajar(estado, estado.tarea);
}
