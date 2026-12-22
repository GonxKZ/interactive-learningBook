/** De los pasos del compilador a lo que se dibuja junto al código: bandas, variables, saltos y fallos por líneas. */
import { escribirTipo } from './bajar.ts';
import { chocan, detrasDeReferencia, escribeEn, operandosDe } from './comprobar.ts';
import type { Prestamo, Reglas, Vacios } from './comprobar.ts';
import { ESTATICA, regionesDe } from './mir.ts';
import type { Arista, Cuerpo, Operando, Region, Sitio } from './mir.ts';
import { comprobarPrograma } from './rust.ts';
import type { FuncionComprobada } from './rust.ts';
import type { Analisis, Banda, EstadoDeVariable, Fallo, Mudanza, Permiso, Salto, Variable } from './tipos.ts';

export const SIN_NOMBRE = 'un valor sin nombre';

const campos = (camino: Sitio['camino']): string =>
  camino.map((tramo) => (tramo.paso === 'campo' ? `.${tramo.campo}` : '')).join('');

/** Un sitio como lo escribiría el programa. Lo que sale de `v[i]` se dice con el nombre del vector. */
export function escribirSitio(cuerpo: Cuerpo, { local, camino }: Sitio): string {
  const base = cuerpo.locales[local]?.nombre ?? null;
  if (base !== null) {
    let escrito = base;
    for (const tramo of camino)
      escrito = tramo.paso === 'seguir' ? `*${escrito}` : `${escrito.replace(/^\*+/u, '')}.${tramo.campo}`;
    return escrito;
  }
  // `v[i]` es lo que señala el resultado de una llamada cuyo primer argumento es un préstamo de `v`.
  const elemento = cuerpo.pasos.find((paso) => paso.clase === 'llamar' && paso.a.local === local);
  const vector = elemento?.clase === 'llamar' ? prestadoEn(cuerpo, elemento.argumentos[0]) : null;
  if (vector === null || camino[0]?.paso !== 'seguir') return SIN_NOMBRE;
  return `${escribirSitio(cuerpo, vector).replace(/^\*+/u, '')}[…]${campos(camino.slice(1))}`;
}

/** Lo que presta el temporal que usa un operando, si es que presta algo. */
function prestadoEn({ pasos }: Cuerpo, operando: Operando | undefined): Sitio | null {
  if (operando === undefined || operando.clase === 'constante') return null;
  const presta = pasos.find((paso) => paso.clase === 'asignar' && paso.a.local === operando.sitio.local);
  return presta?.clase === 'asignar' && presta.valor.clase === 'prestar' ? presta.valor.sitio : null;
}

const lineaDe = ({ pasos }: Cuerpo, paso: number): number => pasos[paso]?.linea ?? 0;
const deMenorAMayor = (lineas: Iterable<number>): readonly number[] =>
  [...new Set(lineas)].toSorted((una, otra) => una - otra);

/** Una función comprobada y los identificadores de sus variables, por el número que tienen dentro de ella. */
interface Funcion extends FuncionComprobada {
  readonly nombradas: ReadonlyMap<number, string>;
}

interface Toque {
  readonly sitio: Sitio;
  readonly como: Permiso['como'];
  readonly profundidad: 'honda' | 'somera';
}

/** Qué quiere hacer un paso con cada sitio que toca. */
function toques(cuerpo: Cuerpo, paso: number): readonly Toque[] {
  const este = cuerpo.pasos[paso];
  const destino = escribeEn(cuerpo, paso);
  const usados = operandosDe(cuerpo, paso).flatMap((operando): Toque[] => {
    if (operando.clase === 'constante') return [];
    const como = operando.clase === 'mover' ? 'mover' : 'leer';
    return [{ sitio: operando.sitio, como, profundidad: 'honda' }];
  });
  if (este?.clase === 'asignar' && este.valor.clase === 'prestar') {
    const como = este.valor.modo === 'compartido' ? 'leer' : 'cambiar';
    usados.push({ sitio: este.valor.sitio, como, profundidad: 'honda' });
  }
  return destino === null ? usados : [...usados, { sitio: destino, como: 'cambiar', profundidad: 'somera' }];
}

// ─── Bandas ───────────────────────────────────────────────────────────────────────────────────────

/** Las regiones que caben en una: las de quienes han recibido este préstamo, directamente o de mano en mano. */
function llegaA({ duran }: Cuerpo, desde: Region): ReadonlySet<Region> {
  const vistas = new Set([desde]);
  for (const una of vistas) for (const { mayor, menor } of duran) if (mayor === una) vistas.add(menor);
  return vistas;
}

/**
 * Los pasos a los que se llega con el préstamo en vigor. Para `rustc`, un préstamo se acaba en cuanto choca, porque lo
 * prestado ha muerto o es otro. Para quien mira el dibujo sigue haciendo falta hasta su último uso, y ese es justo el
 * problema.
 */
function ocupa(
  { cuerpo, comprobacion }: FuncionComprobada,
  cual: number,
  prestamo: Prestamo,
): ReadonlySet<number> {
  const region = comprobacion.regiones[prestamo.region] ?? new Set();
  const ocupados = new Set(prestamo.puntos);
  const choques = comprobacion.errores.flatMap((error) => (error.prestamo === cual ? [error.paso] : []));
  const pendientes = new Set(choques);
  for (const paso of pendientes)
    for (const siguiente of cuerpo.siguientes[paso] ?? [])
      if (region.has(siguiente)) {
        ocupados.add(siguiente);
        pendientes.add(siguiente);
      }
  return ocupados;
}

/**
 * Las líneas por las que pasa la banda. Las llaves y las líneas en blanco no tienen pasos, pero el préstamo sigue en
 * vigor al pasar por ellas: en una llave cuentan los saltos que la cruzan, y en una línea en blanco, los que vienen de
 * más arriba. No basta con que esté en vigor en el paso al que se llega, porque puede venir de otra rama.
 */
function lineasDe(
  { pasos, siguientes, llaves }: Cuerpo,
  nace: number,
  vivos: ReadonlySet<number>,
): readonly number[] {
  const loLleva = ({ de, a }: Arista): boolean => (de === nace || vivos.has(de)) && vivos.has(a);
  const suyas = new Set(
    pasos.flatMap(({ linea }, paso) => (paso === nace || vivos.has(paso) ? [linea] : [])),
  );
  const bajan = siguientes.flatMap((van, de) =>
    van.flatMap((a) => (a > de && loLleva({ de, a }) ? [a] : [])),
  );
  const primeros = new Map<number, number>();
  pasos.forEach(({ linea }, paso) => {
    if (!primeros.has(linea)) primeros.set(linea, paso);
  });
  const alEntrar = new Map<number, boolean>();
  for (const { linea, antes, despues } of llaves) {
    const saltos = [...antes, ...despues];
    if (saltos.some(loLleva)) suyas.add(linea);
    // En `} else if n > 1 {` la llave va delante de los pasos de su línea. En `if n > 1 { n = 1; }`, detrás.
    const primero = primeros.get(linea);
    const vaDelante = primero === undefined || saltos.some(({ de, a }) => a === primero && a > de);
    if (vaDelante && !alEntrar.has(linea)) alEntrar.set(linea, antes.some(loLleva));
  }
  for (const [linea, paso] of primeros) if (!alEntrar.has(linea)) alEntrar.set(linea, bajan.includes(paso));
  const escritas = deMenorAMayor(alEntrar.keys());
  escritas.forEach((linea, lugar) => {
    const anterior = escritas[lugar - 1] ?? linea;
    if (alEntrar.get(linea) === true) for (let una = anterior + 1; una < linea; una++) suyas.add(una);
  });
  return deMenorAMayor(suyas);
}

/** Entre que se reserva y que se usa, ¿alguien mira lo prestado? */
const miranEntreMedias = (cuerpo: Cuerpo, { paso, activa, sitio, modo }: Prestamo): boolean =>
  modo === 'en-dos-fases' &&
  cuerpo.pasos.some(
    (_, lugar) =>
      lugar > paso &&
      lugar < (activa ?? 0) &&
      toques(cuerpo, lugar).some((toque) => chocan(sitio, toque.sitio, 'honda')),
  );

function bandasDe(funcion: Funcion, primera: number, reglas: Reglas): ReadonlyMap<number, Banda> {
  const { cuerpo, comprobacion, nombradas } = funcion;
  const bandas = new Map<number, Banda>();
  const culpables = new Set(comprobacion.errores.map(({ prestamo }) => prestamo));
  const deFuera = [ESTATICA, ...cuerpo.universales.map(({ region }) => region)];
  comprobacion.prestamos.forEach((prestamo, cual) => {
    const lineas = lineasDe(cuerpo, prestamo.paso, ocupa(funcion, cual, prestamo));
    const de = nombradas.get(prestamo.sitio.local) ?? null;
    const reservado = miranEntreMedias(cuerpo, prestamo);
    // Los que nacen y mueren dentro de una sentencia, como el de `v.len()`, no se dibujan si no enseñan nada.
    if (!culpables.has(cual) && !reservado && (lineas.length === 1 || de === null)) return;
    const regiones = llegaA(cuerpo, prestamo.region);
    bandas.set(cual, {
      id: `prestamo-${primera + bandas.size}`,
      sitio: escribirSitio(cuerpo, prestamo.sitio),
      exclusivo: prestamo.modo !== 'compartido',
      de,
      lleva: cuerpo.locales.flatMap(({ nombre, tipo }, local) =>
        nombre !== null &&
        local !== prestamo.sitio.local &&
        regionesDe(tipo).some((region) => regiones.has(region))
          ? [{ id: nombradas.get(local) ?? '', nombre }]
          : [],
      ),
      reservado,
      hastaLaLlave: reglas === 'llaves',
      desde: prestamo.linea,
      hasta: lineas.at(-1) ?? prestamo.linea,
      lineas,
      paraSiempre: deFuera.some((region) => regiones.has(region)),
    });
  });
  return bandas;
}

// ─── Variables ────────────────────────────────────────────────────────────────────────────────────

/** Lo que puede estar vacío al acabar una línea. Dentro de un bucle se cuenta como en la primera vuelta. */
function vaciosTras({ cuerpo, comprobacion }: FuncionComprobada, linea: number): ReadonlySet<string> {
  const { pasos, siguientes } = cuerpo;
  const enUnaVuelta = siguientes.some((suyos, paso) =>
    suyos.some(
      (siguiente) =>
        siguiente <= paso && lineaDe(cuerpo, siguiente) <= linea && linea < lineaDe(cuerpo, paso),
    ),
  );
  const { antes, despues }: Vacios = enUnaVuelta ? comprobacion.vaciosSinVueltas : comprobacion.vacios;
  const ultimo = pasos.findLastIndex((paso) => paso.linea <= linea);
  const delante = (siguientes[ultimo] ?? []).filter((siguiente) => siguiente > ultimo);
  // Una llave sin pasos propios es donde se juntan los caminos.
  const seJuntan = lineaDe(cuerpo, ultimo) < linea && delante.length > 0;
  return new Set(
    seJuntan ? delante.flatMap((siguiente) => [...(antes[siguiente] ?? [])]) : (despues[ultimo] ?? []),
  );
}

function variablesDe(funcion: Funcion): readonly Variable[] {
  const { cuerpo, nombradas } = funcion;
  const ultima = cuerpo.pasos.at(-1)?.linea ?? 0;
  const vacios = new Map<number, ReadonlySet<string>>();
  const tras = (linea: number): ReadonlySet<string> => {
    const suyos = vacios.get(linea) ?? vaciosTras(funcion, linea);
    vacios.set(linea, suyos);
    return suyos;
  };
  return cuerpo.locales.flatMap(({ nombre, tipo, cambia, linea, parametro }, numero): readonly Variable[] => {
    if (nombre === null) return [];
    const lineasCon = (cumple: (paso: Cuerpo['pasos'][number]) => boolean): readonly number[] =>
      cuerpo.pasos.flatMap((paso) => (cumple(paso) ? [paso.linea] : []));
    const acaba = lineasCon((paso) => paso.clase === 'acabar' && paso.local === numero);
    const recibe = lineasCon(
      (paso) =>
        (paso.clase === 'asignar' || paso.clase === 'llamar') &&
        paso.a.local === numero &&
        paso.a.camino.length === 0,
    );
    const hasta = parametro || acaba.length === 0 ? ultima : Math.max(...acaba);
    const como = (hastaAqui: number): EstadoDeVariable => {
      const faltan = tras(hastaAqui);
      if (faltan.has(String(numero)))
        return parametro || recibe.some((una) => una <= hastaAqui) ? 'movida' : 'vacía';
      return [...faltan].some((sitio) => sitio.startsWith(`${numero}.`)) ? 'a medias' : 'llena';
    };
    return [
      {
        id: nombradas.get(numero) ?? '',
        nombre,
        tipo: escribirTipo(tipo),
        cambia,
        esReferencia: tipo.clase === 'referencia',
        desde: linea,
        hasta,
        tras: Array.from({ length: Math.max(hasta - linea, 1) }, (_, cuantas) => como(linea + cuantas)),
      },
    ];
  });
}

const mudanzasDe = ({ cuerpo, nombradas }: Funcion): readonly Mudanza[] =>
  cuerpo.pasos.flatMap(({ linea }, paso) =>
    toques(cuerpo, paso).flatMap(({ sitio, como }) => {
      const variable = nombradas.get(sitio.local);
      return como !== 'mover' || variable === undefined || detrasDeReferencia(sitio)
        ? []
        : [{ linea, variable }];
    }),
  );

/** La primera vez que una línea hace algo que un préstamo ya acabado no le habría dejado hacer. */
function permisosDe({ cuerpo, comprobacion, nombradas }: Funcion, bandas: ReadonlyMap<number, Banda>) {
  const permisos: Permiso[] = [];
  for (const [cual, banda] of bandas) {
    const prestado = comprobacion.prestamos[cual]?.sitio;
    if (prestado === undefined || banda.paraSiempre) continue;
    const primero = cuerpo.pasos
      .flatMap(({ linea }, paso) => toques(cuerpo, paso).map((toque) => ({ ...toque, linea })))
      .find(
        ({ linea, sitio, como, profundidad }) =>
          linea > banda.hasta &&
          nombradas.has(sitio.local) &&
          (banda.exclusivo || como !== 'leer') &&
          chocan(prestado, sitio, profundidad),
      );
    if (primero === undefined) continue;
    const permiso = {
      linea: primero.linea,
      sitio: escribirSitio(cuerpo, primero.sitio),
      como: primero.como,
      desde: banda.hasta,
    };
    const repetido = permisos.findIndex(
      ({ linea, sitio }) => linea === permiso.linea && sitio === permiso.sitio,
    );
    if (repetido === -1) permisos.push(permiso);
    else if ((permisos[repetido]?.desde ?? 0) < permiso.desde) permisos[repetido] = permiso;
  }
  return permisos;
}

function saltosDe({ pasos, siguientes }: Cuerpo): readonly Salto[] {
  const lineas = deMenorAMayor(pasos.map(({ linea }) => linea));
  const saltos = new Map<string, Salto>();
  siguientes.forEach((suyos, paso) => {
    const de = pasos[paso]?.linea ?? 0;
    for (const siguiente of suyos) {
      const a = pasos[siguiente]?.linea ?? 0;
      if (a !== de && a !== lineas[lineas.indexOf(de) + 1]) saltos.set(`${de}-${a}`, { de, a });
    }
  });
  return [...saltos.values()];
}

const enOrden = (fallos: readonly Omit<Fallo, 'id'>[]): readonly Fallo[] =>
  fallos
    .toSorted((uno, otro) => uno.seVe - otro.seVe || uno.linea - otro.linea)
    .map((fallo, lugar) => ({ ...fallo, id: `fallo-${lugar + 1}` }));

const NADA: Analisis = {
  noSeEntiende: null,
  bandas: [],
  fallos: [],
  variables: [],
  saltos: [],
  mudanzas: [],
  permisos: [],
};

export function analizar(codigo: string, reglas: Reglas): Analisis {
  const veredicto = comprobarPrograma(codigo, reglas);
  if ('porque' in veredicto) return { ...NADA, noSeEntiende: veredicto };
  const bandas: Banda[] = [];
  const variables: Variable[] = [];
  const saltos: Salto[] = [];
  const mudanzas: Mudanza[] = [];
  const permisos: Permiso[] = [];
  const fallos = veredicto.deDeclaraciones.map(({ codigo: cual, linea }): Omit<Fallo, 'id'> => ({
    codigo: cual,
    linea,
    seVe: linea,
    banda: null,
    sitio: null,
    antes: [],
    mudado: null,
  }));
  for (const { cuerpo, comprobacion } of veredicto.funciones) {
    const conNombre = cuerpo.locales.flatMap(({ nombre }, local) => (nombre === null ? [] : [local]));
    const nombradas = new Map(
      conNombre.map((local, lugar) => [local, `variable-${variables.length + lugar + 1}`] as const),
    );
    const funcion: Funcion = { cuerpo, comprobacion, nombradas };
    const suyas = bandasDe(funcion, bandas.length + 1, reglas);
    bandas.push(...suyas.values());
    variables.push(...variablesDe(funcion));
    saltos.push(...saltosDe(cuerpo));
    mudanzas.push(...mudanzasDe(funcion));
    permisos.push(...permisosDe(funcion, suyas));
    fallos.push(
      ...comprobacion.errores.map(({ codigo: cual, linea, paso, prestamo, sitio, antes, mudado = null }) => ({
        codigo: cual,
        linea,
        seVe: Math.max(linea, lineaDe(cuerpo, paso)),
        banda: prestamo === null ? null : (suyas.get(prestamo)?.id ?? null),
        sitio: sitio === null ? null : escribirSitio(cuerpo, sitio),
        antes,
        mudado,
      })),
    );
  }
  return { ...NADA, bandas, variables, saltos, mudanzas, permisos, fallos: enOrden(fallos) };
}
