/**
 * Una jerarquía de cachés de datos como función pura: recibe la configuración, el estado y un acceso, y
 * devuelve el estado nuevo y lo ocurrido, suceso a suceso. La usan las mesas del laboratorio 2 y los
 * laboratorios 8 y 10.
 *
 * Qué modela:
 * - La geometría de cada nivel: bytes, vías y bytes por línea. El conjunto lo eligen los bits de la
 *   dirección que van justo encima del desplazamiento, así que el número de conjuntos es potencia de dos.
 * - El reemplazo: LRU, pseudo-LRU en árbol, FIFO y al azar con semilla. Una línea nueva ocupa primero una
 *   vía libre, la de número más bajo; solo si no queda ninguna decide la política.
 * - La escritura diferida (la línea se marca sucia y baja al salir) o inmediata (cada escritura baja en el
 *   acto), con o sin reserva en escritura (traer la línea antes de escribir en ella o dejar pasar la
 *   escritura hacia abajo).
 * - Varios niveles. Cada nivel por debajo del primero declara qué guarda de los de encima: inclusiva
 *   (todo, y lo que echa lo pierden también ellos), exclusiva (solo lo que echa el de justo encima, que se
 *   lo lleva de vuelta cuando lo pide) o no inclusiva (ni lo uno ni lo otro). Todos los niveles usan
 *   líneas del mismo tamaño.
 * - La clase de cada fallo, con el método de Hill y Smith (1989): la misma caché con una sola fila
 *   (totalmente asociativa), con LRU y el mismo número de líneas, recibe las mismas peticiones. Si nunca
 *   había estado la línea, el fallo es de primera vez; si la equivalente la tiene, de conflicto; si
 *   tampoco, de capacidad. Una cuarta clase, inclusión, separa los fallos en líneas que el nivel perdió
 *   porque las echó uno de abajo inclusivo.
 *
 * Un acceso que cruza el borde entre dos líneas se busca línea a línea, en orden de dirección, y todas
 * pasan por la caché. Para las cuentas es un solo acceso, y falla si falla alguna de sus líneas: así lo
 * cuenta cachegrind (manual de Valgrind 3.26, §5.8.1, «Cache Simulation Specifics»). Una modificación
 * (`inc` sobre memoria, la «M» de `lackey`) es una lectura seguida de una escritura que siempre acierta,
 * y también cuenta una vez.
 *
 * Lo que no modela: datos (solo qué línea está dónde), tiempos, prebúsqueda, varios núcleos ni cachés
 * de instrucciones.
 */
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';

export type Reemplazo = 'lru' | 'arbol' | 'fifo' | 'azar';
export type Escritura = 'diferida' | 'inmediata';
export type Inclusion = 'inclusiva' | 'exclusiva' | 'no-inclusiva';
export type TipoDeAcceso = 'lectura' | 'escritura' | 'modificacion';
export type ClaseDeFallo = 'primera-vez' | 'capacidad' | 'conflicto' | 'inclusion';
/** Un nivel, por su posición contando desde 0, que es el más cercano al núcleo; o la memoria. */
export type Procedencia = number | 'memoria';
/** Para qué se busca una línea: para leerla, para escribir en ella o para guardar la que baja de arriba. */
export type Proposito = 'leer' | 'escribir' | 'guardar';
/** Por qué un nivel manda una escritura hacia abajo. */
export type MotivoDeEnvio = 'inmediata' | 'sin-reserva' | 'expulsion';

export const REEMPLAZOS: readonly Reemplazo[] = ['lru', 'arbol', 'fifo', 'azar'];
export const ESCRITURAS: readonly Escritura[] = ['diferida', 'inmediata'];
export const INCLUSIONES: readonly Inclusion[] = ['inclusiva', 'exclusiva', 'no-inclusiva'];
export const TIPOS_DE_ACCESO: readonly TipoDeAcceso[] = ['lectura', 'escritura', 'modificacion'];
export const CLASES_DE_FALLO: readonly ClaseDeFallo[] = [
  'primera-vez',
  'capacidad',
  'conflicto',
  'inclusion',
];

/** Líneas que puede tener un nivel como mucho: 128 MiB con líneas de 64 bytes. */
export const MAXIMO_DE_LINEAS = 2 ** 21;
/** Bytes que puede pedir un acceso como mucho. `lackey` no apunta ninguno de más de 512. */
export const MAXIMO_DE_BYTES_POR_ACCESO = 4096;

export interface Geometria {
  /** Lo que guarda, en bytes. */
  readonly bytes: number;
  /** Cuántas líneas caben en cada conjunto. */
  readonly vias: number;
  readonly bytesPorLinea: number;
}

export interface Nivel extends Geometria {
  /** Cómo se llama en las narraciones: «L1d». */
  readonly nombre: string;
  readonly reemplazo: Reemplazo;
  readonly escritura: Escritura;
  /** Si un fallo de escritura trae la línea antes de escribir en ella. */
  readonly reservaEnEscritura: boolean;
}

export interface NivelDeAbajo extends Nivel {
  /** Qué guarda de lo que tienen los niveles de encima. */
  readonly inclusion: Inclusion;
}

export interface ConfiguracionDeCache {
  /** Del más cercano al núcleo al más lejano. Detrás del último está la memoria. */
  readonly niveles: readonly [Nivel, ...NivelDeAbajo[]];
  /** Semilla del reemplazo al azar. */
  readonly semilla: number;
  /**
   * Si se averigua la clase de cada fallo. Por omisión, sí. Cuesta guardar la caché equivalente y las
   * líneas que han pasado por cada nivel, que en una L3 de 16 MiB son muchas.
   */
  readonly clasificar?: boolean;
}

export interface Acceso {
  readonly tipo: TipoDeAcceso;
  readonly direccion: number;
  readonly bytes: number;
}

/** Una línea guardada en una vía: su etiqueta y si tiene escrituras que la memoria aún no ha visto. */
export interface Via {
  readonly etiqueta: number;
  readonly sucia: boolean;
}

export interface Conjunto {
  /** `null` es una vía libre. */
  readonly vias: readonly (Via | null)[];
  /**
   * Las vías ocupadas, de la más reciente a la más antigua: por uso con LRU y por llegada con FIFO. La
   * última es la próxima en salir. Vacía con las otras políticas.
   */
  readonly orden: readonly number[];
  /**
   * Los bits del pseudo-LRU en árbol, por niveles desde la raíz: 0 manda la próxima víctima a la mitad
   * izquierda, 1 a la derecha. Vacía con las otras políticas.
   */
  readonly arbol: readonly (0 | 1)[];
}

export interface CuentasDeNivel {
  readonly consultas: number;
  readonly aciertos: number;
  readonly fallos: number;
  /** Fallos de cada clase; todo a cero si no se clasifican. */
  readonly porClase: Readonly<Record<ClaseDeFallo, number>>;
  /** Líneas echadas por el reemplazo, y cuántas de ellas iban sucias. */
  readonly expulsiones: number;
  readonly expulsionesSucias: number;
  /** Líneas perdidas porque las echó un nivel inclusivo de abajo. */
  readonly invalidaciones: number;
}

export interface EstadoDeNivel {
  readonly conjuntos: readonly Conjunto[];
  /** Líneas de la caché equivalente totalmente asociativa, de la usada más recientemente a la que menos. */
  readonly equivalente: readonly number[];
  /** Líneas que han estado alguna vez en este nivel, de menor a mayor. */
  readonly vistas: readonly number[];
  /** Líneas que este nivel perdió porque las echó uno de abajo inclusivo y que aún no han vuelto. */
  readonly quitadas: readonly number[];
  readonly cuentas: CuentasDeNivel;
}

export interface Cuentas {
  readonly accesos: number;
  /** Accesos que fallan en el primer nivel, contando una vez los que cruzan una línea. */
  readonly fallos: number;
  /** Líneas traídas de la memoria. */
  readonly lineasDeMemoria: number;
  /** Escrituras que llegan a la memoria: por escritura inmediata, sin reserva o al echar una línea sucia. */
  readonly escriturasEnMemoria: number;
}

export interface EstadoDeCache {
  readonly niveles: readonly [EstadoDeNivel, ...EstadoDeNivel[]];
  readonly azar: Azar;
  readonly cuentas: Cuentas;
}

/** Un nivel busca una línea en el conjunto que le toca. */
export interface Consulta {
  readonly tipo: 'consulta';
  readonly nivel: number;
  readonly linea: number;
  readonly conjunto: number;
  readonly etiqueta: number;
  /** La vía en la que estaba, o `null` si no estaba. */
  readonly via: number | null;
  /** Por qué no estaba; `null` si estaba o si no se clasifican los fallos. */
  readonly clase: ClaseDeFallo | null;
  readonly para: Proposito;
}

/** Un nivel decide en qué vía guardará una línea. */
export interface Eleccion {
  readonly tipo: 'eleccion';
  readonly nivel: number;
  readonly conjunto: number;
  readonly via: number;
  /** `libre` si la vía estaba vacía; si no, la política que ha elegido a quién echar. */
  readonly criterio: 'libre' | Reemplazo;
}

/** El reemplazo echa una línea de su vía. */
export interface Expulsion {
  readonly tipo: 'expulsion';
  readonly nivel: number;
  readonly linea: number;
  readonly via: number;
  /** Si sale con escrituras que la memoria no ha visto, suyas o de los niveles de encima. */
  readonly sucia: boolean;
}

/** Un nivel pierde una línea porque la ha echado `por`, un nivel inclusivo de abajo. */
export interface Invalidacion {
  readonly tipo: 'invalidacion';
  readonly nivel: number;
  readonly linea: number;
  readonly via: number;
  readonly sucia: boolean;
  readonly por: number;
}

/** Un nivel exclusivo entrega una línea al de encima y se queda sin ella. */
export interface Subida {
  readonly tipo: 'subida';
  readonly nivel: number;
  readonly linea: number;
  readonly via: number;
  readonly sucia: boolean;
}

/** Una línea queda guardada en una vía. */
export interface Relleno {
  readonly tipo: 'relleno';
  readonly nivel: number;
  readonly linea: number;
  readonly via: number;
  readonly sucia: boolean;
  /** Quién la entrega: un nivel de abajo, uno de arriba que la echa, o la memoria. */
  readonly desde: Procedencia;
}

/** Se escribe en una línea que ya está en su vía. */
export interface EscrituraEnLinea {
  readonly tipo: 'escritura';
  readonly nivel: number;
  readonly linea: number;
  readonly via: number;
  /** Si queda sucia: con escritura diferida, sí; con inmediata, la escritura baja y la línea sigue limpia. */
  readonly ensucia: boolean;
}

/** Un nivel manda una escritura al de abajo o a la memoria. */
export interface Envio {
  readonly tipo: 'envio';
  readonly nivel: number;
  readonly linea: number;
  readonly hacia: Procedencia;
  readonly motivo: MotivoDeEnvio;
}

/** El acceso ha terminado. */
export interface Fin {
  readonly tipo: 'fin';
  /** Si ha fallado en el primer nivel alguna de sus líneas. */
  readonly fallo: boolean;
}

export type SucesoDeCache =
  Consulta | Eleccion | Expulsion | Invalidacion | Subida | Relleno | EscrituraEnLinea | Envio | Fin;

export interface LineaResuelta {
  readonly linea: number;
  /** Dónde estaba al llegar el acceso, o adónde ha ido a parar una escritura que no reserva. */
  readonly desde: Procedencia;
}

export interface Ocurrido {
  /** Si ha fallado en el primer nivel alguna de sus líneas. */
  readonly fallo: boolean;
  /** Las líneas que toca, en orden de dirección: una, o más si cruza un borde. */
  readonly lineas: readonly LineaResuelta[];
  /** Todo lo que ha pasado, en orden. El último es siempre el `fin`. */
  readonly sucesos: readonly SucesoDeCache[];
}

export interface TrasElAcceso {
  readonly estado: EstadoDeCache;
  readonly ocurrido: Ocurrido;
}

export interface TrasLosAccesos {
  readonly estado: EstadoDeCache;
  readonly ocurridos: readonly Ocurrido[];
}

export interface DireccionPartida {
  /** Número de la línea de memoria: la dirección sin el desplazamiento. */
  readonly linea: number;
  readonly etiqueta: number;
  readonly conjunto: number;
  readonly desplazamiento: number;
}

export interface Ubicacion {
  readonly conjunto: number;
  readonly via: number;
  readonly sucia: boolean;
}

const L1D_ZEN4: Nivel = {
  nombre: 'L1d',
  bytes: 32 * 1024,
  vias: 8,
  bytesPorLinea: 64,
  reemplazo: 'lru',
  escritura: 'diferida',
  reservaEnEscritura: true,
};

/**
 * Los tres niveles de datos de un núcleo Zen 4 como el Ryzen 9 8945HS en el que se escribe este libro.
 *
 * - L1d: 32 KiB, 8 vías, escritura diferida (AMD, «Software Optimization Guide for the AMD Zen4
 *   Microarchitecture», 57647, §2.6.2, p. 17).
 * - L2: 1 MiB, 8 vías, diferida e inclusiva de las L1 del núcleo (§2.6.3, p. 19).
 * - L3: 16 MiB y 16 vías en este procesador (`lscpu -C`), diferida y llena con lo que echa la L2; si la
 *   lee un solo núcleo, la línea sale de la L3 al subir (§2.6.4, p. 19). Para un núcleo es exclusiva.
 * - Líneas de 64 bytes en los tres (`lscpu -C`).
 *
 * AMD no dice qué política de reemplazo usan la L1d y la L2 ni si reservan en escritura. El modelo usa
 * LRU, que es la que declara para la L1 de instrucciones (§2.6.1, p. 17), y reserva, como cachegrind.
 */
export const NIVELES_ZEN4: readonly [Nivel, ...NivelDeAbajo[]] = [
  L1D_ZEN4,
  { ...L1D_ZEN4, nombre: 'L2', bytes: 1024 * 1024, inclusion: 'inclusiva' },
  { ...L1D_ZEN4, nombre: 'L3', bytes: 16 * 1024 * 1024, vias: 16, inclusion: 'exclusiva' },
];

// ---------------------------------------------------------------------------------------------------
// Geometría

function esPotenciaDeDos(numero: number): boolean {
  if (!Number.isSafeInteger(numero) || numero < 1) return false;
  let resto = numero;
  while (resto % 2 === 0) resto /= 2;
  return resto === 1;
}

function logaritmoEnBase2(potencia: number): number {
  let bits = 0;
  for (let resto = potencia; resto > 1; resto /= 2) bits += 1;
  return bits;
}

export function conjuntosDe({ bytes, vias, bytesPorLinea }: Geometria): number {
  return bytes / (vias * bytesPorLinea);
}

export function lineasDe({ bytes, bytesPorLinea }: Geometria): number {
  return bytes / bytesPorLinea;
}

/** Cuántos bits de la dirección son desplazamiento dentro de la línea y cuántos eligen el conjunto. */
export function bitsDe(geometria: Geometria): { readonly desplazamiento: number; readonly indice: number } {
  return {
    desplazamiento: logaritmoEnBase2(geometria.bytesPorLinea),
    indice: logaritmoEnBase2(conjuntosDe(geometria)),
  };
}

export function partirDireccion(geometria: Geometria, direccion: number): DireccionPartida {
  const linea = Math.floor(direccion / geometria.bytesPorLinea);
  const conjuntos = conjuntosDe(geometria);
  return {
    linea,
    etiqueta: Math.floor(linea / conjuntos),
    conjunto: linea % conjuntos,
    desplazamiento: direccion % geometria.bytesPorLinea,
  };
}

/** Las líneas de memoria que toca un acceso, de la primera a la última. */
export function lineasDelAcceso(bytesPorLinea: number, { direccion, bytes }: Acceso): readonly number[] {
  const primera = Math.floor(direccion / bytesPorLinea);
  const ultima = Math.floor((direccion + bytes - 1) / bytesPorLinea);
  return Array.from({ length: ultima - primera + 1 }, (_, desplazamiento) => primera + desplazamiento);
}

// ---------------------------------------------------------------------------------------------------
// Lo que no vale

const ORDINALES = ['primer', 'segundo', 'tercer', 'cuarto', 'quinto', 'sexto', 'séptimo', 'octavo'];

/** Cómo se nombra un nivel dentro de una frase: «L2» o «el segundo nivel». */
function quien({ nombre }: Nivel, indice: number): string {
  if (nombre.trim() !== '') return `«${nombre}»`;
  const ordinal = ORDINALES[indice];
  return ordinal === undefined ? `el nivel ${indice + 1}` : `el ${ordinal} nivel`;
}

const conMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);
/** «de «L2»» o «del segundo nivel». */
const de = (nivel: Nivel, indice: number): string => {
  const nombre = quien(nivel, indice);
  return nombre.startsWith('el ') ? `del ${nombre.slice(3)}` : `de ${nombre}`;
};
const enPlural = (cuantas: number, singular: string, plural: string): string =>
  `${cuantas} ${cuantas === 1 ? singular : plural}`;

function defectosDeGeometria(nivel: Nivel, indice: number): string[] {
  const { bytes, vias, bytesPorLinea } = nivel;
  const sujeto = conMayuscula(quien(nivel, indice));
  const defectos: string[] = [];
  if (!esPotenciaDeDos(bytesPorLinea)) {
    defectos.push(
      `Las líneas ${de(nivel, indice)} miden ${bytesPorLinea} bytes, y tienen que medir una potencia de dos.`,
    );
  }
  if (!Number.isSafeInteger(vias) || vias < 1) {
    defectos.push(`${sujeto} necesita un número entero de vías desde 1, y tiene ${vias}.`);
  }
  if (!Number.isSafeInteger(bytes) || bytes < 1) {
    defectos.push(`${sujeto} necesita un tamaño entero en bytes, mayor que cero, y tiene ${bytes}.`);
  }
  if (defectos.length > 0) return defectos;
  if (bytes % (vias * bytesPorLinea) !== 0) {
    return [
      `${sujeto} no se reparte en conjuntos enteros: ${bytes} bytes no son un múltiplo de ` +
        `${enPlural(vias, 'vía', 'vías')} de ${bytesPorLinea} bytes.`,
    ];
  }
  const conjuntos = conjuntosDe(nivel);
  if (!esPotenciaDeDos(conjuntos)) {
    return [
      `${sujeto} tiene ${conjuntos} conjuntos, y el número de conjuntos tiene que ser una potencia de dos.`,
    ];
  }
  const lineas = lineasDe(nivel);
  if (lineas > MAXIMO_DE_LINEAS) {
    return [`${sujeto} tiene ${lineas} líneas, y este modelo admite como mucho ${MAXIMO_DE_LINEAS}.`];
  }
  return [];
}

function defectosDePoliticas(nivel: Nivel, indice: number): string[] {
  const sujeto = conMayuscula(quien(nivel, indice));
  const defectos: string[] = [];
  if (!REEMPLAZOS.includes(nivel.reemplazo)) {
    defectos.push(`${sujeto} no sabe reemplazar con «${nivel.reemplazo}»: sabe lru, arbol, fifo y azar.`);
  } else if (
    nivel.reemplazo === 'arbol' &&
    Number.isSafeInteger(nivel.vias) &&
    !esPotenciaDeDos(nivel.vias)
  ) {
    defectos.push(
      `El pseudo-LRU en árbol ${de(nivel, indice)} necesita un número de vías que sea potencia de dos, ` +
        `y tiene ${nivel.vias}.`,
    );
  }
  if (!ESCRITURAS.includes(nivel.escritura)) {
    defectos.push(`${sujeto} no sabe escribir de forma «${nivel.escritura}»: sabe diferida e inmediata.`);
  }
  if (typeof nivel.reservaEnEscritura !== 'boolean') {
    defectos.push(`${sujeto} tiene que decir con sí o no si reserva en escritura.`);
  }
  return defectos;
}

const esInclusion = (valor: unknown): valor is Inclusion =>
  INCLUSIONES.some((inclusion) => inclusion === valor);

/** Lo que tiene que ver con el nivel de encima: la inclusión y el tamaño de línea. */
function defectosDeLaRelacion(niveles: readonly Nivel[], indice: number): string[] {
  const nivel = niveles[indice];
  const primero = niveles[0];
  if (nivel === undefined || primero === undefined) return [];
  const inclusion: unknown = 'inclusion' in nivel ? nivel.inclusion : undefined;
  if (indice === 0) {
    return inclusion === undefined
      ? []
      : ['El primer nivel no tiene ningún nivel encima: sobra su «inclusion».'];
  }
  const defectos: string[] = [];
  const sujeto = conMayuscula(quien(nivel, indice));
  const arriba = niveles[indice - 1];
  if (inclusion === undefined) {
    defectos.push(`${sujeto} tiene que decir qué guarda de los niveles de encima: le falta «inclusion».`);
  } else if (!esInclusion(inclusion)) {
    const cual = typeof inclusion === 'string' ? inclusion : typeof inclusion;
    defectos.push(
      `${sujeto} no entiende la inclusión «${cual}»: puede ser inclusiva, exclusiva o no-inclusiva.`,
    );
  } else if (
    inclusion === 'exclusiva' &&
    arriba !== undefined &&
    (nivel.escritura !== 'diferida' || arriba.escritura !== 'diferida')
  ) {
    defectos.push(
      `${sujeto} guarda lo que echa ${quien(arriba, indice - 1)}, y para eso los dos tienen que tener ` +
        'escritura diferida.',
    );
  }
  if (nivel.bytesPorLinea !== primero.bytesPorLinea) {
    defectos.push(
      `Todos los niveles tienen que usar líneas del mismo tamaño, y ${quien(nivel, indice)} usa ` +
        `${nivel.bytesPorLinea} bytes.`,
    );
  }
  return defectos;
}

/** Todo lo que impide usar una configuración, en frases que dicen qué cambiar. Vacío si vale. */
export function defectosDeConfiguracion({ niveles, semilla }: ConfiguracionDeCache): readonly string[] {
  const defectos: string[] = [];
  if (!Number.isSafeInteger(semilla))
    defectos.push(`La semilla tiene que ser un número entero, y es ${semilla}.`);
  const nombres = new Set<string>();
  niveles.forEach((nivel, indice) => {
    if (nivel.nombre.trim() === '') defectos.push(`${conMayuscula(quien(nivel, indice))} no tiene nombre.`);
    defectos.push(...defectosDeGeometria(nivel, indice), ...defectosDePoliticas(nivel, indice));
    if (nivel.nombre.trim() !== '' && nombres.has(nivel.nombre)) {
      defectos.push(`Hay dos niveles que se llaman «${nivel.nombre}».`);
    }
    nombres.add(nivel.nombre);
    defectos.push(...defectosDeLaRelacion(niveles, indice));
  });
  return defectos;
}

/** Todo lo que impide hacer un acceso, en frases. Vacío si se puede hacer. */
export function defectosDeAcceso({ tipo, direccion, bytes }: Acceso): readonly string[] {
  const defectos: string[] = [];
  if (!TIPOS_DE_ACCESO.includes(tipo)) {
    defectos.push(`«${tipo}» no es un acceso: puede ser lectura, escritura o modificacion.`);
  }
  if (!Number.isInteger(direccion) || direccion < 0) {
    defectos.push(`La dirección ${direccion} no existe: una dirección es un número entero desde 0.`);
  } else if (direccion > Number.MAX_SAFE_INTEGER - MAXIMO_DE_BYTES_POR_ACCESO) {
    defectos.push(`La dirección ${direccion} es demasiado grande: este modelo calcula hasta 2⁵³ − 1.`);
  }
  if (!Number.isInteger(bytes) || bytes < 1 || bytes > MAXIMO_DE_BYTES_POR_ACCESO) {
    defectos.push(
      `Un acceso lee o escribe entre 1 y ${MAXIMO_DE_BYTES_POR_ACCESO} bytes, y este pide ${bytes}.`,
    );
  }
  return defectos;
}

function exigir(defectos: readonly string[]): void {
  if (defectos.length > 0) throw new RangeError(defectos.join(' '));
}

// ---------------------------------------------------------------------------------------------------
// El estado

const CUENTAS_A_CERO: CuentasDeNivel = {
  consultas: 0,
  aciertos: 0,
  fallos: 0,
  porClase: { 'primera-vez': 0, capacidad: 0, conflicto: 0, inclusion: 0 },
  expulsiones: 0,
  expulsionesSucias: 0,
  invalidaciones: 0,
};

function conjuntoVacio({ vias, reemplazo }: Nivel): Conjunto {
  return {
    vias: Array.from({ length: vias }, () => null),
    orden: [],
    arbol: reemplazo === 'arbol' ? Array.from({ length: vias - 1 }, () => 0) : [],
  };
}

function nivelVacio(nivel: Nivel): EstadoDeNivel {
  // Todos los conjuntos vacíos son el mismo objeto: nadie lo cambia, y una L3 de 16 384 conjuntos no
  // ocupa así más que uno.
  const vacio = conjuntoVacio(nivel);
  return {
    conjuntos: Array.from({ length: conjuntosDe(nivel) }, () => vacio),
    equivalente: [],
    vistas: [],
    quitadas: [],
    cuentas: CUENTAS_A_CERO,
  };
}

/** Una caché vacía con esta configuración. Lanza un `RangeError` si la configuración tiene defectos. */
export function crearCache(configuracion: ConfiguracionDeCache): EstadoDeCache {
  exigir(defectosDeConfiguracion(configuracion));
  const [primero, ...resto] = configuracion.niveles;
  return {
    niveles: [nivelVacio(primero), ...resto.map(nivelVacio)],
    azar: crearAzar(configuracion.semilla),
    cuentas: { accesos: 0, fallos: 0, lineasDeMemoria: 0, escriturasEnMemoria: 0 },
  };
}

function comprobarQueEncajan(configuracion: ConfiguracionDeCache, estado: EstadoDeCache): void {
  exigir(defectosDeConfiguracion(configuracion));
  const encajan =
    estado.niveles.length === configuracion.niveles.length &&
    configuracion.niveles.every(
      (nivel, indice) => estado.niveles[indice]?.conjuntos.length === conjuntosDe(nivel),
    );
  if (!encajan) throw new RangeError('El estado no es de una caché con esta configuración.');
}

// ---------------------------------------------------------------------------------------------------
// La obra: una copia del estado que se puede cambiar mientras se resuelven los accesos. Copia solo lo
// que toca, así que el estado nuevo comparte con el viejo todo lo que no ha cambiado.

interface ConjuntoEnObra {
  vias: (Via | null)[];
  orden: number[];
  arbol: (0 | 1)[];
}

interface CuentasDeNivelEnObra {
  consultas: number;
  aciertos: number;
  fallos: number;
  porClase: Record<ClaseDeFallo, number>;
  expulsiones: number;
  expulsionesSucias: number;
  invalidaciones: number;
}

interface NivelEnObra {
  readonly original: EstadoDeNivel;
  readonly conjuntos: Conjunto[];
  readonly editados: Map<number, ConjuntoEnObra>;
  /** La equivalente, con la menos reciente primero; se carga al usarla. */
  equivalente: Set<number> | null;
  readonly vistasNuevas: Set<number>;
  quitadas: Set<number> | null;
  readonly cuentas: CuentasDeNivelEnObra;
}

interface Obra {
  readonly configuracion: ConfiguracionDeCache;
  readonly clasifica: boolean;
  readonly original: EstadoDeCache;
  readonly niveles: (NivelEnObra | undefined)[];
  azar: Azar;
  readonly cuentas: { accesos: number; fallos: number; lineasDeMemoria: number; escriturasEnMemoria: number };
  sucesos: SucesoDeCache[];
  falloEnElPrimero: boolean;
}

function abrir(configuracion: ConfiguracionDeCache, estado: EstadoDeCache): Obra {
  return {
    configuracion,
    clasifica: configuracion.clasificar ?? true,
    original: estado,
    niveles: [],
    azar: estado.azar,
    cuentas: { ...estado.cuentas },
    sucesos: [],
    falloEnElPrimero: false,
  };
}

function configuracionDelNivel({ configuracion }: Obra, indice: number): Nivel | NivelDeAbajo | undefined {
  return configuracion.niveles[indice];
}

function inclusionDe(nivel: Nivel | NivelDeAbajo | undefined): Inclusion | null {
  return nivel !== undefined && 'inclusion' in nivel ? nivel.inclusion : null;
}

function enObra(obra: Obra, indice: number): NivelEnObra | undefined {
  const ya = obra.niveles[indice];
  if (ya !== undefined) return ya;
  const original = obra.original.niveles[indice];
  if (original === undefined) return undefined;
  const nivel: NivelEnObra = {
    original,
    conjuntos: [...original.conjuntos],
    editados: new Map(),
    equivalente: null,
    vistasNuevas: new Set(),
    quitadas: null,
    cuentas: { ...original.cuentas, porClase: { ...original.cuentas.porClase } },
  };
  obra.niveles[indice] = nivel;
  return nivel;
}

function conjuntoEditable(nivel: NivelEnObra, indice: number): ConjuntoEnObra | undefined {
  const ya = nivel.editados.get(indice);
  if (ya !== undefined) return ya;
  const original = nivel.conjuntos[indice];
  if (original === undefined) return undefined;
  const editable: ConjuntoEnObra = {
    vias: [...original.vias],
    orden: [...original.orden],
    arbol: [...original.arbol],
  };
  nivel.editados.set(indice, editable);
  nivel.conjuntos[indice] = editable;
  return editable;
}

/** El conjunto tal como está ahora en la obra, sin copiarlo. */
function conjuntoActual(obra: Obra, indice: number, conjunto: number): Conjunto | undefined {
  return (obra.niveles[indice] ?? obra.original.niveles[indice])?.conjuntos[conjunto];
}

function equivalenteDe(nivel: NivelEnObra): Set<number> {
  if (nivel.equivalente === null) {
    const { equivalente } = nivel.original;
    nivel.equivalente = new Set(equivalente.toReversed());
  }
  return nivel.equivalente;
}

function quitadasDe(nivel: NivelEnObra): Set<number> {
  nivel.quitadas ??= new Set(nivel.original.quitadas);
  return nivel.quitadas;
}

function estaEnLista(ordenada: readonly number[], buscado: number): boolean {
  let [desde, hasta] = [0, ordenada.length - 1];
  while (desde <= hasta) {
    const medio = Math.floor((desde + hasta) / 2);
    const valor = ordenada[medio] ?? buscado;
    if (valor === buscado) return true;
    if (valor < buscado) desde = medio + 1;
    else hasta = medio - 1;
  }
  return false;
}

const haEstado = (nivel: NivelEnObra, linea: number): boolean =>
  nivel.vistasNuevas.has(linea) || estaEnLista(nivel.original.vistas, linea);

const ascendente = (una: number, otra: number): number => una - otra;

function exportarNivel(nivel: NivelEnObra): EstadoDeNivel {
  const { original } = nivel;
  return {
    conjuntos: nivel.conjuntos,
    equivalente: nivel.equivalente === null ? original.equivalente : [...nivel.equivalente].reverse(),
    vistas:
      nivel.vistasNuevas.size === 0
        ? original.vistas
        : [...original.vistas, ...nivel.vistasNuevas].sort(ascendente),
    quitadas: nivel.quitadas === null ? original.quitadas : [...nivel.quitadas].sort(ascendente),
    cuentas: { ...nivel.cuentas, porClase: { ...nivel.cuentas.porClase } },
  };
}

function cerrar(obra: Obra): EstadoDeCache {
  const [primero, ...resto] = obra.original.niveles.map((original, indice) => {
    const nivel = obra.niveles[indice];
    return nivel === undefined ? original : exportarNivel(nivel);
  });
  return {
    niveles: [primero ?? obra.original.niveles[0], ...resto],
    azar: obra.azar,
    cuentas: { ...obra.cuentas },
  };
}

// ---------------------------------------------------------------------------------------------------
// Lo que hace cada suceso al estado. Es lo único que cambia la obra.

function ponerDelante(orden: number[], via: number): void {
  const donde = orden.indexOf(via);
  if (donde !== -1) orden.splice(donde, 1);
  orden.unshift(via);
}

function sacarDelOrden(orden: number[], via: number): void {
  const donde = orden.indexOf(via);
  if (donde !== -1) orden.splice(donde, 1);
}

/** Pone los bits del camino hasta `via` apuntando a la otra mitad: la próxima víctima estará lejos. */
function apuntarLejos(arbol: (0 | 1)[], via: number, vias: number): void {
  let [nodo, inicio, tamano] = [0, 0, vias];
  while (tamano > 1) {
    const mitad = tamano / 2;
    const aLaIzquierda = via < inicio + mitad;
    arbol[nodo] = aLaIzquierda ? 1 : 0;
    nodo = 2 * nodo + (aLaIzquierda ? 1 : 2);
    if (!aLaIzquierda) inicio += mitad;
    tamano = mitad;
  }
}

/** La vía a la que llevan los bits desde la raíz. */
function victimaDelArbol(arbol: readonly (0 | 1)[], vias: number): number {
  let [nodo, inicio, tamano] = [0, 0, vias];
  while (tamano > 1) {
    const mitad = tamano / 2;
    const aLaDerecha = arbol[nodo] === 1;
    nodo = 2 * nodo + (aLaDerecha ? 2 : 1);
    if (aLaDerecha) inicio += mitad;
    tamano = mitad;
  }
  return inicio;
}

/** Si una petición con este propósito guarda la línea en el nivel cuando no la encuentra. */
function reservaria(nivel: Nivel | NivelDeAbajo, para: Proposito): boolean {
  if (para === 'leer') return inclusionDe(nivel) !== 'exclusiva';
  return nivel.reservaEnEscritura;
}

/** Mete una línea en la caché equivalente, o la pone la primera si ya estaba. */
function usarEnLaEquivalente(nivel: NivelEnObra, capacidad: number, linea: number): void {
  const equivalente = equivalenteDe(nivel);
  equivalente.delete(linea);
  equivalente.add(linea);
  if (equivalente.size > capacidad) {
    const menosReciente = equivalente.values().next();
    if (menosReciente.done !== true) equivalente.delete(menosReciente.value);
  }
}

interface Lugar {
  readonly nivel: NivelEnObra;
  readonly configuracion: Nivel;
  readonly conjunto: ConjuntoEnObra;
  readonly etiqueta: number;
}

/** El conjunto de una línea en un nivel, listo para cambiarlo; `null` si el nivel o la vía no existen. */
function lugarDe(obra: Obra, indice: number, linea: number, via: number): Lugar | null {
  const configuracion = configuracionDelNivel(obra, indice);
  const nivel = enObra(obra, indice);
  if (configuracion === undefined || nivel === undefined) return null;
  if (!Number.isSafeInteger(via) || via < 0 || via >= configuracion.vias) return null;
  const { conjunto, etiqueta } = partirLinea(configuracion, linea);
  const editable = conjuntoEditable(nivel, conjunto);
  return editable === undefined ? null : { nivel, configuracion, conjunto: editable, etiqueta };
}

function partirLinea(
  geometria: Geometria,
  linea: number,
): { readonly conjunto: number; readonly etiqueta: number } {
  const conjuntos = conjuntosDe(geometria);
  return { conjunto: linea % conjuntos, etiqueta: Math.floor(linea / conjuntos) };
}

function vaciarVia(lugar: Lugar, via: number): void {
  lugar.conjunto.vias[via] = null;
  sacarDelOrden(lugar.conjunto.orden, via);
}

function efectoDeConsulta(obra: Obra, consulta: Consulta): void {
  const configuracion = configuracionDelNivel(obra, consulta.nivel);
  const nivel = enObra(obra, consulta.nivel);
  if (configuracion === undefined || nivel === undefined) return;
  const { cuentas } = nivel;
  cuentas.consultas += 1;
  if (consulta.via === null) {
    cuentas.fallos += 1;
    if (consulta.clase !== null) cuentas.porClase[consulta.clase] += 1;
  } else {
    cuentas.aciertos += 1;
    const lugar = lugarDe(obra, consulta.nivel, consulta.linea, consulta.via);
    if (lugar !== null && configuracion.reemplazo === 'lru') ponerDelante(lugar.conjunto.orden, consulta.via);
    if (lugar !== null && configuracion.reemplazo === 'arbol') {
      apuntarLejos(lugar.conjunto.arbol, consulta.via, configuracion.vias);
    }
  }
  if (!obra.clasifica) return;
  const equivalente = equivalenteDe(nivel);
  if (equivalente.has(consulta.linea) || reservaria(configuracion, consulta.para)) {
    usarEnLaEquivalente(nivel, lineasDe(configuracion), consulta.linea);
  }
}

function efectoDeRelleno(obra: Obra, relleno: Relleno): void {
  const lugar = lugarDe(obra, relleno.nivel, relleno.linea, relleno.via);
  if (lugar === null) return;
  const { nivel, configuracion, conjunto } = lugar;
  conjunto.vias[relleno.via] = { etiqueta: lugar.etiqueta, sucia: relleno.sucia };
  if (configuracion.reemplazo === 'lru' || configuracion.reemplazo === 'fifo') {
    ponerDelante(conjunto.orden, relleno.via);
  }
  if (configuracion.reemplazo === 'arbol') apuntarLejos(conjunto.arbol, relleno.via, configuracion.vias);
  if (relleno.desde === 'memoria') obra.cuentas.lineasDeMemoria += 1;
  if (!obra.clasifica) return;
  usarEnLaEquivalente(nivel, lineasDe(configuracion), relleno.linea);
  if (!haEstado(nivel, relleno.linea)) nivel.vistasNuevas.add(relleno.linea);
  quitadasDe(nivel).delete(relleno.linea);
}

function efecto(obra: Obra, suceso: SucesoDeCache): void {
  switch (suceso.tipo) {
    case 'consulta':
      efectoDeConsulta(obra, suceso);
      return;
    case 'eleccion': {
      const configuracion = configuracionDelNivel(obra, suceso.nivel);
      if (suceso.criterio === 'azar' && configuracion !== undefined) {
        obra.azar = tirarEntero(obra.azar, 0, configuracion.vias - 1).azar;
      }
      return;
    }
    case 'expulsion': {
      const lugar = lugarDe(obra, suceso.nivel, suceso.linea, suceso.via);
      if (lugar === null) return;
      vaciarVia(lugar, suceso.via);
      lugar.nivel.cuentas.expulsiones += 1;
      if (suceso.sucia) lugar.nivel.cuentas.expulsionesSucias += 1;
      return;
    }
    case 'invalidacion':
    case 'subida': {
      const lugar = lugarDe(obra, suceso.nivel, suceso.linea, suceso.via);
      if (lugar === null) return;
      vaciarVia(lugar, suceso.via);
      if (suceso.tipo === 'invalidacion') lugar.nivel.cuentas.invalidaciones += 1;
      if (!obra.clasifica) return;
      equivalenteDe(lugar.nivel).delete(suceso.linea);
      if (suceso.tipo === 'invalidacion') quitadasDe(lugar.nivel).add(suceso.linea);
      return;
    }
    case 'relleno':
      efectoDeRelleno(obra, suceso);
      return;
    case 'escritura': {
      const lugar = lugarDe(obra, suceso.nivel, suceso.linea, suceso.via);
      const via = lugar?.conjunto.vias[suceso.via];
      if (lugar !== null && suceso.ensucia && via !== undefined && via !== null) {
        lugar.conjunto.vias[suceso.via] = { etiqueta: via.etiqueta, sucia: true };
      }
      return;
    }
    case 'envio':
      if (suceso.hacia === 'memoria') obra.cuentas.escriturasEnMemoria += 1;
      return;
    case 'fin':
      obra.cuentas.accesos += 1;
      if (suceso.fallo) obra.cuentas.fallos += 1;
      return;
  }
}

function emitir(obra: Obra, suceso: SucesoDeCache): void {
  obra.sucesos.push(suceso);
  efecto(obra, suceso);
}

// ---------------------------------------------------------------------------------------------------
// Las decisiones: qué busca cada nivel, dónde guarda y qué echa. Cada paso se emite como suceso.

/** Dónde está una línea en un nivel, sin buscarla: no cuenta como consulta ni cambia nada. */
function ocupanteDe(
  obra: Obra,
  indice: number,
  linea: number,
): { readonly via: number; readonly sucia: boolean } | null {
  const configuracion = configuracionDelNivel(obra, indice);
  if (configuracion === undefined) return null;
  const { conjunto, etiqueta } = partirLinea(configuracion, linea);
  const vias = conjuntoActual(obra, indice, conjunto)?.vias ?? [];
  const via = vias.findIndex((ocupada) => ocupada?.etiqueta === etiqueta);
  const ocupada = vias[via];
  return ocupada === undefined || ocupada === null ? null : { via, sucia: ocupada.sucia };
}

const viaDe = (obra: Obra, indice: number, linea: number): number | null =>
  ocupanteDe(obra, indice, linea)?.via ?? null;

function claseDelFallo(obra: Obra, indice: number, linea: number): ClaseDeFallo | null {
  const nivel = enObra(obra, indice);
  if (!obra.clasifica || nivel === undefined) return null;
  if (!haEstado(nivel, linea)) return 'primera-vez';
  if (quitadasDe(nivel).has(linea)) return 'inclusion';
  return equivalenteDe(nivel).has(linea) ? 'conflicto' : 'capacidad';
}

function consultar(obra: Obra, indice: number, linea: number, para: Proposito): number | null {
  const configuracion = configuracionDelNivel(obra, indice);
  if (configuracion === undefined) return null;
  const { conjunto, etiqueta } = partirLinea(configuracion, linea);
  const via = viaDe(obra, indice, linea);
  const clase = via === null ? claseDelFallo(obra, indice, linea) : null;
  if (indice === 0 && via === null) obra.falloEnElPrimero = true;
  emitir(obra, { tipo: 'consulta', nivel: indice, linea, conjunto, etiqueta, via, clase, para });
  return via;
}

/** La vía donde entraría ahora una línea nueva: una libre o, si no queda, la que diga el reemplazo. */
function viaParaUnaNueva(
  { reemplazo, vias }: Nivel,
  conjunto: Conjunto,
  azar: Azar,
): Pick<Eleccion, 'via' | 'criterio'> {
  const libre = conjunto.vias.indexOf(null);
  if (libre !== -1) return { via: libre, criterio: 'libre' };
  switch (reemplazo) {
    case 'lru':
    case 'fifo':
      return { via: conjunto.orden.at(-1) ?? 0, criterio: reemplazo };
    case 'arbol':
      return { via: victimaDelArbol(conjunto.arbol, vias), criterio: reemplazo };
    case 'azar':
      return { via: tirarEntero(azar, 0, vias - 1).valor, criterio: reemplazo };
  }
}

function elegir(obra: Obra, indice: number, conjunto: number): number {
  const configuracion = configuracionDelNivel(obra, indice);
  const actual = conjuntoActual(obra, indice, conjunto);
  if (configuracion === undefined || actual === undefined) return 0;
  const { via, criterio } = viaParaUnaNueva(configuracion, actual, obra.azar);
  emitir(obra, { tipo: 'eleccion', nivel: indice, conjunto, via, criterio });
  return via;
}

/**
 * El reemplazo echa la línea de una vía. Si el nivel es inclusivo, la pierden también los de encima,
 * que entregan lo que hubieran escrito. La línea baja al nivel de abajo si es exclusivo; si no, solo
 * baja si va sucia.
 */
function expulsar(obra: Obra, indice: number, conjunto: number, via: number): void {
  const configuracion = configuracionDelNivel(obra, indice);
  const ocupante = conjuntoActual(obra, indice, conjunto)?.vias[via];
  if (configuracion === undefined || ocupante === undefined || ocupante === null) return;
  const linea = ocupante.etiqueta * conjuntosDe(configuracion) + conjunto;
  let sucia = ocupante.sucia;
  if (inclusionDe(configuracion) === 'inclusiva') {
    for (let arriba = indice - 1; arriba >= 0; arriba -= 1) {
      const copia = ocupanteDe(obra, arriba, linea);
      if (copia === null) continue;
      emitir(obra, {
        tipo: 'invalidacion',
        nivel: arriba,
        linea,
        via: copia.via,
        sucia: copia.sucia,
        por: indice,
      });
      sucia ||= copia.sucia;
    }
  }
  emitir(obra, { tipo: 'expulsion', nivel: indice, linea, via, sucia });
  if (inclusionDe(configuracionDelNivel(obra, indice + 1)) === 'exclusiva') {
    colocar(obra, indice + 1, linea, sucia, indice);
  } else if (sucia) {
    enviar(obra, indice, linea, 'expulsion');
  }
}

/** Guarda una línea en un nivel, echando antes a quien haga falta. Devuelve la vía. */
function colocar(obra: Obra, indice: number, linea: number, sucia: boolean, desde: Procedencia): number {
  const configuracion = configuracionDelNivel(obra, indice);
  if (configuracion === undefined) return 0;
  const { conjunto } = partirLinea(configuracion, linea);
  const via = elegir(obra, indice, conjunto);
  expulsar(obra, indice, conjunto, via);
  emitir(obra, { tipo: 'relleno', nivel: indice, linea, via, sucia, desde });
  return via;
}

interface Entrega {
  /** Quién da la línea al nivel que la pide. */
  readonly proveedor: Procedencia;
  /** Dónde estaba de verdad: el nivel que acertó o la memoria. */
  readonly encontrada: Procedencia;
  readonly sucia: boolean;
}

/** Lo que pide un nivel al de debajo cuando le falta una línea. */
function obtener(obra: Obra, indice: number, linea: number): Entrega {
  const configuracion = configuracionDelNivel(obra, indice);
  if (configuracion === undefined) return { proveedor: 'memoria', encontrada: 'memoria', sucia: false };
  if (inclusionDe(configuracion) === 'exclusiva') {
    const via = consultar(obra, indice, linea, 'leer');
    if (via === null) return obtener(obra, indice + 1, linea);
    const { conjunto } = partirLinea(configuracion, linea);
    const sucia = conjuntoActual(obra, indice, conjunto)?.vias[via]?.sucia ?? false;
    emitir(obra, { tipo: 'subida', nivel: indice, linea, via, sucia });
    return { proveedor: indice, encontrada: indice, sucia };
  }
  return { proveedor: indice, encontrada: leer(obra, indice, linea), sucia: false };
}

/** Asegura que la línea está en el nivel para leerla. Devuelve dónde estaba. */
function leer(obra: Obra, indice: number, linea: number): Procedencia {
  if (consultar(obra, indice, linea, 'leer') !== null) return indice;
  const { proveedor, encontrada, sucia } = obtener(obra, indice + 1, linea);
  colocar(obra, indice, linea, sucia, proveedor);
  return encontrada;
}

/**
 * Una línea que llega entera de arriba entra en un nivel sin pedirla a los de abajo. Si debajo hay
 * niveles exclusivos y uno guarda una copia vieja, la entrega y se queda sin ella: una línea no puede
 * estar a la vez en un nivel y en el exclusivo de debajo.
 */
function retirarDeLosExclusivos(obra: Obra, indice: number, linea: number): void {
  for (let abajo = indice + 1; inclusionDe(configuracionDelNivel(obra, abajo)) === 'exclusiva'; abajo += 1) {
    const copia = ocupanteDe(obra, abajo, linea);
    if (copia !== null) {
      emitir(obra, { tipo: 'subida', nivel: abajo, linea, via: copia.via, sucia: copia.sucia });
      return;
    }
  }
}

/** Un nivel manda hacia abajo una escritura. Devuelve adónde ha ido a parar. */
function enviar(obra: Obra, indice: number, linea: number, motivo: MotivoDeEnvio): Procedencia {
  const destino = indice + 1;
  const hacia: Procedencia = destino < obra.configuracion.niveles.length ? destino : 'memoria';
  emitir(obra, { tipo: 'envio', nivel: indice, linea, hacia, motivo });
  return hacia === 'memoria' ? 'memoria' : escribir(obra, destino, linea, 'guardar', motivo === 'expulsion');
}

/** Escribe en una línea que ya está en su vía, y la manda abajo si la escritura es inmediata. */
function escribirEnLaVia(obra: Obra, indice: number, linea: number, via: number): void {
  const configuracion = configuracionDelNivel(obra, indice);
  if (configuracion === undefined) return;
  const ensucia = configuracion.escritura === 'diferida';
  emitir(obra, { tipo: 'escritura', nivel: indice, linea, via, ensucia });
  if (!ensucia) enviar(obra, indice, linea, 'inmediata');
}

/**
 * Una escritura llega a un nivel: del programa, o de arriba. `completa` es una línea entera que baja al
 * echarla, que se puede guardar sin traer nada de abajo. Devuelve dónde se ha resuelto.
 */
function escribir(
  obra: Obra,
  indice: number,
  linea: number,
  para: Proposito,
  completa: boolean,
): Procedencia {
  const configuracion = configuracionDelNivel(obra, indice);
  if (configuracion === undefined) return 'memoria';
  const via = consultar(obra, indice, linea, para);
  if (via !== null) {
    escribirEnLaVia(obra, indice, linea, via);
    return indice;
  }
  if (!configuracion.reservaEnEscritura) return enviar(obra, indice, linea, 'sin-reserva');
  if (completa) {
    retirarDeLosExclusivos(obra, indice, linea);
    colocar(obra, indice, linea, configuracion.escritura === 'diferida', indice - 1);
    if (configuracion.escritura === 'inmediata') enviar(obra, indice, linea, 'inmediata');
    return indice;
  }
  const { proveedor, encontrada, sucia } = obtener(obra, indice + 1, linea);
  escribirEnLaVia(obra, indice, linea, colocar(obra, indice, linea, sucia, proveedor));
  return encontrada;
}

function resolverLinea(obra: Obra, linea: number, tipo: TipoDeAcceso): Procedencia {
  switch (tipo) {
    case 'lectura':
      return leer(obra, 0, linea);
    case 'escritura':
      return escribir(obra, 0, linea, 'escribir', false);
    case 'modificacion': {
      const encontrada = leer(obra, 0, linea);
      escribirEnLaVia(obra, 0, linea, viaDe(obra, 0, linea) ?? 0);
      return encontrada;
    }
  }
}

function procesar(obra: Obra, acceso: Acceso): Ocurrido {
  exigir(defectosDeAcceso(acceso));
  obra.sucesos = [];
  obra.falloEnElPrimero = false;
  const lineas = lineasDelAcceso(obra.configuracion.niveles[0].bytesPorLinea, acceso).map(
    (linea): LineaResuelta => ({ linea, desde: resolverLinea(obra, linea, acceso.tipo) }),
  );
  const fallo = obra.falloEnElPrimero;
  emitir(obra, { tipo: 'fin', fallo });
  return { fallo, lineas, sucesos: obra.sucesos };
}

// ---------------------------------------------------------------------------------------------------
// Lo que se usa desde fuera

/**
 * Hace un acceso y cuenta lo que ha pasado. Pura: no cambia el estado que recibe, y el nuevo comparte
 * con él todo lo que no ha cambiado. Lanza un `RangeError` si la configuración tiene defectos, si el
 * estado no es de esa configuración o si el acceso no se puede hacer.
 */
export function acceder(
  configuracion: ConfiguracionDeCache,
  estado: EstadoDeCache,
  acceso: Acceso,
): TrasElAcceso {
  comprobarQueEncajan(configuracion, estado);
  const obra = abrir(configuracion, estado);
  const ocurrido = procesar(obra, acceso);
  return { estado: cerrar(obra), ocurrido };
}

/** Hace muchos accesos seguidos. Da lo mismo que `acceder` uno a uno, y tarda mucho menos. */
export function recorrer(
  configuracion: ConfiguracionDeCache,
  estado: EstadoDeCache,
  accesos: readonly Acceso[],
): TrasLosAccesos {
  comprobarQueEncajan(configuracion, estado);
  const obra = abrir(configuracion, estado);
  const ocurridos = accesos.map((acceso) => procesar(obra, acceso));
  return { estado: cerrar(obra), ocurridos };
}

/**
 * El estado después de un solo suceso. Aplicar uno a uno los sucesos de un acceso, empezando en el
 * estado que lo recibió, da el mismo estado que `acceder`: así se puede enseñar cada paso. Con sucesos
 * que no salen de ese estado el resultado no significa nada, pero no se rompe.
 */
export function aplicar(
  configuracion: ConfiguracionDeCache,
  estado: EstadoDeCache,
  suceso: SucesoDeCache,
): EstadoDeCache {
  comprobarQueEncajan(configuracion, estado);
  const obra = abrir(configuracion, estado);
  efecto(obra, suceso);
  return cerrar(obra);
}

/** Dónde está una línea en un nivel, o `null` si no está o el nivel no existe. */
export function ubicar(
  configuracion: ConfiguracionDeCache,
  estado: EstadoDeCache,
  nivel: number,
  linea: number,
): Ubicacion | null {
  const geometria = configuracion.niveles[nivel];
  if (geometria === undefined) return null;
  const { conjunto, etiqueta } = partirLinea(geometria, linea);
  const vias = estado.niveles[nivel]?.conjuntos[conjunto]?.vias ?? [];
  const via = vias.findIndex((ocupada) => ocupada?.etiqueta === etiqueta);
  const ocupada = vias[via];
  return via === -1 || ocupada === undefined || ocupada === null
    ? null
    : { conjunto, via, sucia: ocupada.sucia };
}

/**
 * La vía de un conjunto a la que iría ahora una línea nueva y por qué: porque está libre o porque a su
 * línea le toca salir. `null` si el nivel o el conjunto no existen.
 */
export function proximaVia(
  configuracion: ConfiguracionDeCache,
  estado: EstadoDeCache,
  nivel: number,
  conjunto: number,
): Pick<Eleccion, 'via' | 'criterio'> | null {
  const delNivel = configuracion.niveles[nivel];
  const actual = estado.niveles[nivel]?.conjuntos[conjunto];
  return delNivel === undefined || actual === undefined
    ? null
    : viaParaUnaNueva(delNivel, actual, estado.azar);
}
