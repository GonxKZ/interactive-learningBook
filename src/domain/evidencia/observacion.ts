/**
 * De lo que anota un depurador a lo que enseña el libro.
 *
 * El depurador anota direcciones de verdad, que cambian en cada ejecución. Aquí se sustituyen por lo que
 * no cambia: cada dato dice dónde está respecto al comienzo de su región, cada puntero señala la pieza a la
 * que apunta y cada dirección se escribe con una letra, la misma en toda la grabación.
 *
 * El programa se graba dos veces. En la segunda, la memoria que el programa recibe sin inicializar se
 * rellena con un byte que no aparece en ningún texto UTF-8. Un dato que conserva ese relleno es un dato que
 * nadie ha escrito todavía. Los valores que se guardan son siempre los de la primera pasada, en la que no se
 * toca nada.
 */
import { letra } from './direcciones.ts';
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
  readonly estado: DatoEnMemoria['estado'];
}

export interface VariableObservada extends DatoObservado {
  /** Línea en la que se declara. */
  readonly linea: number;
}

export interface MarcoObservado {
  /** El mismo mientras dura la llamada. */
  readonly numero: number;
  readonly funcion: string;
  readonly linea: number;
  /** Dirección desde la que se cuentan sus desplazamientos. */
  readonly base: number;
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
  readonly contenido: readonly DatoObservado[];
}

export interface InstanteObservado {
  readonly hilos: readonly [HiloObservado, ...HiloObservado[]];
  readonly regiones: readonly RegionObservada[];
  readonly bloques: readonly BloqueObservado[];
  readonly salida: string;
}

export interface Observacion {
  readonly instantes: readonly InstanteObservado[];
  /** Los tramos de direcciones que el programa ha tenido en algún momento. */
  readonly zonas: readonly (readonly [inicio: number, fin: number])[];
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
  return sinArgumentosPorOmision(tipo.replace(CADENA, 'std::string'))
    .replace(/std::__cxx11::/gu, 'std::')
    .replace(/ +>/gu, '>');
}

// — Componer ——————————————————————————————————————————————————————————————————————————

/** Una pieza con sitio en la memoria, candidata a ser el destino de un puntero. */
interface Lugar {
  readonly inicio: number;
  readonly bytes: number;
  readonly id: string;
  readonly viva: boolean;
}

/** Un dato ya con nombre, cuando todavía falta saber a qué apuntan los punteros. */
interface Pieza {
  readonly dato: DatoObservado;
  readonly id: string;
  readonly nombre: string;
  readonly base: number;
  readonly sinInicializar: boolean;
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

function crearPieza(
  visto: DatoObservado,
  relleno: DatoObservado | undefined,
  id: string,
  base: number,
  estaSinInicializar: SinInicializar,
): Pieza {
  const partes = visto.partes.map((parte, indice) =>
    crearPieza(parte, relleno?.partes[indice], nombreDeParte(id, parte.nombre), base, estaSinInicializar),
  );
  return {
    dato: visto,
    id,
    nombre: visto.nombre,
    base,
    // De un conjunto se dice lo que se diga de todas sus partes.
    sinInicializar:
      partes.length === 0
        ? estaSinInicializar(visto, relleno)
        : partes.every((parte) => parte.sinInicializar),
    partes,
  };
}

function* todas(piezas: readonly Pieza[]): Generator<Pieza> {
  for (const pieza of piezas) {
    yield pieza;
    yield* todas(pieza.partes);
  }
}

const lugaresDe = (piezas: readonly Pieza[], viva: boolean): readonly Lugar[] =>
  [...todas(piezas)].flatMap(({ dato: { direccion, bytes }, id }) =>
    direccion === null || bytes === 0 ? [] : [{ inicio: direccion, bytes, id, viva }],
  );

/**
 * La pieza a la que apunta una dirección. Si varias empiezan ahí, como una estructura y su primer campo,
 * es la que tiene el tamaño de lo que dice el tipo del puntero; si no dice nada, la más grande. Si no
 * empieza ninguna, la más pequeña que la contiene. Lo que sigue vivo va antes que un bloque liberado.
 */
function destinoDe({ a, bytes }: PunteroObservado, lugares: readonly Lugar[]): string | null {
  const contienen = lugares.filter((lugar) => a >= lugar.inicio && a < lugar.inicio + lugar.bytes);
  const vivas = contienen.filter(({ viva }) => viva);
  const candidatos = vivas.length > 0 ? vivas : contienen;
  const empiezan = candidatos.filter(({ inicio }) => inicio === a);
  const delTamano = empiezan.find((lugar) => lugar.bytes === bytes);
  if (delTamano !== undefined) return delTamano.id;
  const elegir = (lista: readonly Lugar[], mejor: (uno: Lugar, otro: Lugar) => boolean): string | null =>
    lista.reduce<Lugar | null>(
      (hasta, lugar) => (hasta === null || mejor(lugar, hasta) ? lugar : hasta),
      null,
    )?.id ?? null;
  return empiezan.length > 0
    ? elegir(empiezan, (uno, otro) => uno.bytes > otro.bytes)
    : elegir(candidatos, (uno, otro) => uno.bytes < otro.bytes);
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

    const pilas = visto.hilos.map((hilo, deHilo) =>
      hilo.pila.map((marco, deMarco) => {
        const suyos = relleno?.hilos[deHilo]?.pila[deMarco]?.datos;
        const ids = sinRepetir(
          marco.datos.map(({ nombre, linea }) => `marco-${String(marco.numero)}/${nombre}:${String(linea)}`),
        );
        return marco.datos.map((dato, cual) =>
          crearPieza(dato, suyos?.[cual], ids[cual] ?? '', marco.base, estaSinInicializar),
        );
      }),
    );
    const globales = visto.regiones.map((region) =>
      region.datos.map((dato) => {
        const suya = region.hilo === null ? 'global' : `hilo-${String(region.hilo)}`;
        const id = dato.constante
          ? `constante/${letras.nombrar(dato.direccion ?? 0)}`
          : `${suya}/${dato.funcion === null ? '' : `${dato.funcion}.`}${dato.nombre}`;
        // Lo que está en las secciones del programa tiene valor desde antes de empezar.
        return crearPieza(dato, undefined, id, region.inicio, () => false);
      }),
    );
    const bloques = visto.bloques.map((bloque, cual) =>
      bloque.estado === 'liberado'
        ? []
        : bloque.contenido.map((dato, parte) =>
            crearPieza(
              dato,
              relleno?.bloques[cual]?.contenido[parte],
              nombreDeParte(`bloque-${String(bloque.numero)}`, dato.nombre),
              bloque.direccion,
              estaSinInicializar,
            ),
          ),
    );

    const lugares: readonly Lugar[] = [
      ...visto.bloques.map(({ numero, direccion, bytes, estado }) => ({
        inicio: direccion,
        bytes: Math.max(bytes, 1),
        id: `bloque-${String(numero)}`,
        viva: estado === 'reservado',
      })),
      ...lugaresDe(pilas.flat(2), true),
      ...lugaresDe(globales.flat(), true),
      ...lugaresDe(bloques.flat(), true),
    ];

    const escribirPuntero = (puntero: PunteroObservado, sinInicializar: boolean): string => {
      if (puntero.a === 0) return 'NULL';
      if (sinInicializar) return '‹?›';
      if (puntero.funcion !== null) return puntero.funcion;
      return puntero.dentro ? letras.nombrar(puntero.a) : `0x${puntero.a.toString(16)}`;
    };
    const terminar = (pieza: Pieza): DatoEnMemoria => {
      const { dato, sinInicializar } = pieza;
      const partes = pieza.partes.map(terminar);
      const { puntero } = dato;
      const senala = puntero !== null && puntero.a !== 0 && puntero.funcion === null && !sinInicializar;
      const llevaDirecciones = [...todas([pieza])].some((una) => una.dato.puntero !== null);
      return {
        id: pieza.id,
        nombre: pieza.nombre,
        tipo: tipoLegible(dato.tipo),
        desplazamiento: dato.direccion === null ? 0 : dato.direccion - pieza.base,
        bytes: dato.bytes,
        valor:
          puntero === null
            ? sinInicializar && partes.length > 0
              ? ''
              : dato.valor
            : escribirPuntero(puntero, sinInicializar),
        representacion: llevaDirecciones ? null : dato.contenido,
        partes,
        apuntaA: senala ? destinoDe(puntero, lugares) : null,
        estado: sinInicializar ? 'sin-inicializar' : dato.estado === 'sin-inicializar' ? 'vivo' : dato.estado,
      };
    };

    const componerHilo = (hilo: InstanteObservado['hilos'][number], deHilo: number): HiloDeEjecucion => ({
      id: `hilo-${String(hilo.numero)}`,
      nombre: hilo.nombre,
      archivo: hilo.archivo,
      linea: hilo.linea,
      pila: hilo.pila.map((marco, deMarco) => ({
        id: `marco-${String(marco.numero)}`,
        funcion: tipoLegible(marco.funcion),
        linea: marco.linea,
        datos: (pilas[deHilo]?.[deMarco] ?? []).map(terminar),
      })),
    });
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
      dinamica: visto.bloques.map(({ numero, bytes, estado }, cual) => ({
        id: `bloque-${String(numero)}`,
        bytes,
        estado,
        contenido: (bloques[cual] ?? []).map(terminar),
      })),
      salida: limpiar(visto.salida),
      comentario: null,
    };
  });
}

// — Comparar ——————————————————————————————————————————————————————————————————————————

const contarInstantes = (cuantos: number): string => `${String(cuantos)} instante${cuantos === 1 ? '' : 's'}`;

function* datosDe({ hilos, regiones, dinamica }: InstanteDeEjecucion): Generator<DatoEnMemoria> {
  const bajar = function* (datos: readonly DatoEnMemoria[]): Generator<DatoEnMemoria> {
    for (const dato of datos) {
      yield dato;
      yield* bajar(dato.partes);
    }
  };
  for (const { pila } of hilos) for (const { datos } of pila) yield* bajar(datos);
  for (const { datos } of regiones) yield* bajar(datos);
  for (const { contenido } of dinamica) yield* bajar(contenido);
}

/** Lo que hay en un dato sin inicializar no depende del programa, así que no cuenta. */
const loQueVale = ({ estado, valor, representacion }: DatoEnMemoria): string =>
  estado === 'sin-inicializar' ? '' : `${valor}\u0000${representacion ?? ''}`;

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
    const suyos = [...datosDe(otro)];
    for (const [cual, dato] of [...datosDe(uno)].entries()) {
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
