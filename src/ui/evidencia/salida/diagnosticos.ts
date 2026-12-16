/**
 * Lee lo que dicen los compiladores, los intérpretes y los detectores, y lo parte en bloques: cada error o
 * aviso con su contexto, sus notas y el código que citan. Así un error de plantilla de cuatrocientas líneas
 * se puede plegar por partes, y cada parte sabe qué línea de nuestro programa la causa.
 *
 * Solo se clasifica: el texto de cada línea se conserva entero, tal como lo escribió la herramienta.
 * Lo que no se reconoce se queda como texto corriente.
 */

export type ClaseDeLinea =
  /** Dice qué va mal: «error: …», «KeyError: …». */
  | 'titular'
  /** El lugar del error cuando va en su propia línea, como en rustc: « --> presta.rs:5:5». */
  | 'lugar'
  /** Lo que lleva hasta el error: la función, la cadena de inclusiones, la de instanciaciones. */
  | 'contexto'
  | 'nota'
  /** Una llamada de la pila. */
  | 'pila'
  /** Una línea de código citada por la herramienta. */
  | 'extracto'
  /** Lo que se dibuja bajo el código citado: `^~~~`, sugerencias de arreglo. */
  | 'marca'
  | 'resumen'
  | 'texto';

export type Gravedad = 'error' | 'aviso';

export interface Ubicacion {
  readonly archivo: string;
  readonly linea: number | null;
  readonly columna: number | null;
  /** Dónde está escrito el lugar dentro de la línea, para enlazarlo. Desde 0, sin incluir el final. */
  readonly desde: number;
  readonly hasta: number;
}

export interface LineaDeDiagnostico {
  readonly texto: string;
  readonly clase: ClaseDeLinea;
  readonly ubicacion: Ubicacion | null;
  /** La ubicación está en uno de los archivos del ejemplo, no en una biblioteca. */
  readonly propia: boolean;
}

export interface Diagnostico {
  /** Un error o aviso con lo que lo acompaña; el resumen final de la herramienta; o texto sin más. */
  readonly clase: 'diagnostico' | 'resumen' | 'texto';
  readonly lineas: readonly LineaDeDiagnostico[];
  readonly gravedad: Gravedad | null;
  /** El titular sin el lugar ni la gravedad delante. */
  readonly mensaje: string | null;
  /** La línea de nuestro programa que mejor explica el bloque, si se sabe. */
  readonly causa: Ubicacion | null;
}

interface Regla {
  readonly patron: RegExp;
  readonly clase: ClaseDeLinea;
  readonly gravedad?: Gravedad;
  /** Una raya de `=` que separa informes de los detectores. */
  readonly separador?: true;
  /** «In file included from…»: dice desde dónde se llegó, no dónde está el fallo. */
  readonly inclusion?: true;
  /** En las trazas de Python la llamada más reciente va la última. */
  readonly recienteAlFinal?: true;
  /** El pánico de Rust dice el lugar en una línea y el motivo en la siguiente. */
  readonly mensajeEnLaSiguiente?: true;
}

// Trozos de expresión regular que se repiten. `lugar` es lo que se enlaza.
const ARCHIVO = String.raw`(?<archivo>[^\s:][^:]*?)`;
const POSICION = String.raw`(?<linea>\d+)(?::(?<columna>\d+))?`;
/**
 * Al guardar una salida, el número de proceso de los detectores pasa a ser ‹pid› y cada dirección de
 * memoria, una letra: ‹A›, ‹A+0x10›. Las reglas leen igual las dos formas.
 */
const PROCESO = String.raw`==(?:\d+|‹pid›)==`;
const DIRECCION = String.raw`(?:0x[0-9A-Fa-f]+|‹[^›\s]+›)`;
const regla = (patron: string, clase: ClaseDeLinea, extra: Omit<Regla, 'patron' | 'clase'> = {}): Regla => ({
  patron: new RegExp(patron, 'du'),
  clase,
  ...extra,
});

/** Por orden: gana la primera que encaja. */
const REGLAS: readonly Regla[] = [
  // Resúmenes finales.
  regla(String.raw`^\d+ (?:errors?|warnings?)(?: and \d+ (?:errors?|warnings?))? generated\.$`, 'resumen'),
  regla(String.raw`^\d+ (?:errors?|warnings?)$`, 'resumen'),
  regla(String.raw`^\d+ errors? detected in the compilation of ".*"\.$`, 'resumen'),
  regla(String.raw`^error: aborting due to `, 'resumen'),
  regla(String.raw`^(?:warning|error): \d+ (?:warnings?|errors?) emitted$`, 'resumen'),
  regla(String.raw`^For more information about (?:this|an) error, try `, 'resumen'),
  regla(String.raw`^Some errors have detailed explanations: `, 'resumen'),
  regla(String.raw`^SUMMARY: \w+: `, 'resumen'),
  regla(String.raw`^${PROCESO}ABORTING$`, 'resumen'),
  regla(String.raw`^ThreadSanitizer: reported \d+ warnings?$`, 'resumen'),
  regla(String.raw`^collect2: error: ld returned \d+ exit status$`, 'resumen'),
  regla(String.raw`^\S+: error: linker command failed`, 'resumen'),
  regla(String.raw`^cc1(?:plus)?: (?:some|all) warnings being treated as errors$`, 'resumen'),
  regla(String.raw`^make(?:\[\d+\])?: \*\*\* `, 'resumen'),
  regla(String.raw`^(?:HEAP|LEAK|ERROR) SUMMARY:`, 'resumen'),
  regla(String.raw`^For (?:lists|counts) of detected and suppressed errors, rerun with`, 'resumen'),
  regla(String.raw`^All heap blocks were freed -- no leaks are possible$`, 'resumen'),

  // Separadores y contexto.
  regla(String.raw`^=+$`, 'contexto', { separador: true }),
  regla(String.raw`^Traceback \(most recent call last\):$`, 'contexto'),
  regla(
    String.raw`^(?:During handling of the above exception, another exception occurred|The above exception was the direct cause of the following exception):$`,
    'contexto',
  ),
  regla(String.raw`^Shadow bytes around the buggy address:$`, 'contexto'),
  regla(String.raw`^In file included from (?<lugar>${ARCHIVO}:(?<linea>\d+))[:,]$`, 'contexto', {
    inclusion: true,
  }),
  regla(String.raw`^\s+from (?<lugar>${ARCHIVO}:(?<linea>\d+))[:,]$`, 'contexto', { inclusion: true }),
  regla(
    String.raw`^(?<lugar>${ARCHIVO}): (?:In (?:function|member function|static member function|constructor|destructor|copy constructor|lambda function|instantiation of|substitution of|static data member)|At (?:global|top level))\b.*:$`,
    'contexto',
  ),
  regla(String.raw`^(?<lugar>${ARCHIVO}:${POSICION}):\s{2,}\S`, 'contexto'),
  regla(String.raw`^(?:\S*/)?(?:[\w-]+-)?ld(?:\.bfd|\.gold|\.lld)?: [^:\s]+: in function .+:$`, 'contexto'),

  // El lugar de rustc, en su propia línea; los lugares secundarios van con `:::`.
  regla(String.raw`^\s*--> (?<lugar>${ARCHIVO}:${POSICION})$`, 'lugar'),
  regla(String.raw`^\s*::: (?<lugar>${ARCHIVO}:${POSICION})$`, 'nota'),

  // Titulares y notas con lugar.
  regla(String.raw`^(?<lugar>${ARCHIVO}:${POSICION}):? (?<gravedad>note|remark): `, 'nota'),
  regla(
    String.raw`^(?<lugar>${ARCHIVO}:${POSICION}):? (?<gravedad>fatal error|error|warning): (?<mensaje>.*)$`,
    'titular',
  ),
  regla(
    String.raw`^(?<lugar>${ARCHIVO}:(?<linea>\d+):(?<columna>\d+)): runtime error: (?<mensaje>.*)$`,
    'titular',
    {
      gravedad: 'error',
    },
  ),
  regla(String.raw`^(?<lugar>(?<archivo>[^\s(]+)\((?<linea>\d+)\)): remark(?: #[\w-]+)?: `, 'nota'),
  regla(
    String.raw`^(?<lugar>(?<archivo>[^\s(]+)\((?<linea>\d+)\)): (?<gravedad>error|warning)(?: #[\w-]+)?: (?<mensaje>.*)$`,
    'titular',
  ),
  regla(String.raw`^(?<lugar>(?<archivo>[^\s:]+): line (?<linea>\d+)): (?<mensaje>.*)$`, 'titular', {
    gravedad: 'error',
  }),
  regla(String.raw`^(?<lugar>${ARCHIVO}:(?<linea>\d+)): (?<mensaje>\w+Warning: .*)$`, 'titular', {
    gravedad: 'aviso',
  }),
  regla(
    String.raw`^(?<lugar>(?<archivo>[^\s:]+?)(?::(?<linea>\d+))?):\([^)]*\): (?<mensaje>.*)$`,
    'titular',
    {
      gravedad: 'error',
    },
  ),
  regla(
    String.raw`^thread '[^']*'(?: \((?:\d+|‹tid›)\))? panicked at (?<lugar>(?<archivo>[^\s:]+):(?<linea>\d+):(?<columna>\d+)):$`,
    'titular',
    { gravedad: 'error', mensajeEnLaSiguiente: true },
  ),

  // Titulares sin lugar.
  regla(String.raw`^${PROCESO}ERROR: (?<mensaje>\w+Sanitizer: .*)$`, 'titular', { gravedad: 'error' }),
  regla(String.raw`^WARNING: (?<mensaje>\w+Sanitizer: .*)$`, 'titular', { gravedad: 'aviso' }),
  regla(String.raw`^(?<gravedad>error|warning)(?:\[E\d+\])?: (?<mensaje>.*)$`, 'titular'),
  regla(String.raw`^(?<gravedad>fatal error): (?<mensaje>.*)$`, 'titular'),
  regla(
    String.raw`^(?:\S*/)?(?:gcc|g\+\+|cc|cc1|cc1plus|clang|clang\+\+|nvcc|ptxas|javac|rustc)(?:-\d+)?: (?<gravedad>fatal error|error|warning): (?<mensaje>.*)$`,
    'titular',
  ),
  regla(
    String.raw`^(?:\S*/)?(?:[\w-]+-)?ld(?:\.bfd|\.gold|\.lld)?: (?:(?<gravedad>warning|error): )?(?<mensaje>.*)$`,
    'titular',
    {
      gravedad: 'error',
    },
  ),
  regla(String.raw`^Exception in thread "[^"]*" (?<mensaje>.+)$`, 'titular', { gravedad: 'error' }),
  regla(String.raw`^Caused by: (?<mensaje>.+)$`, 'titular', { gravedad: 'error' }),
  regla(
    String.raw`^(?<mensaje>terminate called (?:after throwing an instance of .+|without an active exception))$`,
    'titular',
    {
      gravedad: 'error',
    },
  ),
  regla(String.raw`^(?<mensaje>(?:[A-Za-z_]\w*\.)*[A-Za-z_]\w*Warning(?:: .*)?)$`, 'titular', {
    gravedad: 'aviso',
  }),
  regla(
    String.raw`^(?<mensaje>(?:[A-Za-z_]\w*\.)*[A-Za-z_]\w*(?:Error|Exception|Interrupt|Exit|StopIteration)(?:: .*)?)$`,
    'titular',
    { gravedad: 'error' },
  ),
  regla(
    String.raw`^(?<mensaje>(?:Invalid (?:read|write) of size \d+|Invalid (?:free|delete|delete\[\]|realloc)\(\).*|Mismatched free\(\) / delete / delete \[\]|Conditional jump or move depends on uninitialised value\(s\)|Use of uninitialised value of size \d+|Syscall param .* uninitialised byte\(s\)|Source and destination overlap in .*|Process terminating with default action of signal \d+ \(\w+\).*|[\d,]+ bytes in [\d,]+ blocks are (?:definitely|indirectly|possibly) lost in loss record [\d,]+ of [\d,]+))$`,
    'titular',
    { gravedad: 'error' },
  ),

  // Notas.
  regla(String.raw`^\s*= (?:note|help): `, 'nota'),
  regla(String.raw`^(?:note|help): `, 'nota'),
  regla(String.raw`^(?:READ|WRITE) of size \d+ at ${DIRECCION} thread `, 'nota'),
  regla(String.raw`^${DIRECCION} is located `, 'nota'),
  regla(String.raw`^(?:freed|previously allocated) by thread .* here:$`, 'nota'),
  regla(String.raw`^(?:Direct|Indirect) leak of `, 'nota'),
  regla(
    String.raw`^\s+(?:Previous )?(?:atomic )?(?:[Rr]ead|[Ww]rite|Atomic read|Atomic write) of size \d+ at `,
    'nota',
  ),
  regla(String.raw`^\s+Location is `, 'nota'),
  regla(String.raw`^\s+(?:Thread T\d+|Mutex M\d+) .*:$`, 'nota'),
  regla(String.raw`^\s+what\(\):\s`, 'nota'),
  regla(
    String.raw`^\s+(?:Address ${DIRECCION} is |Block was alloc'd at$|Uninitialised value was created by )`,
    'nota',
  ),
  regla(String.raw`^ptxas info\s*: `, 'nota'),

  // Pilas.
  regla(String.raw`^\s+#\d+ ${DIRECCION} in .+? (?<lugar>(?<archivo>[^\s()]+):${POSICION})$`, 'pila'),
  regla(String.raw`^\s+#\d+ \S+ (?<lugar>(?<archivo>[^\s()]+):${POSICION}) \(`, 'pila'),
  regla(String.raw`^\s+#\d+ `, 'pila'),
  regla(String.raw`^\s+File "(?<lugar>(?<archivo>[^"]+)", line (?<linea>\d+))(?:, in .+)?$`, 'pila', {
    recienteAlFinal: true,
  }),
  regla(String.raw`^\s+at [\w$.<>/]+\((?<lugar>(?<archivo>[^:()]+):(?<linea>\d+))\)$`, 'pila'),
  regla(String.raw`^\s+at .+$`, 'pila'),
  regla(String.raw`^\s+\.\.\. \d+ more$`, 'pila'),
  regla(String.raw`^\s+(?:at|by) ${DIRECCION}: .+? \((?<lugar>(?<archivo>[^():]+):(?<linea>\d+))\)$`, 'pila'),
  regla(String.raw`^\s+(?:at|by) ${DIRECCION}: `, 'pila'),

  // Código citado y lo que se dibuja debajo.
  regla(String.raw`^\s*\d+\s+\|`, 'extracto'),
  regla(String.raw`^\s*(?:\+\+\+\s+)?\|`, 'marca'),
  regla(String.raw`^\.\.\.$`, 'extracto'),
  regla(String.raw`^\s*[\^~][\^~\s]*$`, 'marca'),
];

/** Valgrind pone `==pid== ` delante de cada línea; al guardarse, `==‹pid›== `. */
const PREFIJO_DE_VALGRIND = new RegExp(String.raw`^${PROCESO} `, 'u');

interface LineaLeida extends LineaDeDiagnostico {
  readonly regla: Regla | null;
  readonly gravedad: Gravedad | null;
  readonly mensaje: string | null;
}

function gravedadDe(regla: Regla, grupos: Readonly<Record<string, string | undefined>>): Gravedad | null {
  const escrita = grupos['gravedad'];
  if (escrita === 'warning') return 'aviso';
  if (escrita === 'error' || escrita === 'fatal error') return 'error';
  return regla.gravedad ?? null;
}

function leerLinea(texto: string, propios: readonly string[]): LineaLeida {
  const prefijo = PREFIJO_DE_VALGRIND.exec(texto)?.[0].length ?? 0;
  const cuerpo = texto.slice(prefijo);
  for (const regla of REGLAS) {
    const encaje = regla.patron.exec(cuerpo);
    if (encaje === null) continue;
    const grupos = encaje.groups ?? {};
    const archivo = grupos['archivo'];
    const tramo = encaje.indices?.groups?.['lugar'];
    const ubicacion: Ubicacion | null =
      archivo === undefined || tramo === undefined
        ? null
        : {
            archivo,
            linea: grupos['linea'] === undefined ? null : Number(grupos['linea']),
            columna: grupos['columna'] === undefined ? null : Number(grupos['columna']),
            desde: prefijo + tramo[0],
            hasta: prefijo + tramo[1],
          };
    const propia =
      ubicacion !== null && propios.some((propio) => archivo === propio || archivo?.endsWith(`/${propio}`));
    return {
      texto,
      clase: regla.clase,
      ubicacion,
      propia,
      regla,
      gravedad: regla.clase === 'titular' ? gravedadDe(regla, grupos) : null,
      mensaje: regla.clase === 'titular' ? (grupos['mensaje'] ?? cuerpo) : null,
    };
  }
  return {
    texto,
    clase: 'texto',
    ubicacion: null,
    propia: false,
    regla: null,
    gravedad: null,
    mensaje: null,
  };
}

const enBlanco = (texto: string): boolean => texto.replace(PREFIJO_DE_VALGRIND, '').trim() === '';

/**
 * Lo que solo se sabe mirando a los lados: el código que cita javac o Python no lleva marca propia, pero
 * va justo antes de un `^` o justo después de la línea de la pila que lo señala.
 */
function reconocerCodigoCitado(lineas: readonly LineaLeida[]): readonly LineaLeida[] {
  return lineas.map((linea, indice) => {
    if (linea.clase !== 'texto' || enBlanco(linea.texto)) return linea;
    const siguiente = lineas[indice + 1];
    const anterior = lineas[indice - 1];
    const antesDeUnaMarca = siguiente?.clase === 'marca' && /^\s*[\^~]/u.test(siguiente.texto);
    const trasUnaLlamada = anterior?.regla?.recienteAlFinal === true && /^\s{4}/u.test(linea.texto);
    return antesDeUnaMarca || trasUnaLlamada ? { ...linea, clase: 'extracto' } : linea;
  });
}

/** La línea de nuestro programa que mejor explica un bloque. */
function causaDe(lineas: readonly LineaLeida[]): Ubicacion | null {
  const propias = lineas.filter(({ propia }) => propia);
  const titular = propias.find(({ clase }) => clase === 'titular' || clase === 'lugar');
  if (titular?.ubicacion) return titular.ubicacion;
  const conLinea = propias.filter(({ ubicacion }) => typeof ubicacion?.linea === 'number');
  const pila = conLinea.filter(({ clase }) => clase === 'pila');
  const masReciente = pila.some(({ regla }) => regla?.recienteAlFinal === true) ? pila.at(-1) : pila[0];
  const contexto = conLinea.find(({ clase, regla }) => clase === 'contexto' && regla?.inclusion !== true);
  const nota = conLinea.find(({ clase }) => clase === 'nota');
  return (masReciente ?? contexto ?? nota)?.ubicacion ?? null;
}

function cerrar(lineas: readonly LineaLeida[], resumen: boolean): Diagnostico {
  const titular = lineas.find(({ clase }) => clase === 'titular');
  const indice = titular === undefined ? -1 : lineas.indexOf(titular);
  const siguiente = lineas[indice + 1];
  const mensaje =
    titular?.regla?.mensajeEnLaSiguiente === true && siguiente !== undefined
      ? siguiente.texto
      : (titular?.mensaje ?? null);
  return {
    clase: resumen ? 'resumen' : titular === undefined ? 'texto' : 'diagnostico',
    lineas: lineas.map(({ texto, clase, ubicacion, propia }) => ({ texto, clase, ubicacion, propia })),
    gravedad: titular?.gravedad ?? null,
    mensaje,
    causa: titular === undefined ? null : causaDe(lineas),
  };
}

/**
 * Parte la salida en bloques. `propios` son los archivos del ejemplo: sus líneas son las que interesan
 * al lector, y las de las bibliotecas se pueden atenuar.
 */
export function leerDiagnosticos(texto: string, propios: readonly string[]): readonly Diagnostico[] {
  const crudas = texto.split(/\r?\n/u);
  if (crudas.at(-1) === '') crudas.pop();
  const lineas = reconocerCodigoCitado(crudas.map((cruda) => leerLinea(cruda, propios)));

  const bloques: Diagnostico[] = [];
  let actual: LineaLeida[] = [];
  let esResumen = false;
  let conTitular = false;
  /**
   * Contexto que llega después de un titular. Si acaba en otro titular, abre su bloque; si acaba en una
   * nota, era el contexto de esa nota y se queda en el bloque de antes. GCC hace las dos cosas.
   */
  let pendiente: LineaLeida[] = [];

  const cerrarActual = (): void => {
    if (actual.length > 0) bloques.push(cerrar(actual, esResumen));
    actual = [];
  };
  const soltarPendiente = (): void => {
    actual.push(...pendiente);
    pendiente = [];
  };

  let anterior: LineaLeida | null = null;
  for (const linea of lineas) {
    const continuaElTitular = anterior?.regla?.mensajeEnLaSiguiente === true;
    anterior = linea;
    if (linea.clase === 'resumen') {
      soltarPendiente();
      if (!esResumen) {
        cerrarActual();
        esResumen = true;
        conTitular = false;
      }
      actual.push(linea);
    } else if (esResumen) {
      const cuerpo = linea.texto.replace(PREFIJO_DE_VALGRIND, '');
      if (linea.regla?.separador === true || cuerpo.trim() === '' || /^\s/u.test(cuerpo)) {
        actual.push(linea);
      } else {
        cerrarActual();
        esResumen = false;
        conTitular = linea.clase === 'titular';
        actual.push(linea);
      }
    } else if (continuaElTitular) {
      actual.push({ ...linea, clase: 'titular' });
    } else if (
      conTitular &&
      (linea.clase === 'contexto' ||
        (pendiente.length > 0 && (linea.clase === 'extracto' || linea.clase === 'marca')))
    ) {
      pendiente.push(linea);
    } else if (conTitular && linea.clase === 'titular') {
      cerrarActual();
      actual = [...pendiente, linea];
      pendiente = [];
    } else {
      soltarPendiente();
      actual.push(linea);
      conTitular ||= linea.clase === 'titular';
    }
  }
  soltarPendiente();
  if (actual.length > 0) bloques.push(cerrar(actual, esResumen));
  return bloques;
}
