/** Cómo ejecuta cada lenguaje una instrucción del programa, y qué hace con la memoria por el camino. */
import { llega } from './ambito.ts';
import { TAMANO } from './tipos.ts';
import type {
  ComoApunta,
  Configuracion,
  Ejecucion,
  Fallo,
  Hecho,
  Instruccion,
  Lenguaje,
  Lugar,
  Objeto,
  PorQueRecolecta,
  Puntero,
  Tarea,
  Trabajo,
  Variable,
  Vinculo,
} from './tipos.ts';

export type Reglas = Omit<Configuracion, 'programa'>;

export interface Resultado {
  readonly ejecucion: Ejecucion;
  readonly hechos: readonly Hecho[];
}

/** Un paso a medias: la ejecución como va quedando y lo que se ha ido haciendo. */
interface Taller {
  ejecucion: Ejecucion;
  readonly hechos: Hecho[];
  readonly reglas: Reglas;
}

export const ejecucionInicial = (lenguaje: Lenguaje): Ejecucion => ({
  lenguaje,
  marcos: [[]],
  objetos: [],
  pendientes: [],
  perdidos: [],
  fallo: null,
  trabajo: { pedidas: 0, liberadas: 0, cambiosDeContador: 0, recorridos: 0 },
});

// ------------------------------------------------------------------------------- Quién sujeta qué

/** Si en ese lenguaje el puntero mantiene en memoria a su objeto. */
export function sujeta(lenguaje: Lenguaje, vinculo: Vinculo): boolean {
  switch (lenguaje) {
    case 'c':
      return false;
    case 'cpp':
    case 'rust':
      return vinculo === 'unico' || vinculo === 'compartido';
    case 'java':
    case 'python':
      return vinculo !== 'debil';
  }
}

/** Qué contador mueve un puntero, si mueve alguno. */
function contadorDe(lenguaje: Lenguaje, vinculo: Vinculo): 'fuertes' | 'debiles' | null {
  switch (lenguaje) {
    case 'c':
    case 'java':
      return null;
    case 'python':
      return vinculo === 'debil' ? null : 'fuertes';
    case 'cpp':
    case 'rust':
      return vinculo === 'compartido' ? 'fuertes' : vinculo === 'debil' ? 'debiles' : null;
  }
}

/** Destruye en cuanto nadie sujeta, sin esperar a ningún recolector. */
const alInstante = (lenguaje: Lenguaje): boolean => lenguaje !== 'c' && lenguaje !== 'java';

export const buscar = ({ objetos }: Pick<Ejecucion, 'objetos'>, id: string): Objeto | undefined =>
  objetos.find((objeto) => objeto.id === id);

export const variableDe = ({ marcos }: Ejecucion, nombre: string): Variable | undefined =>
  marcos.flat().find((una) => una.nombre === nombre);

/** Los objetos a los que se llega desde las variables, según qué punteros valgan. */
export function alcanzados(ejecucion: Ejecucion, vale: (vinculo: Vinculo) => boolean): ReadonlySet<string> {
  const vistos = new Set<string>();
  const porVer = ejecucion.marcos.flat().map(({ puntero }) => puntero);
  for (let puntero = porVer.pop(); puntero !== undefined; puntero = porVer.pop()) {
    if (puntero === null || !vale(puntero.vinculo) || vistos.has(puntero.objeto)) continue;
    const objeto = buscar(ejecucion, puntero.objeto);
    if (objeto === undefined || objeto.destruido) continue;
    vistos.add(objeto.id);
    porVer.push(...objeto.campos);
  }
  return vistos;
}

/**
 * A lo que el programa puede llegar. En C++ y en Rust, un puntero débil deja volver a un objeto que sigue
 * vivo. En Java y en Python también, pero no impide que el recolector se lo lleve, y por eso no cuenta.
 */
export const alcanzables = (ejecucion: Ejecucion): ReadonlySet<string> =>
  alcanzados(
    ejecucion,
    (vinculo) => vinculo !== 'debil' || (ejecucion.lenguaje !== 'java' && ejecucion.lenguaje !== 'python'),
  );

export const ocupadas = ({ objetos }: Ejecucion): number =>
  objetos.reduce((suma, { ocupa, tamano }) => suma + (ocupa ? tamano : 0), 0);

export const abiertos = ({ objetos }: Ejecucion): readonly string[] =>
  objetos.filter(({ archivo }) => archivo === 'abierto').map(({ id }) => id);

// ----------------------------------------------------------------------------------- Herramientas

const cambiarObjeto = (taller: Taller, id: string, cambios: Partial<Objeto>): void => {
  taller.ejecucion = {
    ...taller.ejecucion,
    objetos: taller.ejecucion.objetos.map((objeto) =>
      objeto.id === id ? { ...objeto, ...cambios } : objeto,
    ),
  };
};

const anotarTrabajo = (taller: Taller, cual: keyof Trabajo, cuanto = 1): void => {
  const { ejecucion } = taller;
  taller.ejecucion = {
    ...ejecucion,
    trabajo: { ...ejecucion.trabajo, [cual]: ejecucion.trabajo[cual] + cuanto },
  };
};

const fallar = (taller: Taller, fallo: Fallo): void => {
  taller.ejecucion = { ...taller.ejecucion, fallo, pendientes: [] };
  taller.hechos.push({ tipo: 'falla', fallo });
};

/** Lo primero de la lista es lo primero que se hará. */
const dejarPendiente = (taller: Taller, tareas: readonly Tarea[]): void => {
  taller.ejecucion = {
    ...taller.ejecucion,
    pendientes: [...taller.ejecucion.pendientes, ...tareas.toReversed()],
  };
};

const cambiarVariable = (taller: Taller, nombre: string, puntero: Puntero | null): void => {
  taller.ejecucion = {
    ...taller.ejecucion,
    marcos: taller.ejecucion.marcos.map((marco) =>
      marco.map((una) => (una.nombre === nombre ? { ...una, puntero } : una)),
    ),
  };
};

export const escribirLugar = ({ variable, campo }: Lugar): string =>
  campo === undefined ? variable : `${variable}.${campo}`;

// ---------------------------------------------------------------------------- Contar y destruir

function contar(
  taller: Taller,
  { objeto: id, vinculo }: Puntero,
  cambio: 1 | -1,
  por: string,
): number | null {
  const cual = contadorDe(taller.ejecucion.lenguaje, vinculo);
  const cuentas = buscar(taller.ejecucion, id)?.cuentas ?? null;
  if (cual === null || cuentas === null) return null;
  const queda = cuentas[cual] + cambio;
  cambiarObjeto(taller, id, { cuentas: { ...cuentas, [cual]: queda } });
  anotarTrabajo(taller, 'cambiosDeContador');
  taller.hechos.push({ tipo: 'cuenta', objeto: id, cual, cambio, queda, por });
  return queda;
}

/** Ejecuta el destructor y deja pendiente lo que arrastra: sus punteros y su memoria. */
function destruir(taller: Taller, id: string): void {
  const objeto = buscar(taller.ejecucion, id);
  if (objeto === undefined) return;
  const { lenguaje } = taller.ejecucion;
  const cierra = objeto.archivo === 'abierto';
  cambiarObjeto(taller, id, { destruido: true, archivo: cierra ? 'cerrado' : objeto.archivo });
  taller.hechos.push({ tipo: 'destruye', objeto: id, cierra });
  const campos = objeto.campos.flatMap((puntero, campo): readonly Tarea[] =>
    puntero === null || !alSoltarPasaAlgo(lenguaje, puntero.vinculo)
      ? []
      : [{ tipo: 'campo', objeto: id, campo }],
  );
  // C++ destruye los miembros al revés de como se declaran; Rust y Python, en el mismo orden.
  dejarPendiente(taller, [
    ...(lenguaje === 'cpp' ? campos.toReversed() : campos),
    { tipo: 'liberar', objeto: id },
  ]);
}

const alSoltarPasaAlgo = (lenguaje: Lenguaje, vinculo: Vinculo): boolean =>
  alInstante(lenguaje) && (sujeta(lenguaje, vinculo) || contadorDe(lenguaje, vinculo) !== null);

/** Desaparece un puntero, y con el último que sujeta desaparece el objeto. */
function soltarPuntero(taller: Taller, puntero: Puntero | null, por: string): void {
  if (puntero === null) return;
  const { lenguaje } = taller.ejecucion;
  if (!alSoltarPasaAlgo(lenguaje, puntero.vinculo)) {
    taller.hechos.push({ tipo: 'deja', objeto: puntero.objeto, por });
    return;
  }
  const queda = contar(taller, puntero, -1, por);
  if (sujeta(lenguaje, puntero.vinculo)) {
    if (queda === null || queda === 0) destruir(taller, puntero.objeto);
    return;
  }
  const objeto = buscar(taller.ejecucion, puntero.objeto);
  const enElloEsta = taller.ejecucion.pendientes.some(
    (tarea) => tarea.tipo === 'liberar' && tarea.objeto === puntero.objeto,
  );
  if (queda === 0 && objeto?.destruido === true && !enElloEsta) liberar(taller, objeto);
}

const vaJunto = ({ ejecucion, reglas }: Taller): boolean =>
  ejecucion.lenguaje === 'rust' || reglas.juntos !== false;

/** Devuelve la memoria de un objeto destruido, o la parte que se pueda. */
function liberar(taller: Taller, { id, cuentas, ocupa, bloque, tamano, archivo }: Objeto): void {
  const miran = cuentas?.debiles ?? 0;
  if (ocupa && miran > 0 && vaJunto(taller)) {
    taller.hechos.push({ tipo: 'retiene', objeto: id, debiles: miran });
    return;
  }
  if (ocupa) {
    cambiarObjeto(taller, id, { ocupa: false });
    anotarTrabajo(taller, 'liberadas');
    taller.hechos.push({ tipo: 'libera', objeto: id, tamano, archivo: archivo === 'abierto' });
  }
  if (bloque && miran === 0) {
    cambiarObjeto(taller, id, { bloque: false });
    anotarTrabajo(taller, 'liberadas');
    taller.hechos.push({ tipo: 'libera-el-bloque', objeto: id });
  }
}

// ------------------------------------------------------------------------------- Los recolectores

/** Lo que sujetan las variables, por el camino que sea. */
const vivosDe = (ejecucion: Ejecucion): ReadonlySet<string> =>
  alcanzados(ejecucion, (vinculo) => sujeta(ejecucion.lenguaje, vinculo));

function recolectar(taller: Taller, motivo: PorQueRecolecta): void {
  const { ejecucion } = taller;
  const { lenguaje } = ejecucion;
  if (lenguaje !== 'java' && lenguaje !== 'python') return;
  const vivos = vivosDe(ejecucion);
  const quedaban = ejecucion.objetos.filter(({ ocupa }) => ocupa);
  const basura = quedaban.filter(({ id }) => !vivos.has(id));
  const caen = new Set(basura.map(({ id }) => id));
  const apuntan = (id: string): number =>
    [
      ...ejecucion.marcos.flat().map(({ puntero }) => puntero),
      ...ejecucion.objetos.filter((objeto) => vivos.has(objeto.id)).flatMap(({ campos }) => campos),
    ].filter((puntero) => puntero?.objeto === id && sujeta(lenguaje, puntero.vinculo)).length;
  taller.ejecucion = {
    ...ejecucion,
    objetos: ejecucion.objetos.map((objeto) => {
      if (caen.has(objeto.id)) {
        return {
          ...objeto,
          destruido: true,
          ocupa: false,
          campos: objeto.campos.map(() => null),
          cuentas: objeto.cuentas === null ? null : { fuertes: 0, debiles: 0 },
          archivo: objeto.archivo === 'abierto' ? 'cerrado' : objeto.archivo,
        };
      }
      return objeto.cuentas === null || !vivos.has(objeto.id)
        ? objeto
        : { ...objeto, cuentas: { ...objeto.cuentas, fuertes: apuntan(objeto.id) } };
    }),
  };
  // El de Java recorre lo vivo; el de Python pasa por todo lo que hay para descubrir qué no lo está.
  const recorridos = lenguaje === 'java' ? vivos.size : quedaban.length;
  anotarTrabajo(taller, 'recorridos', recorridos);
  if (lenguaje === 'python') anotarTrabajo(taller, 'liberadas', basura.length);
  taller.hechos.push({
    tipo: 'recolecta',
    motivo,
    liberados: [...caen],
    cierra: basura.filter(({ archivo }) => archivo === 'abierto').map(({ id }) => id),
    recorridos,
  });
}

// --------------------------------------------------------------------------- Leer y escribir lugares

/** El objeto en el que está un campo; si no se puede llegar a él, el programa falla. */
function duenoDelCampo(taller: Taller, variable: string): Objeto | null {
  const puntero = variableDe(taller.ejecucion, variable)?.puntero ?? null;
  const objeto = puntero === null ? undefined : buscar(taller.ejecucion, puntero.objeto);
  if (objeto === undefined) {
    fallar(taller, { tipo: 'puntero-nulo', variable });
    return null;
  }
  if (objeto.destruido) {
    fallar(taller, { tipo: 'uso-despues-de-liberar', objeto: objeto.id });
    return null;
  }
  return objeto;
}

/** Un lugar ya encontrado, con lo que tiene dentro. */
interface Sitio {
  readonly lugar: Lugar;
  readonly anterior: Puntero | null;
  readonly poner: (puntero: Puntero | null) => void;
}

/** Encuentra un lugar, y declara la variable si no existía. `null` si por el camino falla el programa. */
function encontrar(taller: Taller, lugar: Lugar, vinculo: Vinculo): Sitio | null {
  const { variable, campo } = lugar;
  if (campo !== undefined) {
    const dueno = duenoDelCampo(taller, variable);
    if (dueno === null) return null;
    const indice = taller.reglas.clase.findIndex(({ nombre }) => nombre === campo);
    return {
      lugar,
      anterior: dueno.campos[indice] ?? null,
      poner: (puntero) => {
        cambiarObjeto(taller, dueno.id, { campos: dueno.campos.with(indice, puntero) });
      },
    };
  }
  const suya = variableDe(taller.ejecucion, variable);
  if (suya === undefined) {
    const { ejecucion } = taller;
    const nueva: Variable = { nombre: variable, vinculo, puntero: null };
    taller.ejecucion = {
      ...ejecucion,
      marcos: ejecucion.marcos.with(-1, [...(ejecucion.marcos.at(-1) ?? []), nueva]),
    };
  }
  return {
    lugar,
    anterior: suya?.puntero ?? null,
    poner: (puntero) => {
      cambiarVariable(taller, variable, puntero);
    },
  };
}

/** Guarda un puntero ya contado y suelta el que hubiera. */
function guardar(taller: Taller, { lugar, anterior, poner }: Sitio, puntero: Puntero | null): void {
  poner(puntero);
  soltarPuntero(taller, anterior, escribirLugar(lugar));
}

// ------------------------------------------------------------------------------- Las instrucciones

type De<T extends Instruccion['tipo']> = Extract<Instruccion, { readonly tipo: T }>;

function crear(taller: Taller, instruccion: De<'crear'>): void {
  const { variable, objeto, vinculo, tamano = TAMANO, archivo = false } = instruccion;
  const { reglas } = taller;
  const { lenguaje } = taller.ejecucion;
  const cabe = (): boolean => ocupadas(taller.ejecucion) + tamano <= (reglas.memoria ?? Infinity);
  if (archivo && abiertos(taller.ejecucion).length >= (reglas.archivos ?? Infinity)) {
    fallar(taller, { tipo: 'demasiados-archivos', objeto });
    return;
  }
  // Solo Java prueba a hacer sitio. Python no busca ciclos porque falte memoria.
  if (!cabe() && lenguaje === 'java') recolectar(taller, 'falta-memoria');
  if (!cabe()) {
    fallar(taller, { tipo: 'sin-memoria', objeto });
    return;
  }
  const bloque = lenguaje === 'cpp' && vinculo === 'compartido' && !vaJunto(taller);
  taller.ejecucion = {
    ...taller.ejecucion,
    objetos: [
      ...taller.ejecucion.objetos,
      {
        id: objeto,
        tamano,
        archivo: archivo ? 'abierto' : 'sin-archivo',
        campos: reglas.clase.map(() => null),
        cuentas: contadorDe(lenguaje, vinculo) === null ? null : { fuertes: 1, debiles: 0 },
        destruido: false,
        ocupa: true,
        bloque,
      },
    ],
  };
  anotarTrabajo(taller, 'pedidas', bloque ? 2 : 1);
  const sitio = encontrar(taller, { variable }, vinculo);
  if (sitio !== null) guardar(taller, sitio, { objeto, vinculo });
}

function comoApunta(lenguaje: Lenguaje, vinculo: Vinculo): ComoApunta {
  if (lenguaje === 'c' || sujeta(lenguaje, vinculo)) return 'copia';
  return vinculo === 'debil' ? 'mira' : 'presta';
}

function asignar(taller: Taller, { hacia, de, paso }: De<'asignar'>): void {
  const { lenguaje } = taller.ejecucion;
  const origen = variableDe(taller.ejecucion, de);
  const vinculo = origen === undefined ? null : llega(paso, origen.vinculo);
  if (origen === undefined || vinculo === null) return;
  const nuevo = origen.puntero === null ? null : { objeto: origen.puntero.objeto, vinculo };
  if (nuevo === null && lenguaje === 'python' && paso === 'observar' && origen.vinculo === 'compartido') {
    // `weakref.ref(None)` no existe.
    fallar(taller, { tipo: 'puntero-nulo', variable: de });
    return;
  }
  const sitio = encontrar(taller, hacia, vinculo);
  if (sitio === null) return;
  if (paso === 'mover' && (lenguaje === 'cpp' || lenguaje === 'rust')) {
    cambiarVariable(taller, de, null);
    if (nuevo !== null) taller.hechos.push({ tipo: 'cambia-de-dueno', objeto: nuevo.objeto, de, a: hacia });
  } else if (nuevo !== null) {
    // `shared_ptr` no toca los contadores si a los dos lados hay ya el mismo objeto.
    if (lenguaje === 'cpp' && paso === 'compartir' && sitio.anterior?.objeto === nuevo.objeto) {
      taller.hechos.push({ tipo: 'apunta', lugar: hacia, de, objeto: nuevo.objeto, como: 'ya-estaba' });
      return;
    }
    if (contar(taller, nuevo, 1, escribirLugar(hacia)) === null) {
      const como = comoApunta(lenguaje, vinculo);
      taller.hechos.push({ tipo: 'apunta', lugar: hacia, de, objeto: nuevo.objeto, como });
    }
  }
  guardar(taller, sitio, nuevo);
}

/** El puntero que hay en un lugar. Si para llegar a él hay que pasar por un sitio imposible, el programa falla. */
function punteroEn(taller: Taller, { variable, campo }: Lugar): Puntero | null {
  if (campo === undefined) return variableDe(taller.ejecucion, variable)?.puntero ?? null;
  const dueno = duenoDelCampo(taller, variable);
  return dueno?.campos[taller.reglas.clase.findIndex(({ nombre }) => nombre === campo)] ?? null;
}

function usar(taller: Taller, { lugar }: De<'usar'>): void {
  const { lenguaje } = taller.ejecucion;
  const puntero = punteroEn(taller, lugar);
  if (taller.ejecucion.fallo !== null) return;
  const objeto = puntero === null ? undefined : buscar(taller.ejecucion, puntero.objeto);
  const seComprueba = puntero?.vinculo === 'debil' && lenguaje !== 'c';
  if (objeto === undefined || (objeto.destruido && seComprueba)) {
    taller.hechos.push({ tipo: 'lee-nada', lugar });
    return;
  }
  if (objeto.destruido) {
    fallar(taller, { tipo: 'uso-despues-de-liberar', objeto: objeto.id });
    return;
  }
  // `lock` y `upgrade` cuentan uno más mientras se lee.
  if (seComprueba && (lenguaje === 'cpp' || lenguaje === 'rust'))
    anotarTrabajo(taller, 'cambiosDeContador', 2);
  taller.hechos.push({ tipo: 'lee', objeto: objeto.id });
}

function liberarAMano(taller: Taller, { lugar }: De<'liberar'>): void {
  if (taller.ejecucion.lenguaje !== 'c') return;
  const puntero = punteroEn(taller, lugar);
  const objeto = puntero === null ? undefined : buscar(taller.ejecucion, puntero.objeto);
  if (objeto === undefined) return;
  if (objeto.destruido) {
    fallar(taller, { tipo: 'liberado-dos-veces', objeto: objeto.id });
    return;
  }
  cambiarObjeto(taller, objeto.id, { destruido: true });
  liberar(taller, objeto);
}

/** Se acaba un bloque: C y Java olvidan sus variables; los demás las destruyen una a una. */
function cerrar(taller: Taller): void {
  const { ejecucion } = taller;
  const { lenguaje, marcos } = ejecucion;
  const suyas = marcos.at(-1) ?? [];
  const conTarea = suyas.filter(
    ({ puntero }) => puntero !== null && alSoltarPasaAlgo(lenguaje, puntero.vinculo),
  );
  taller.ejecucion = {
    ...ejecucion,
    marcos: conTarea.length === 0 ? marcos.slice(0, -1) : marcos.with(-1, conTarea),
  };
  const tareas = conTarea.map(({ nombre }): Tarea => ({ tipo: 'variable', nombre }));
  dejarPendiente(taller, lenguaje === 'python' ? tareas : tareas.toReversed());
  hacerTarea(taller);
}

function hacerTarea(taller: Taller): void {
  const { ejecucion } = taller;
  const tarea = ejecucion.pendientes.at(-1);
  if (tarea === undefined) return;
  taller.ejecucion = { ...ejecucion, pendientes: ejecucion.pendientes.slice(0, -1) };
  switch (tarea.tipo) {
    case 'variable': {
      const puntero = variableDe(ejecucion, tarea.nombre)?.puntero ?? null;
      const marcos = ejecucion.marcos.with(
        -1,
        (ejecucion.marcos.at(-1) ?? []).filter(({ nombre }) => nombre !== tarea.nombre),
      );
      taller.ejecucion = {
        ...taller.ejecucion,
        marcos: marcos.at(-1)?.length === 0 ? marcos.slice(0, -1) : marcos,
      };
      soltarPuntero(taller, puntero, tarea.nombre);
      return;
    }
    case 'campo': {
      const objeto = buscar(ejecucion, tarea.objeto);
      if (objeto === undefined) return;
      cambiarObjeto(taller, objeto.id, { campos: objeto.campos.with(tarea.campo, null) });
      const nombre = taller.reglas.clase[tarea.campo]?.nombre ?? '';
      soltarPuntero(taller, objeto.campos[tarea.campo] ?? null, `${objeto.id}.${nombre}`);
      return;
    }
    case 'liberar': {
      const objeto = buscar(ejecucion, tarea.objeto);
      if (objeto !== undefined) liberar(taller, objeto);
      return;
    }
  }
}

function ejecutar(taller: Taller, instruccion: Instruccion): void {
  switch (instruccion.tipo) {
    case 'abrir':
      taller.ejecucion = { ...taller.ejecucion, marcos: [...taller.ejecucion.marcos, []] };
      return;
    case 'cerrar':
      cerrar(taller);
      return;
    case 'crear':
      crear(taller, instruccion);
      return;
    case 'asignar':
      asignar(taller, instruccion);
      return;
    case 'soltar': {
      const vinculo = variableDe(taller.ejecucion, instruccion.lugar.variable)?.vinculo ?? 'debil';
      const sitio = encontrar(taller, instruccion.lugar, vinculo);
      if (sitio !== null) guardar(taller, sitio, null);
      return;
    }
    case 'usar':
      usar(taller, instruccion);
      return;
    case 'liberar':
      liberarAMano(taller, instruccion);
      return;
    case 'recolectar':
      recolectar(taller, 'llamada');
      return;
  }
}

// ----------------------------------------------------------------------------------------- Pasos

/** Hace un paso y mira qué ha quedado fuera del alcance del programa. */
function darPaso(reglas: Reglas, ejecucion: Ejecucion, hacer: (taller: Taller) => void): Resultado {
  const taller: Taller = { ejecucion, hechos: [], reglas };
  hacer(taller);
  const { ejecucion: nueva } = taller;
  // A mitad de una cascada hay objetos sueltos que están a punto de irse, y después de `main` no queda nadie.
  if (nueva.pendientes.length > 0 || nueva.marcos.length === 0) return taller;
  const vivos = alcanzables(nueva);
  const objetos = nueva.objetos
    .filter(
      ({ id, ocupa, destruido }) => ocupa && !destruido && !vivos.has(id) && !nueva.perdidos.includes(id),
    )
    .map(({ id }) => id);
  if (objetos.length === 0) return taller;
  taller.hechos.push({ tipo: 'se-pierden', objetos });
  return { ejecucion: { ...nueva, perdidos: [...nueva.perdidos, ...objetos] }, hechos: taller.hechos };
}

export const ejecutarInstruccion = (
  reglas: Reglas,
  ejecucion: Ejecucion,
  instruccion: Instruccion,
): Resultado =>
  darPaso(reglas, ejecucion, (taller) => {
    ejecutar(taller, instruccion);
  });

/** Lo siguiente que tiene a medias: una variable que se acaba, un campo que se suelta o una memoria que se devuelve. */
export const seguirConLoPendiente = (reglas: Reglas, ejecucion: Ejecucion): Resultado =>
  darPaso(reglas, ejecucion, hacerTarea);

/** El recolector de Java pasa cuando le parece. */
export const recolectarPorSuCuenta = (reglas: Reglas, ejecucion: Ejecucion): Resultado =>
  darPaso(reglas, ejecucion, (taller) => {
    recolectar(taller, 'por-su-cuenta');
  });

/** Ejecuta de un tirón una parte del programa, hasta que acaba o falla. */
export function ejecutarSeguido(
  reglas: Reglas,
  ejecucion: Ejecucion,
  instrucciones: readonly Instruccion[],
): Resultado {
  const hechos: Hecho[] = [];
  let actual = ejecucion;
  const anotar = (resultado: Resultado): void => {
    actual = resultado.ejecucion;
    hechos.push(...resultado.hechos);
  };
  const acabar = (): void => {
    while (actual.pendientes.length > 0) anotar(seguirConLoPendiente(reglas, actual));
  };
  acabar();
  for (const instruccion of instrucciones) {
    if (actual.fallo !== null) break;
    anotar(ejecutarInstruccion(reglas, actual, instruccion));
    acabar();
  }
  return { ejecucion: actual, hechos };
}
