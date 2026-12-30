/**
 * El núcleo del sistema operativo visto desde las llamadas que crean, transforman y conectan procesos:
 * `fork`, `execvp`, `wait`, `open`, `pipe`, `dup2`, `close`, `read`, `write` y `exit`.
 *
 * Cada paso es una llamada de un proceso. Los números de los descriptores salen de la misma regla que en
 * Unix, el más pequeño que esté libre, y por eso coinciden con los que se ven al seguir a bash.
 */
import { citarCodigo } from '#dominio/texto/marcado.ts';
import { leerOrden } from './orden.ts';
import type { OrdenSimple } from './orden.ts';
import { alAbrir, alEscribir, alLeer, alListar, cargar, pedir } from './programa.ts';
import type { PeticionDePrograma, Programa } from './programa.ts';

export interface Archivo {
  readonly nombre: string;
  readonly lineas: readonly string[];
}

export interface Configuracion {
  readonly orden: string;
  readonly archivos: readonly Archivo[];
  /** Si bash se deja abierta su copia de los extremos de escritura. */
  readonly olvidaCerrar: boolean;
  /** Líneas que caben en una tubería. */
  readonly capacidad: number;
}

/** A qué lleva un descriptor. Varios descriptores, también de procesos distintos, pueden llevar a lo mismo. */
export type Abierto =
  | { readonly id: string; readonly clase: 'terminal' }
  | {
      readonly id: string;
      readonly clase: 'archivo';
      readonly nombre: string;
      /** Línea por la que se va. La comparten todos los que llegan hasta aquí. */
      readonly posicion: number;
    }
  | { readonly id: string; readonly clase: 'lectura' | 'escritura'; readonly tuberia: string };

export interface Tuberia {
  readonly id: string;
  readonly lineas: readonly string[];
}

export interface Descriptor {
  readonly numero: number;
  readonly abierto: string;
}

export type Fin =
  | { readonly clase: 'codigo'; readonly codigo: number }
  | { readonly clase: 'senal'; readonly senal: 'SIGPIPE' | 'SIGKILL' };

type Llamada =
  | PeticionDePrograma
  | { readonly tipo: 'open'; readonly archivo: string; readonly para: 'escribir' }
  | { readonly tipo: 'pipe' }
  | { readonly tipo: 'fork'; readonly hijo: readonly Llamada[] }
  | { readonly tipo: 'close'; readonly fd: number }
  | { readonly tipo: 'dup2'; readonly de: number; readonly a: number }
  | { readonly tipo: 'execvp'; readonly palabras: readonly string[] }
  | { readonly tipo: 'wait' };

export interface Proceso {
  readonly pid: number;
  readonly padre: number;
  readonly nombre: string;
  /** Lo que le queda por pedir mientras ejecuta el código de bash. */
  readonly pendientes: readonly Llamada[];
  /** El programa que ha cargado con `execvp`; `null` mientras sigue siendo bash. */
  readonly programa: Programa | null;
  readonly descriptores: readonly Descriptor[];
  /** Cómo acabó. Mientras nadie lo recoja con `wait`, es un zombi. */
  readonly fin: Fin | null;
}

export type Recogido = Pick<Proceso, 'pid' | 'nombre'> & { readonly fin: Fin };

export interface Estado {
  readonly orden: string;
  /** Por qué no se entiende la línea, si no se entiende. */
  readonly error: string | null;
  readonly olvidaCerrar: boolean;
  readonly capacidad: number;
  readonly procesos: readonly Proceso[];
  readonly recogidos: readonly Recogido[];
  readonly abiertos: readonly Abierto[];
  readonly tuberias: readonly Tuberia[];
  readonly archivos: readonly Archivo[];
  readonly terminal: readonly string[];
  readonly siguientePid: number;
  readonly siguienteAbierto: number;
  readonly siguienteTuberia: number;
}

export type Espera =
  | { readonly clase: 'hijos' }
  | { readonly clase: 'datos'; readonly tuberia: string }
  | { readonly clase: 'hueco'; readonly tuberia: string };

export type Efecto =
  | { readonly tipo: 'pipe'; readonly lectura: number; readonly escritura: number }
  | { readonly tipo: 'fork'; readonly hijo: number }
  | { readonly tipo: 'close'; readonly fd: number; readonly ultimo: 'lectura' | 'escritura' | null }
  | { readonly tipo: 'dup2'; readonly de: number; readonly a: number }
  | {
      readonly tipo: 'open';
      readonly fd: number;
      readonly archivo: string;
      readonly como: 'leer' | 'crear' | 'vaciar';
    }
  | { readonly tipo: 'open-falla'; readonly archivo: string }
  | { readonly tipo: 'execvp'; readonly programa: string }
  | { readonly tipo: 'execvp-falla'; readonly programa: string }
  | { readonly tipo: 'wait'; readonly hijo: Recogido }
  | { readonly tipo: 'readdir'; readonly cuantos: number }
  | { readonly tipo: 'read'; readonly cuantas: number }
  | { readonly tipo: 'read-fin'; readonly de: Abierto['clase'] }
  | { readonly tipo: 'write'; readonly cuantas: number; readonly quedan: number; readonly en: string }
  | { readonly tipo: 'write-rota' }
  | { readonly tipo: 'exit'; readonly codigo: number };

export type Suceso =
  | {
      readonly tipo: 'llamada';
      readonly pid: number;
      /** Cómo se llamaba el proceso al hacerla. */
      readonly nombre: string;
      readonly llamada: string;
      readonly efecto: Efecto;
    }
  | {
      readonly tipo: 'bloqueado';
      readonly pid: number;
      readonly nombre: string;
      readonly espera: Espera;
    }
  | { readonly tipo: 'muerto'; readonly pid: number; readonly nombre: string }
  | { readonly tipo: 'ya-ha-terminado'; readonly pid: number; readonly nombre: string }
  | { readonly tipo: 'en-el-indicador'; readonly error: string | null }
  | { readonly tipo: 'es-el-interprete' }
  | { readonly tipo: 'no-existe'; readonly pid: number };

export interface Paso {
  readonly estado: Estado;
  readonly suceso: Suceso;
}

const PID_DE_BASH = 100;
const TERMINAL = 'terminal';

const primeroLibre = (ocupados: ReadonlySet<number>): number => {
  let numero = 0;
  while (ocupados.has(numero)) numero += 1;
  return numero;
};

/** Lo que hace el hijo antes de cambiar de programa: colocar en 0 y en 1 lo que toque. */
function preparacion(
  orden: OrdenSimple,
  heredados: ReadonlySet<number>,
  anterior: number | null,
  nueva: readonly [number, number] | null,
): readonly Llamada[] {
  const ocupados = new Set(heredados);
  const llamadas: Llamada[] = [];
  const cerrar = (fd: number): void => {
    llamadas.push({ tipo: 'close', fd });
    ocupados.delete(fd);
  };
  const colocar = (de: number, a: number): void => {
    llamadas.push({ tipo: 'dup2', de, a });
    cerrar(de);
  };
  if (nueva !== null) cerrar(nueva[0]);
  if (anterior !== null) colocar(anterior, 0);
  if (nueva !== null) colocar(nueva[1], 1);
  if (orden.entrada !== null) {
    llamadas.push({ tipo: 'open', archivo: orden.entrada, para: 'leer' });
    colocar(primeroLibre(ocupados), 0);
  }
  if (orden.salida !== null) {
    llamadas.push({ tipo: 'open', archivo: orden.salida, para: 'escribir' });
    colocar(primeroLibre(ocupados), 1);
  }
  return [...llamadas, { tipo: 'execvp', palabras: orden.palabras }];
}

/** Lo que hace bash con la línea, llamada a llamada: un hijo por orden y una tubería entre cada dos. */
function plan(ordenes: readonly OrdenSimple[], olvidaCerrar: boolean): readonly Llamada[] {
  const ocupados = new Set([0, 1, 2]);
  const llamadas: Llamada[] = [];
  const reservar = (): number => {
    const numero = primeroLibre(ocupados);
    ocupados.add(numero);
    return numero;
  };
  let anterior: number | null = null;
  ordenes.forEach((orden, posicion) => {
    const nueva: readonly [number, number] | null =
      posicion < ordenes.length - 1 ? [reservar(), reservar()] : null;
    if (nueva !== null) llamadas.push({ tipo: 'pipe' });
    llamadas.push({ tipo: 'fork', hijo: preparacion(orden, ocupados, anterior, nueva) });
    if (nueva !== null && !olvidaCerrar) {
      llamadas.push({ tipo: 'close', fd: nueva[1] });
      ocupados.delete(nueva[1]);
    }
    if (anterior !== null) {
      llamadas.push({ tipo: 'close', fd: anterior });
      ocupados.delete(anterior);
    }
    anterior = nueva?.[0] ?? null;
  });
  return [...llamadas, ...ordenes.map((): Llamada => ({ tipo: 'wait' }))];
}

export function iniciar({ orden, archivos, olvidaCerrar, capacidad }: Configuracion): Estado {
  const linea = leerOrden(orden);
  return {
    orden,
    error: linea.valida ? null : linea.motivo,
    olvidaCerrar,
    capacidad: Math.max(1, Math.trunc(capacidad) || 1),
    procesos: [
      {
        pid: PID_DE_BASH,
        padre: 1,
        nombre: 'bash',
        pendientes: linea.valida ? plan(linea.ordenes, olvidaCerrar) : [],
        programa: null,
        descriptores: [0, 1, 2].map((numero) => ({ numero, abierto: TERMINAL })),
        fin: null,
      },
    ],
    recogidos: [],
    abiertos: [{ id: TERMINAL, clase: 'terminal' }],
    tuberias: [],
    archivos,
    terminal: [],
    siguientePid: PID_DE_BASH + 1,
    siguienteAbierto: 1,
    siguienteTuberia: 1,
  };
}

// — Consultas ————————————————————————————————————————————————————————————————

export const esElInterprete = ({ pid }: Pick<Proceso, 'pid'>): boolean => pid === PID_DE_BASH;

const procesoDe = (estado: Estado, pid: number): Proceso | undefined =>
  estado.procesos.find((proceso) => proceso.pid === pid);

/** Su siguiente llamada. Al que ha terminado o ya no le queda trabajo le toca `null`. */
export const llamadaPendiente = ({ programa, pendientes }: Proceso): Llamada | null => {
  if (pendientes[0] !== undefined) return pendientes[0];
  return programa === null ? null : pedir(programa);
};

export const abiertoDe = (estado: Estado, proceso: Proceso, fd: number): Abierto | undefined => {
  const descriptor = proceso.descriptores.find(({ numero }) => numero === fd);
  return estado.abiertos.find(({ id }) => id === descriptor?.abierto);
};

/** Cuántos descriptores de todos los procesos llevan a ese extremo de la tubería. */
export function extremosAbiertos(estado: Estado, tuberia: string, clase: 'lectura' | 'escritura'): number {
  const abierto = estado.abiertos.find(
    (candidato) => candidato.clase === clase && candidato.tuberia === tuberia,
  );
  if (abierto === undefined) return 0;
  return estado.procesos
    .flatMap(({ descriptores }) => descriptores)
    .filter((descriptor) => descriptor.abierto === abierto.id).length;
}

const tuberiaDe = (estado: Estado, id: string): Tuberia => {
  return estado.tuberias.find((tuberia) => tuberia.id === id) ?? { id, lineas: [] };
};

/** Qué espera un proceso que no puede seguir; `null` si puede o si no le queda nada que hacer. */
export function esperaDe(estado: Estado, proceso: Proceso): Espera | null {
  const llamada = llamadaPendiente(proceso);
  if (llamada?.tipo === 'wait') {
    const hayZombi = estado.procesos.some(({ padre, fin }) => padre === proceso.pid && fin !== null);
    return hayZombi ? null : { clase: 'hijos' };
  }
  if (llamada?.tipo !== 'read' && llamada?.tipo !== 'write') return null;
  const abierto = abiertoDe(estado, proceso, llamada.fd);
  if (abierto?.clase === 'lectura') {
    const vacia = tuberiaDe(estado, abierto.tuberia).lineas.length === 0;
    const alguienEscribe = extremosAbiertos(estado, abierto.tuberia, 'escritura') > 0;
    return vacia && alguienEscribe ? { clase: 'datos', tuberia: abierto.tuberia } : null;
  }
  if (abierto?.clase === 'escritura') {
    const llena = tuberiaDe(estado, abierto.tuberia).lineas.length >= estado.capacidad;
    const alguienLee = extremosAbiertos(estado, abierto.tuberia, 'lectura') > 0;
    return llena && alguienLee ? { clase: 'hueco', tuberia: abierto.tuberia } : null;
  }
  return null;
}

export const puedenAvanzar = (estado: Estado): readonly number[] =>
  estado.procesos
    .filter((proceso) => llamadaPendiente(proceso) !== null && esperaDe(estado, proceso) === null)
    .map(({ pid }) => pid);

export function escribirLlamada(llamada: Llamada): string {
  switch (llamada.tipo) {
    case 'pipe':
      return 'pipe(t)';
    case 'fork':
      return 'fork()';
    case 'close':
      return `close(${llamada.fd})`;
    case 'dup2':
      return `dup2(${llamada.de}, ${llamada.a})`;
    case 'open':
      return `open("${llamada.archivo}")`;
    case 'execvp':
      return `execvp("${llamada.palabras.join(' ')}")`;
    case 'wait':
      return 'wait()';
    case 'readdir':
      return 'readdir()';
    case 'read':
      return `read(${llamada.fd})`;
    case 'write':
      return `write(${llamada.fd})`;
    case 'exit':
      return `exit(${llamada.codigo})`;
  }
}

// — Cambios ——————————————————————————————————————————————————————————————————

const conProceso = (estado: Estado, pid: number, cambio: Partial<Proceso>): Estado => ({
  ...estado,
  procesos: estado.procesos.map((proceso) => (proceso.pid === pid ? { ...proceso, ...cambio } : proceso)),
});

/**
 * Olvida los archivos abiertos y las tuberías a los que ya no llega ningún descriptor. La terminal no se
 * pierde nunca, porque bash conserva los suyos.
 */
function limpiar(estado: Estado): Estado {
  const alcanzados = new Set(
    estado.procesos.flatMap(({ descriptores }) => descriptores.map(({ abierto }) => abierto)),
  );
  const abiertos = estado.abiertos.filter(({ id }) => alcanzados.has(id));
  const tuberias = estado.tuberias.filter(({ id }) =>
    abiertos.some((abierto) => 'tuberia' in abierto && abierto.tuberia === id),
  );
  return { ...estado, abiertos, tuberias };
}

const terminar = (estado: Estado, pid: number, fin: Fin): Estado =>
  limpiar(conProceso(estado, pid, { fin, descriptores: [], pendientes: [], programa: null }));

const poner = (descriptores: readonly Descriptor[], nuevo: Descriptor): readonly Descriptor[] =>
  [...descriptores.filter(({ numero }) => numero !== nuevo.numero), nuevo].sort(
    (uno, otro) => uno.numero - otro.numero,
  );

const libre = ({ descriptores }: Proceso): number =>
  primeroLibre(new Set(descriptores.map(({ numero }) => numero)));

interface Hecho {
  readonly estado: Estado;
  readonly efecto: Efecto;
}

/** El hijo de bash avisa por la terminal y acaba sin haber cambiado de programa. */
const rendirse = (estado: Estado, pid: number, mensaje: string, codigo: number): Estado =>
  conProceso(estado, pid, {
    programa: null,
    pendientes: [
      { tipo: 'write', fd: 2, lineas: [mensaje] },
      { tipo: 'exit', codigo },
    ],
  });

function abrir(estado: Estado, proceso: Proceso, archivo: string, para: 'leer' | 'escribir'): Hecho {
  const existe = estado.archivos.some(({ nombre }) => nombre === archivo);
  if (para === 'leer' && !existe) {
    const quien = proceso.programa === null ? 'bash' : proceso.nombre;
    return {
      estado: rendirse(estado, proceso.pid, `${quien}: ${archivo}: No existe el archivo`, 1),
      efecto: { tipo: 'open-falla', archivo },
    };
  }
  const fd = libre(proceso);
  const id = `abierto-${estado.siguienteAbierto}`;
  const vacio = { nombre: archivo, lineas: [] };
  const archivos =
    para === 'leer'
      ? estado.archivos
      : existe
        ? estado.archivos.map((otro) => (otro.nombre === archivo ? vacio : otro))
        : [...estado.archivos, vacio];
  const abierto: Abierto = { id, clase: 'archivo', nombre: archivo, posicion: 0 };
  return {
    estado: conProceso(
      {
        ...estado,
        archivos,
        abiertos: [...estado.abiertos, abierto],
        siguienteAbierto: estado.siguienteAbierto + 1,
      },
      proceso.pid,
      {
        descriptores: poner(proceso.descriptores, { numero: fd, abierto: id }),
        ...(proceso.programa === null ? {} : { programa: alAbrir(proceso.programa, fd) }),
      },
    ),
    efecto: {
      tipo: 'open',
      fd,
      archivo,
      como: para === 'leer' ? 'leer' : existe ? 'vaciar' : 'crear',
    },
  };
}

function abrirTuberia(estado: Estado, proceso: Proceso): Hecho {
  const tuberia = `tuberia-${estado.siguienteTuberia}`;
  const lectura = libre(proceso);
  const conLectura = poner(proceso.descriptores, { numero: lectura, abierto: `${tuberia}/lectura` });
  const escritura = primeroLibre(new Set(conLectura.map(({ numero }) => numero)));
  return {
    estado: conProceso(
      {
        ...estado,
        tuberias: [...estado.tuberias, { id: tuberia, lineas: [] }],
        abiertos: [
          ...estado.abiertos,
          { id: `${tuberia}/lectura`, clase: 'lectura', tuberia },
          { id: `${tuberia}/escritura`, clase: 'escritura', tuberia },
        ],
        siguienteTuberia: estado.siguienteTuberia + 1,
      },
      proceso.pid,
      { descriptores: poner(conLectura, { numero: escritura, abierto: `${tuberia}/escritura` }) },
    ),
    efecto: { tipo: 'pipe', lectura, escritura },
  };
}

function leer(estado: Estado, proceso: Proceso, fd: number): Hecho {
  const abierto = abiertoDe(estado, proceso, fd);
  const entregar = (despues: Estado, lineas: readonly string[] | null): Estado =>
    proceso.programa === null
      ? despues
      : conProceso(despues, proceso.pid, { programa: alLeer(proceso.programa, lineas) });

  if (abierto?.clase === 'lectura') {
    const { lineas } = tuberiaDe(estado, abierto.tuberia);
    if (lineas.length > 0) {
      const tuberias = estado.tuberias.map((otra) =>
        otra.id === abierto.tuberia ? { ...otra, lineas: [] } : otra,
      );
      return {
        estado: entregar({ ...estado, tuberias }, lineas),
        efecto: { tipo: 'read', cuantas: lineas.length },
      };
    }
  }
  if (abierto?.clase === 'archivo') {
    const archivo = estado.archivos.find(({ nombre }) => nombre === abierto.nombre);
    const lineas = archivo?.lineas.slice(abierto.posicion) ?? [];
    if (lineas.length > 0) {
      const posicion = abierto.posicion + lineas.length;
      const abiertos = estado.abiertos.map((otro) =>
        otro.id === abierto.id ? { ...abierto, posicion } : otro,
      );
      return {
        estado: entregar({ ...estado, abiertos }, lineas),
        efecto: { tipo: 'read', cuantas: lineas.length },
      };
    }
  }
  return {
    estado: entregar(estado, null),
    efecto: { tipo: 'read-fin', de: abierto?.clase ?? 'terminal' },
  };
}

function escribir(estado: Estado, proceso: Proceso, fd: number, lineas: readonly string[]): Hecho {
  const abierto = abiertoDe(estado, proceso, fd);
  const anotar = (despues: Estado, cuantas: number, en: string): Hecho => ({
    estado:
      proceso.programa === null
        ? despues
        : conProceso(despues, proceso.pid, { programa: alEscribir(proceso.programa, cuantas) }),
    efecto: { tipo: 'write', cuantas, quedan: lineas.length - cuantas, en },
  });

  if (abierto?.clase === 'escritura') {
    if (extremosAbiertos(estado, abierto.tuberia, 'lectura') === 0) {
      return {
        estado: terminar(estado, proceso.pid, { clase: 'senal', senal: 'SIGPIPE' }),
        efecto: { tipo: 'write-rota' },
      };
    }
    const dentro = tuberiaDe(estado, abierto.tuberia).lineas;
    const caben = lineas.slice(0, estado.capacidad - dentro.length);
    const tuberias = estado.tuberias.map((otra) =>
      otra.id === abierto.tuberia ? { ...otra, lineas: [...dentro, ...caben] } : otra,
    );
    return anotar({ ...estado, tuberias }, caben.length, 'la tubería');
  }
  if (abierto?.clase === 'archivo') {
    const posicion = abierto.posicion + lineas.length;
    const archivos = estado.archivos.map((otro) =>
      otro.nombre === abierto.nombre
        ? {
            ...otro,
            lineas: [...otro.lineas.slice(0, abierto.posicion), ...lineas, ...otro.lineas.slice(posicion)],
          }
        : otro,
    );
    const abiertos = estado.abiertos.map((otro) =>
      otro.id === abierto.id ? { ...abierto, posicion } : otro,
    );
    return anotar({ ...estado, archivos, abiertos }, lineas.length, citarCodigo(abierto.nombre));
  }
  return anotar({ ...estado, terminal: [...estado.terminal, ...lineas] }, lineas.length, 'la terminal');
}

function cerrar(estado: Estado, proceso: Proceso, fd: number): Hecho {
  const abierto = abiertoDe(estado, proceso, fd);
  const despues = limpiar(
    conProceso(estado, proceso.pid, {
      descriptores: proceso.descriptores.filter(({ numero }) => numero !== fd),
    }),
  );
  const ultimo =
    (abierto?.clase === 'lectura' || abierto?.clase === 'escritura') &&
    extremosAbiertos(despues, abierto.tuberia, abierto.clase) === 0
      ? abierto.clase
      : null;
  return { estado: despues, efecto: { tipo: 'close', fd, ultimo } };
}

function recoger(estado: Estado, proceso: Proceso): Hecho {
  const hijo = estado.procesos.find(({ padre, fin }) => padre === proceso.pid && fin !== null);
  // `esperaDe` ya ha comprobado que hay un zombi; sin él, `wait` no se habría podido pedir.
  const recogido: Recogido = {
    pid: hijo?.pid ?? 0,
    nombre: hijo?.nombre ?? '',
    fin: hijo?.fin ?? { clase: 'codigo', codigo: 0 },
  };
  return {
    estado: {
      ...estado,
      procesos: estado.procesos.filter(({ pid }) => pid !== recogido.pid),
      recogidos: [...estado.recogidos, recogido],
    },
    efecto: { tipo: 'wait', hijo: recogido },
  };
}

function hacer(estado: Estado, proceso: Proceso, llamada: Llamada): Hecho {
  const { pid } = proceso;
  switch (llamada.tipo) {
    case 'pipe':
      return abrirTuberia(estado, proceso);
    case 'fork': {
      const hijo: Proceso = {
        ...proceso,
        pid: estado.siguientePid,
        padre: pid,
        pendientes: llamada.hijo,
      };
      return {
        estado: {
          ...estado,
          procesos: [...estado.procesos, hijo],
          siguientePid: estado.siguientePid + 1,
        },
        efecto: { tipo: 'fork', hijo: hijo.pid },
      };
    }
    case 'close':
      return cerrar(estado, proceso, llamada.fd);
    case 'dup2': {
      const origen = proceso.descriptores.find(({ numero }) => numero === llamada.de);
      const abierto = origen?.abierto ?? TERMINAL;
      return {
        estado: limpiar(
          conProceso(estado, pid, {
            descriptores: poner(proceso.descriptores, { numero: llamada.a, abierto }),
          }),
        ),
        efecto: { tipo: 'dup2', de: llamada.de, a: llamada.a },
      };
    }
    case 'open':
      return abrir(estado, proceso, llamada.archivo, llamada.para);
    case 'execvp': {
      const programa = cargar(llamada.palabras);
      const nombre = llamada.palabras[0] ?? '';
      if (programa === null) {
        return {
          estado: rendirse(estado, pid, `bash: ${nombre}: orden no encontrada`, 127),
          efecto: { tipo: 'execvp-falla', programa: nombre },
        };
      }
      return {
        estado: conProceso(estado, pid, { nombre, programa }),
        efecto: { tipo: 'execvp', programa: nombre },
      };
    }
    case 'wait':
      return recoger(estado, proceso);
    case 'readdir': {
      const nombres = estado.archivos.map(({ nombre }) => nombre).sort();
      const { programa } = proceso;
      return {
        estado:
          programa === null ? estado : conProceso(estado, pid, { programa: alListar(programa, nombres) }),
        efecto: { tipo: 'readdir', cuantos: nombres.length },
      };
    }
    case 'read':
      return leer(estado, proceso, llamada.fd);
    case 'write':
      return escribir(estado, proceso, llamada.fd, llamada.lineas);
    case 'exit':
      return {
        estado: terminar(estado, pid, { clase: 'codigo', codigo: llamada.codigo }),
        efecto: { tipo: 'exit', codigo: llamada.codigo },
      };
  }
}

/** El proceso hace su siguiente llamada, si puede. */
export function avanzar(estado: Estado, pid: number): Paso {
  const proceso = procesoDe(estado, pid);
  if (proceso === undefined) return { estado, suceso: { tipo: 'no-existe', pid } };
  const { nombre } = proceso;
  if (proceso.fin !== null) return { estado, suceso: { tipo: 'ya-ha-terminado', pid, nombre } };
  const llamada = llamadaPendiente(proceso);
  if (llamada === null) return { estado, suceso: { tipo: 'en-el-indicador', error: estado.error } };
  const espera = esperaDe(estado, proceso);
  if (espera !== null) return { estado, suceso: { tipo: 'bloqueado', pid, nombre, espera } };

  const [, ...pendientes] = proceso.pendientes;
  const listo = { ...proceso, pendientes };
  const { estado: despues, efecto } = hacer(conProceso(estado, pid, { pendientes }), listo, llamada);
  return {
    estado: despues,
    suceso: { tipo: 'llamada', pid, nombre, llamada: escribirLlamada(llamada), efecto },
  };
}

/** Lo que hace `kill -KILL` con uno de los hijos. */
export function matar(estado: Estado, pid: number): Paso {
  const proceso = procesoDe(estado, pid);
  if (proceso === undefined) return { estado, suceso: { tipo: 'no-existe', pid } };
  const { nombre, fin } = proceso;
  if (esElInterprete(proceso)) return { estado, suceso: { tipo: 'es-el-interprete' } };
  if (fin !== null) return { estado, suceso: { tipo: 'ya-ha-terminado', pid, nombre } };
  return {
    estado: terminar(estado, pid, { clase: 'senal', senal: 'SIGKILL' }),
    suceso: { tipo: 'muerto', pid, nombre },
  };
}
