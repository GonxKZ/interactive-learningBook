/**
 * De lo que anota un depurador a lo que enseña el libro.
 *
 * El depurador anota direcciones de verdad, que cambian en cada ejecución. Aquí se sustituyen por lo que
 * no cambia: cada dato dice dónde está respecto al comienzo de su región, cada puntero señala la pieza a la
 * que apunta y cada dirección se escribe con una letra, la misma en toda la grabación.
 *
 * El programa se graba dos veces. En la segunda, la memoria que el programa recibe sin inicializar se
 * rellena con un byte que no aparece en ningún texto UTF-8. Un dato que conserva ese relleno es un dato que
 * nadie ha escrito todavía, y no se enseña lo que hubiera ahí. Los valores son siempre los de la primera
 * pasada, en la que no se toca nada.
 */
import { letra } from './direcciones.ts';
import { datosDeInstante } from './ejecucion.ts';
import type {
  BloqueDinamico,
  DatoEnMemoria,
  HiloDeEjecucion,
  InstanteDeEjecucion,
  RegionDeMemoria,
} from './evidencia.ts';
import { limpiarEscrito } from './limpieza.ts';
import type { MaquinaDeEjecucion } from './limpieza.ts';

/** El byte con que se rellena la memoria en la segunda pasada. */
export const BYTE_DE_RELLENO = 'c1';

export interface PunteroObservado {
  /** La dirección que guarda. */
  readonly a: number;
  /** Tamaño de lo que dice su tipo que hay allí; 0 si el tipo no lo dice, como en `void *`. */
  readonly bytes: number;
  /** Si apunta a una función, su nombre. */
  readonly funcion: string | null;
  /** Si es una dirección que el programa tiene de verdad, y no un número cualquiera. */
  readonly dentro: boolean;
}

export interface DatoObservado {
  /** Un elemento de un array se llama por su índice: «[3]». */
  readonly nombre: string;
  readonly tipo: string;
  /** `null` si no está en la memoria: en un registro, o en un lenguaje que no la enseña. */
  readonly direccion: number | null;
  readonly bytes: number;
  readonly valor: string;
  /** Sus bytes en hexadecimal, en el orden en que están. */
  readonly contenido: string | null;
  readonly partes: readonly DatoObservado[];
  readonly puntero: PunteroObservado | null;
  /** Si es un array de `char`: se enseña como un texto, sin partes. */
  readonly texto: boolean;
  readonly estado: DatoEnMemoria['estado'];
}

export interface VariableObservada extends DatoObservado {
  /** Línea en la que se declara. */
  readonly linea: number;
  /** Si el programa ya ha llegado a esa línea. Antes, el compilador puede usar su sitio para otra cosa. */
  readonly nacida: boolean;
}

export interface MarcoObservado {
  /** El mismo mientras dura la llamada. */
  readonly numero: number;
  readonly funcion: string;
  readonly archivo: string;
  readonly linea: number;
  /** El primer byte que ocupa en la pila. */
  readonly inicio: number;
  /** El que sigue al último. */
  readonly fin: number;
  /** Dónde ha guardado los registros que repone al volver. */
  readonly guardados: readonly { readonly registro: string; readonly direccion: number }[];
  readonly datos: readonly VariableObservada[];
}

export interface HiloObservado {
  readonly numero: number;
  readonly nombre: string;
  readonly archivo: string;
  readonly linea: number | null;
  /** De la función más antigua a la que se está ejecutando. */
  readonly pila: readonly MarcoObservado[];
}

export interface GlobalObservada extends DatoObservado {
  /** La función en la que se declara, si es una variable `static` de una función. */
  readonly funcion: string | null;
  /** Si es un texto entre comillas del código, que no tiene nombre. */
  readonly constante: boolean;
}

/** Secciones del ejecutable que se enseñan, y qué guarda cada una. */
export const SECCIONES = {
  '.data': 'Variables globales y estáticas con valor inicial',
  '.bss': 'Variables globales y estáticas que empiezan a cero',
  '.rodata': 'Constantes del programa, como los textos entre comillas',
  '.data.rel.ro': 'Constantes que guardan direcciones: se rellenan al cargar el programa y no cambian más',
  '.tdata': 'Variables propias de este hilo, declaradas con thread_local',
} as const;

export interface RegionObservada {
  readonly seccion: keyof typeof SECCIONES;
  /** De qué hilo es, si es la memoria propia de uno. */
  readonly hilo: number | null;
  readonly inicio: number;
  readonly datos: readonly GlobalObservada[];
}

export interface BloqueObservado {
  readonly numero: number;
  readonly direccion: number;
  readonly bytes: number;
  readonly estado: BloqueDinamico['estado'];
  /** Todo lo que hay en él, como un solo dato; `null` si nada dice de qué tipo es. */
  readonly contenido: DatoObservado | null;
}

export interface InstanteObservado {
  readonly hilos: readonly [HiloObservado, ...HiloObservado[]];
  readonly regiones: readonly RegionObservada[];
  readonly bloques: readonly BloqueObservado[];
  /** Lo que ha devuelto la función que acaba de volver, y el número de su marco. */
  readonly devuelto: { readonly marco: number; readonly dato: DatoObservado } | null;
  readonly salida: string;
}

export interface Observacion {
  readonly instantes: readonly InstanteObservado[];
  /** Los tramos de direcciones que el programa ha tenido en algún momento. */
  readonly zonas: readonly (readonly [inicio: number, fin: number])[];
  /** La zona que el asignador agranda con `brk`; `null` si no la ha usado. */
  readonly monton: readonly [inicio: number, fin: number] | null;
}

// — Lo que está sin inicializar ———————————————————————————————————————————————————————

const RELLENO = new RegExp(`^(?:${BYTE_DE_RELLENO})+$`, 'u');

/** Las dos pasadas están en el mismo sitio del programa. */
function mismoSitio(uno: InstanteObservado, otro: InstanteObservado | undefined): boolean {
  const donde = ({ hilos }: InstanteObservado): string =>
    JSON.stringify(
      hilos.map(({ numero, archivo, linea, pila }) => [
        numero,
        archivo,
        linea,
        pila.map((marco) => [marco.funcion, marco.linea]),
      ]),
    );
  return otro !== undefined && donde(uno) === donde(otro);
}

type SinInicializar = (visto: DatoObservado, relleno: DatoObservado | undefined) => boolean;

const segunElDepurador: SinInicializar = (visto) => visto.estado === 'sin-inicializar';
const segunElRelleno: SinInicializar = (visto, relleno) =>
  relleno === undefined
    ? segunElDepurador(visto, relleno)
    : relleno.estado === 'sin-inicializar' || (relleno.contenido !== null && RELLENO.test(relleno.contenido));

// — Los nombres ————————————————————————————————————————————————————————————————————————

const nombreDeParte = (padre: string, nombre: string): string =>
  nombre.startsWith('[') ? `${padre}${nombre}` : `${padre}.${nombre}`;

/** Plantillas de la biblioteca estándar que GCC escribe con todos sus parámetros por omisión. */
const CADENA = /std::(?:__cxx11::)?basic_string<char, ?std::char_traits<char>, ?std::allocator<char> ?>/gu;
/** shared_ptr lleva escrito en su tipo cómo cuenta con varios hilos, que en Linux es siempre igual. */
const COMO_CUENTA = /<\(__gnu_cxx::_Lock_policy\)2>|, ?\(__gnu_cxx::_Lock_policy\)2/gu;
const POR_OMISION = /, ?std::(?:allocator|default_delete|less|equal_to|hash|char_traits)</u;

/** Quita de una plantilla los argumentos que el programa no ha escrito. */
function sinArgumentosPorOmision(tipo: string): string {
  const encontrado = POR_OMISION.exec(tipo);
  if (encontrado === null) return tipo;
  let abiertos = 0;
  let fin = encontrado.index + encontrado[0].length - 1;
  do {
    if (tipo[fin] === '<') abiertos += 1;
    else if (tipo[fin] === '>') abiertos -= 1;
    fin += 1;
  } while (abiertos > 0 && fin < tipo.length);
  return sinArgumentosPorOmision(tipo.slice(0, encontrado.index) + tipo.slice(fin));
}

/** El tipo como lo escribiría quien programa: «std::vector<int>», sin el asignador que nadie ha pedido. */
export function tipoLegible(tipo: string): string {
  return sinArgumentosPorOmision(tipo.replace(CADENA, 'std::string').replace(COMO_CUENTA, ''))
    .replace(/std::__cxx11::/gu, 'std::')
    .replace(/ +>/gu, '>');
}

/** GCC y Clang nombran una lambda por la función en la que está: «main()::<lambda(int)>», «main::{lambda()#1}». */
const LAMBDA =
  /(?<donde>[\w:~]+)(?:\([^()]*\)(?: const)?)?::(?:<lambda\(.*?\)>|\{lambda\(.*?\)#\d+\})(?:::operator\(\))?/gu;
const SIN_NOMBRE = '(anonymous namespace)';

/** El nombre de una función sin sus parámetros, que el marco ya enseña con su valor. */
export function funcionLegible(funcion: string): string {
  const nombre = tipoLegible(funcion).replace(LAMBDA, 'lambda de $<donde>');
  let abiertos = 0;
  const desde = nombre.startsWith(SIN_NOMBRE) ? SIN_NOMBRE.length : 0;
  for (let lugar = desde; lugar < nombre.length; lugar += 1) {
    if (nombre.startsWith('operator', lugar)) {
      const parametros = nombre.indexOf('(', nombre.startsWith('operator()', lugar) ? lugar + 10 : lugar);
      return parametros === -1 ? nombre : nombre.slice(0, parametros);
    }
    if (nombre[lugar] === '<') abiertos += 1;
    else if (nombre[lugar] === '>') abiertos -= 1;
    else if (nombre[lugar] === '(' && abiertos === 0) return nombre.slice(0, lugar);
  }
  return nombre;
}

// — Componer ——————————————————————————————————————————————————————————————————————————

/** Una pieza con sitio en la memoria, candidata a ser el destino de un puntero. */
interface Lugar {
  readonly inicio: number;
  readonly bytes: number;
  readonly id: string;
  readonly viva: boolean;
  readonly texto: boolean;
}

/** Un dato ya con nombre, cuando todavía falta saber a qué apuntan los punteros. */
interface Pieza {
  readonly dato: DatoObservado;
  readonly id: string;
  readonly nombre: string;
  /** Dirección desde la que se cuenta su desplazamiento. */
  readonly origen: number;
  readonly sinInicializar: boolean;
  /** De un texto, cuáles de sus bytes no ha escrito nadie. */
  readonly sinEscribir: readonly boolean[];
  readonly partes: readonly Pieza[];
}

const NUMERO_SUELTO = /(?<![\p{L}\p{N}_+-])(?:0[xX][0-9a-fA-F]+|\d+)(?![\p{L}\p{N}_])/gu;

function crearLetras(zonas: Observacion['zonas']): {
  readonly nombrar: (direccion: number) => string;
  readonly enTexto: (texto: string) => string;
} {
  const letras = new Map<number, string>();
  const nombrar = (direccion: number): string => {
    const conocida = letras.get(direccion);
    if (conocida !== undefined) return conocida;
    const nueva = `‹${letra(letras.size)}›`;
    letras.set(direccion, nueva);
    return nueva;
  };
  const enTexto = (texto: string): string =>
    texto.replace(NUMERO_SUELTO, (escrito) => {
      const numero = Number(escrito);
      return zonas.some(([inicio, fin]) => numero >= inicio && numero < fin) ? nombrar(numero) : escrito;
    });
  return { nombrar, enTexto };
}

/** Los bytes de un dato, cada uno en dos cifras. */
const bytesDe = (contenido: string | null): readonly string[] => contenido?.match(/../gu) ?? [];

const conservaElRelleno = (dato: DatoObservado): boolean =>
  dato.partes.length === 0 ? segunElRelleno(dato, dato) : dato.partes.every(conservaElRelleno);

/** Un dato como si estuviera en otra dirección, con todas sus partes. */
const trasladar = (dato: DatoObservado, distancia: number): DatoObservado => ({
  ...dato,
  direccion: dato.direccion === null ? null : dato.direccion + distancia,
  partes: dato.partes.map((parte) => trasladar(parte, distancia)),
});

/**
 * Lo que se vio en la primera pasada, salvo que nadie haya escrito en ello y no tenga la misma forma en la
 * segunda. Qué campos enseña un std::string depende de lo que valga su puntero, y ahí manda la basura.
 */
function conSuForma(primero: DatoObservado, segundo: DatoObservado | undefined): DatoObservado {
  if (segundo === undefined || primero.direccion === null || segundo.direccion === null) return primero;
  const mismaForma =
    primero.partes.length === segundo.partes.length &&
    primero.partes.every(({ nombre }, cual) => nombre === segundo.partes[cual]?.nombre);
  return mismaForma || !conservaElRelleno(segundo)
    ? primero
    : trasladar(segundo, primero.direccion - segundo.direccion);
}

function crearPieza(
  primero: DatoObservado,
  relleno: DatoObservado | undefined,
  { id, nombre, origen }: Pick<Pieza, 'id' | 'nombre' | 'origen'>,
  estaSinInicializar: SinInicializar,
): Pieza {
  const visto = conSuForma(primero, relleno);
  const partes = visto.partes.map((parte, indice) =>
    crearPieza(
      parte,
      relleno?.partes[indice],
      { id: nombreDeParte(id, parte.nombre), nombre: parte.nombre, origen },
      estaSinInicializar,
    ),
  );
  return {
    dato: visto,
    id,
    nombre,
    origen,
    // De un conjunto se dice lo que se diga de todas sus partes.
    sinInicializar:
      partes.length === 0
        ? estaSinInicializar(visto, relleno)
        : partes.every((parte) => parte.sinInicializar),
    sinEscribir: visto.texto
      ? bytesDe(relleno?.contenido ?? null).map((byte) => byte === BYTE_DE_RELLENO)
      : [],
    partes,
  };
}

/** Cómo se guarda un byte de un texto en el que no ha escrito nadie. */
const SIN_ESCRIBIR = '__';

/** Cuántos bytes ocupa en UTF-8 la letra que empieza por este. */
function largoDeLetra(byte: string): number {
  const primero = Number.parseInt(byte, 16);
  if (primero >= 0xf0) return 4;
  if (primero >= 0xe0) return 3;
  return primero >= 0xc0 ? 2 : 1;
}

function letraDe(bytes: readonly string[]): string | null {
  try {
    return decodeURIComponent(`%${bytes.join('%')}`);
  } catch {
    return null;
  }
}

/** Lee UTF-8. Un byte que no forma parte de ninguna letra, como el de una cortada, se lee como «\uFFFD». */
function leerUtf8(bytes: readonly string[]): string {
  let texto = '';
  let cual = 0;
  for (let byte = bytes[cual]; byte !== undefined; byte = bytes[cual]) {
    const suyos = bytes.slice(cual, cual + largoDeLetra(byte));
    const letra = letraDe(suyos);
    texto += letra ?? '\uFFFD';
    cual += letra === null ? 1 : suyos.length;
  }
  return texto;
}

/** Un texto se lee hasta su cero o hasta el primer byte que nadie ha escrito. */
function leerTexto({ dato, sinEscribir }: Pieza): { readonly valor: string; readonly bytes: string } {
  const bytes = bytesDe(dato.contenido).map((byte, cual) =>
    sinEscribir[cual] === true ? SIN_ESCRIBIR : byte,
  );
  const fin = bytes.findIndex((byte) => byte === '00' || byte === SIN_ESCRIBIR);
  const escritos = fin === -1 ? bytes : bytes.slice(0, fin);
  return { valor: JSON.stringify(leerUtf8(escritos)), bytes: bytes.join('') };
}

function* todas(piezas: readonly Pieza[]): Generator<Pieza> {
  for (const pieza of piezas) {
    yield pieza;
    yield* todas(pieza.partes);
  }
}

/** El puntero oculto a la tabla virtual. Un objeto puede medir lo mismo, y es al objeto al que se apunta. */
const TABLA_VIRTUAL = '_vptr.';

const lugaresDe = (piezas: readonly Pieza[], viva: boolean): readonly Lugar[] =>
  [...todas(piezas)].flatMap(({ dato: { direccion, bytes, texto }, nombre, id }) =>
    direccion === null || bytes === 0 || nombre.startsWith(TABLA_VIRTUAL)
      ? []
      : [{ inicio: direccion, bytes, id, viva, texto }],
  );

/**
 * La pieza a la que apunta una dirección. Si varias empiezan ahí, como una estructura y su primer campo,
 * es la que tiene el tamaño de lo que dice el tipo del puntero; si no dice nada, la más grande. Si no
 * empieza ninguna, la más pequeña que la contiene. Lo que sigue vivo va antes que un bloque liberado, y si
 * en esa dirección ha habido varios bloques y no queda ninguno, es el último que hubo.
 */
function destinoDe({ a, bytes }: PunteroObservado, lugares: readonly Lugar[]): string | null {
  const contienen = lugares.filter((lugar) => a >= lugar.inicio && a < lugar.inicio + lugar.bytes);
  const vivas = contienen.filter(({ viva }) => viva);
  // Los bloques llegan en el orden en que se reservaron.
  const candidatos = vivas.length > 0 ? vivas : contienen.slice(-1);
  const empiezan = candidatos.filter(({ inicio }) => inicio === a);
  const delTamano = empiezan.find((lugar) => lugar.bytes === bytes);
  if (delTamano !== undefined) return delTamano.id;
  const [primero, ...demas] = empiezan;
  if (primero !== undefined) {
    return demas.reduce((mayor, lugar) => (lugar.bytes > mayor.bytes ? lugar : mayor), primero).id;
  }
  const [uno, ...otros] = candidatos;
  if (uno === undefined) return null;
  const menor = otros.reduce((hasta, lugar) => (lugar.bytes < hasta.bytes ? lugar : hasta), uno);
  // Un texto no tiene partes: se dice a qué letra apunta.
  return menor.texto ? nombreDeParte(menor.id, `[${String(a - menor.inicio)}]`) : menor.id;
}

function sinRepetir(ids: readonly string[]): readonly string[] {
  const veces = new Map<string, number>();
  return ids.map((id) => {
    const cuantas = (veces.get(id) ?? 0) + 1;
    veces.set(id, cuantas);
    return cuantas === 1 ? id : `${id}#${String(cuantas)}`;
  });
}

const conNombre = (seccion: string): string => seccion.slice(1).replace(/\./gu, '-');

export function componerInstantes(
  vista: Observacion,
  rellena: Observacion,
  maquina: MaquinaDeEjecucion,
): readonly InstanteDeEjecucion[] {
  const letras = crearLetras(vista.zonas);
  const separadas = vista.instantes.findIndex(
    (visto, indice) => !mismoSitio(visto, rellena.instantes[indice]),
  );
  const limpiar = (salida: string): string =>
    letras.enTexto(limpiarEscrito({ salida, errores: '' }, maquina).salida);

  return vista.instantes.map((visto, indice): InstanteDeEjecucion => {
    const juntas = separadas === -1 || indice < separadas;
    const relleno = juntas ? rellena.instantes[indice] : undefined;
    const estaSinInicializar = juntas ? segunElRelleno : segunElDepurador;

    const origenes = visto.hilos.map(({ pila }) => pila[0]?.fin ?? 0);
    const pilas = visto.hilos.map((hilo, deHilo) =>
      hilo.pila.map((marco, deMarco) => {
        const suyos = relleno?.hilos[deHilo]?.pila[deMarco]?.datos;
        const ids = sinRepetir(
          marco.datos.map(({ nombre, linea }) => `marco-${String(marco.numero)}/${nombre}:${String(linea)}`),
        );
        return marco.datos.map((dato, cual) =>
          crearPieza(
            dato,
            suyos?.[cual],
            { id: ids[cual] ?? '', nombre: dato.nombre, origen: origenes[deHilo] ?? 0 },
            estaSinInicializar,
          ),
        );
      }),
    );
    const deRegiones = visto.regiones.flatMap((region) => region.datos.map((dato) => ({ region, dato })));
    // Dos archivos pueden tener cada uno su «static int n».
    const idsGlobales = sinRepetir(
      deRegiones.map(({ region, dato }) => {
        if (dato.constante) return `constante/${letras.nombrar(dato.direccion ?? 0)}`;
        const suya = region.hilo === null ? 'global' : `hilo-${String(region.hilo)}`;
        return `${suya}/${dato.funcion === null ? '' : `${funcionLegible(dato.funcion)}.`}${dato.nombre}`;
      }),
    );
    const idGlobal = new Map(deRegiones.map(({ dato }, cual) => [dato, idsGlobales[cual] ?? '']));
    const globales = visto.regiones.map((region) =>
      region.datos.map((dato) =>
        crearPieza(
          dato,
          undefined,
          { id: idGlobal.get(dato) ?? '', nombre: dato.nombre, origen: region.inicio },
          // Lo que está en las secciones del programa tiene valor desde antes de empezar.
          () => false,
        ),
      ),
    );
    const bloques = visto.bloques.map(({ numero, direccion, estado, contenido }, cual) => {
      if (estado === 'liberado' || contenido === null) return [];
      const nombre = {
        id: `bloque-${String(numero)}/0`,
        nombre: `bloque ${String(numero)}`,
        origen: direccion,
      };
      return [
        crearPieza(contenido, relleno?.bloques[cual]?.contenido ?? undefined, nombre, estaSinInicializar),
      ];
    });

    const nacidas = visto.hilos.flatMap(({ pila }, deHilo) =>
      pila.flatMap(({ datos }, deMarco) =>
        (pilas[deHilo]?.[deMarco] ?? []).filter((_, cual) => datos[cual]?.nacida === true),
      ),
    );
    const lugares: readonly Lugar[] = [
      ...visto.bloques.map(({ numero, direccion, bytes, estado }) => ({
        inicio: direccion,
        bytes: Math.max(bytes, 1),
        id: `bloque-${String(numero)}`,
        viva: estado === 'reservado',
        texto: false,
      })),
      ...lugaresDe(nacidas, true),
      ...lugaresDe(globales.flat(), true),
      ...lugaresDe(bloques.flat(), true),
    ];

    const escribirPuntero = (puntero: PunteroObservado): string => {
      if (puntero.a === 0) return 'NULL';
      if (puntero.funcion !== null) return funcionLegible(puntero.funcion);
      return puntero.dentro ? letras.nombrar(puntero.a) : `0x${puntero.a.toString(16)}`;
    };
    const senalar = (puntero: PunteroObservado | null): string | null =>
      puntero === null || puntero.a === 0 || puntero.funcion !== null ? null : destinoDe(puntero, lugares);
    const terminar = (pieza: Pieza): DatoEnMemoria => {
      const { dato, sinInicializar } = pieza;
      const partes = pieza.partes.map(terminar);
      const texto = dato.texto && dato.contenido !== null ? leerTexto(pieza) : null;
      const comun = {
        id: pieza.id,
        nombre: pieza.nombre,
        tipo: tipoLegible(dato.tipo),
        desplazamiento: dato.direccion === null ? null : dato.direccion - pieza.origen,
        bytes: dato.bytes,
        partes,
      };
      if (sinInicializar) {
        return { ...comun, valor: '', representacion: null, apuntaA: null, estado: 'sin-inicializar' };
      }
      return {
        ...comun,
        valor: dato.puntero === null ? (texto?.valor ?? dato.valor) : escribirPuntero(dato.puntero),
        // Los de un conjunto son los de sus partes, y los de un puntero cambian en cada ejecución.
        representacion: partes.length > 0 || dato.puntero !== null ? null : (texto?.bytes ?? dato.contenido),
        apuntaA: senalar(dato.puntero),
        estado: dato.estado === 'sin-inicializar' ? 'vivo' : dato.estado,
      };
    };

    const componerHilo = (hilo: HiloObservado, deHilo: number): HiloDeEjecucion => {
      const origen = origenes[deHilo] ?? 0;
      return {
        id: `hilo-${String(hilo.numero)}`,
        nombre: hilo.nombre,
        archivo: hilo.archivo,
        linea: hilo.linea,
        pila: hilo.pila.map((marco, deMarco) => ({
          id: `marco-${String(marco.numero)}`,
          funcion: funcionLegible(marco.funcion),
          ...(marco.archivo === hilo.archivo ? {} : { archivo: marco.archivo }),
          linea: marco.linea,
          tramo: { desde: marco.inicio - origen, hasta: marco.fin - origen },
          guardados: [...marco.guardados]
            .sort((uno, otro) => uno.direccion - otro.direccion)
            .map(({ registro, direccion }) => ({ registro, desplazamiento: direccion - origen, bytes: 8 })),
          datos: (pilas[deHilo]?.[deMarco] ?? []).map(terminar),
        })),
      };
    };
    const devolver = (): Pick<InstanteDeEjecucion, 'devuelto'> => {
      if (visto.devuelto === null) return {};
      const { marco, dato } = visto.devuelto;
      const valor = dato.puntero === null ? dato.valor : escribirPuntero(dato.puntero);
      if (valor === '') return {};
      return { devuelto: { marco: `marco-${String(marco)}`, valor, apuntaA: senalar(dato.puntero) } };
    };
    const sitioDe = (direccion: number): Pick<BloqueDinamico, 'desplazamiento'> => {
      const [inicio, fin] = vista.monton ?? [0, 0];
      return direccion >= inicio && direccion < fin ? { desplazamiento: direccion - inicio } : {};
    };
    const [primero, ...demas] = visto.hilos;
    return {
      hilos: [componerHilo(primero, 0), ...demas.map((hilo, cual) => componerHilo(hilo, cual + 1))],
      regiones: visto.regiones.map((region, cual): RegionDeMemoria => {
        const suya = region.hilo === null ? null : String(region.hilo);
        return {
          id: suya === null ? `region-${conNombre(region.seccion)}` : `region-hilo-${suya}`,
          nombre: suya === null ? region.seccion : `hilo ${suya}`,
          queGuarda: SECCIONES[region.seccion],
          datos: (globales[cual] ?? []).map(terminar),
        };
      }),
      dinamica: visto.bloques.map(({ numero, direccion, bytes, estado }, cual) => ({
        id: `bloque-${String(numero)}`,
        ...sitioDe(direccion),
        bytes,
        estado,
        contenido: (bloques[cual] ?? []).map(terminar),
      })),
      ...devolver(),
      salida: limpiar(visto.salida),
      comentario: null,
    };
  });
}

// — Comparar ——————————————————————————————————————————————————————————————————————————

const contarInstantes = (cuantos: number): string => `${String(cuantos)} instante${cuantos === 1 ? '' : 's'}`;

const loQueVale = ({ valor, representacion }: DatoEnMemoria): string =>
  `${valor}\u0000${representacion ?? ''}`;

const armazon = (instante: InstanteDeEjecucion): string =>
  JSON.stringify(instante, (clave, valor: unknown) =>
    clave === 'valor' || clave === 'representacion' ? undefined : valor,
  );

/** La primera diferencia entre dos grabaciones del mismo programa, o `null` si cuentan lo mismo. */
export function compararInstantes(
  unos: readonly InstanteDeEjecucion[],
  otros: readonly InstanteDeEjecucion[],
): string | null {
  for (const [indice, uno] of unos.entries()) {
    const otro = otros[indice];
    if (otro === undefined) break;
    const [suyo] = otro.hilos;
    const { archivo, linea } = uno.hilos[0];
    const numero = String(indice + 1);
    if (archivo !== suyo.archivo || linea !== suyo.linea) {
      const enOtroArchivo = archivo === suyo.archivo ? '' : ` de ${suyo.archivo}`;
      return `en el instante ${numero}, una ejecución está en la línea ${String(linea)} de ${archivo} y la otra, en la ${String(suyo.linea)}${enOtroArchivo}`;
    }
    const donde = `en el instante ${numero} (${archivo}, línea ${String(linea)})`;
    if (uno.salida !== otro.salida) return `${donde}, lo escrito hasta ahí no es lo mismo`;
    const suyos = [...datosDeInstante(otro)];
    for (const [cual, dato] of [...datosDeInstante(uno)].entries()) {
      const par = suyos[cual];
      if (par?.id !== dato.id || par.estado !== dato.estado) break;
      if (loQueVale(dato) !== loQueVale(par)) {
        return `${donde}, «${dato.id}» vale ${dato.valor} en una ejecución y ${par.valor} en la otra`;
      }
    }
    if (armazon({ ...uno, salida: '' }) !== armazon({ ...otro, salida: '' })) {
      return `${donde}, la memoria no está dispuesta igual`;
    }
  }
  return unos.length === otros.length
    ? null
    : `una ejecución tiene ${contarInstantes(unos.length)} y la otra, ${String(otros.length)}`;
}
