/**
 * La comprobación de préstamos sobre los pasos de una función, como la hace `rustc` desde 2018.
 *
 * Tres cuentas. Primero, qué puntos del programa ocupa cada región: aquellos en los que alguna variable que la
 * lleva en su tipo todavía se va a usar, más los que exijan las demás. Segundo, hasta dónde está en vigor cada
 * préstamo, que es mientras su región siga ocupando el punto. Tercero, si algún paso toca un sitio prestado de una
 * manera que ese préstamo no permite.
 */
import { ESTATICA, regionesDe } from './mir.ts';
import type { Cuerpo, Dura, ModoDePrestar, Motivo, Operando, Region, Sitio, Tramo } from './mir.ts';
import { seguirCaminos } from './polonius.ts';
import type { PorCaminos } from './polonius.ts';

export type Codigo =
  | 'E0381'
  | 'E0382'
  | 'E0384'
  | 'E0499'
  | 'E0502'
  | 'E0503'
  | 'E0505'
  | 'E0506'
  | 'E0507'
  | 'E0515'
  | 'E0521'
  | 'E0594'
  | 'E0596'
  | 'E0597'
  | 'E0621'
  | 'E0716';

export interface Prestamo {
  readonly paso: number;
  readonly linea: number;
  readonly sitio: Sitio;
  readonly modo: ModoDePrestar;
  readonly region: Region;
  /** Los pasos en los que está en vigor. */
  readonly puntos: ReadonlySet<number>;
  /** En los de dos fases, el paso en el que empieza a ser exclusivo de verdad. */
  readonly activa: number | null;
}

/**
 * Qué relación hay entre un movimiento y el uso que llega tarde: siempre va antes, va antes solo por algún camino, está
 * en la misma línea, o es de la vuelta anterior de un bucle.
 */
export type Mudado = 'antes' | 'quiza' | 'en-la-misma-linea' | 'en-otra-vuelta';

export interface ErrorDePrestamos {
  /** `null` si `rustc` lo cuenta sin darle código. */
  readonly codigo: Codigo | null;
  readonly linea: number;
  readonly paso: number;
  /** El préstamo con el que choca, si choca con alguno. */
  readonly prestamo: number | null;
  /** Las líneas que lo provocaron antes, como la del movimiento que dejó vacía la variable. */
  readonly antes: readonly number[];
  readonly sitio: Sitio | null;
  /** Solo si se usa algo que se ha movido. */
  readonly mudado?: Mudado;
}

export interface Comprobacion {
  readonly prestamos: readonly Prestamo[];
  readonly errores: readonly ErrorDePrestamos[];
  /** Los pasos que ocupa cada región. */
  readonly regiones: readonly ReadonlySet<number>[];
  /** Lo que puede estar vacío en cada paso, contando con todas las vueltas de los bucles y también sin ellas. */
  readonly vacios: Vacios;
  readonly vaciosSinVueltas: Vacios;
  /** Las variables que todavía se van a leer al llegar a cada paso. */
  readonly vivas: readonly ReadonlySet<number>[];
  /** Con `polonius`, de qué préstamos ha podido salir cada región en cada paso. */
  readonly porCaminos: PorCaminos | null;
}

/** Lo que puede estar vacío antes y después de cada paso: el número de la variable, y los de sus campos. */
export interface Vacios {
  readonly antes: readonly ReadonlySet<string>[];
  readonly despues: readonly ReadonlySet<string>[];
}

/**
 * Hasta dónde llega un préstamo. Con `usos` acaba en el último uso de quien lo lleva, como desde 2018. Con `llaves`
 * dura hasta que se cierra el bloque de quien lo lleva, como antes.
 */
export type Reglas = 'usos' | 'llaves';
/** Con `polonius` se cuenta por caminos, que es lo que hace `rustc` con `-Zpolonius=next`. No se elige en la mesa. */
export type Cuenta = Reglas | 'polonius';

/** Quién exige que una región dure, y en qué línea. */
type Culpable = Pick<Dura, 'linea' | 'motivo'>;

/** Cuánto le dice cada motivo a quien lee el error. */
const DICE: Readonly<Record<Motivo, number>> = {
  devolver: 3,
  argumento: 2,
  guardar: 2,
  paso: 1,
  parametro: 0,
};

type Profundidad = 'honda' | 'somera' | 'destruir';

const entero = (local: number): Sitio => ({ local, camino: [] });

/** ¿Es el mismo tramo? Dos campos distintos no se tocan; seguir un puntero es siempre lo mismo. */
const coincide = (uno: Tramo, otro: Tramo): boolean =>
  uno.paso === 'campo' ? otro.paso === 'campo' && uno.campo === otro.campo : otro.paso === 'seguir';

/** ¿Tocar `acceso` afecta a lo que está prestado en `prestado`? */
export function chocan(prestado: Sitio, acceso: Sitio, profundidad: Profundidad): boolean {
  if (prestado.local !== acceso.local) return false;
  const comunes = Math.min(prestado.camino.length, acceso.camino.length);
  for (let lugar = 0; lugar < comunes; lugar++) {
    const [uno, otro] = [prestado.camino[lugar], acceso.camino[lugar]];
    if (uno === undefined || otro === undefined || !coincide(uno, otro)) return false;
  }
  for (const tramo of prestado.camino.slice(comunes)) {
    if (tramo.paso !== 'seguir') continue;
    // Escribir en un puntero no toca lo que señalaba, y soltar una referencia tampoco.
    if (profundidad === 'somera') return false;
    if (profundidad === 'destruir' && tramo.por !== 'caja') return false;
  }
  return true;
}

export const operandosDe = (cuerpo: Cuerpo, paso: number): readonly Operando[] => {
  const este = cuerpo.pasos[paso];
  if (este?.clase === 'llamar') return este.argumentos;
  if (este?.clase === 'elegir') return [este.operando];
  if (este?.clase !== 'asignar') return [];
  if (este.valor.clase === 'usar') return [este.valor.operando];
  return este.valor.clase === 'juntar' ? este.valor.operandos : [];
};

/** El sitio en el que escribe un paso, si escribe en alguno. */
export const escribeEn = (cuerpo: Cuerpo, paso: number): Sitio | null => {
  const este = cuerpo.pasos[paso];
  return este?.clase === 'asignar' || este?.clase === 'llamar' ? este.a : null;
};

function anterioresDe({ siguientes }: Cuerpo): readonly (readonly number[])[] {
  const anteriores: number[][] = siguientes.map(() => []);
  siguientes.forEach((suyos, paso) => {
    for (const siguiente of suyos) anteriores[siguiente]?.push(paso);
  });
  return anteriores;
}

/**
 * Los pasos a los que se puede llegar, en el orden en que los mira `rustc`: un paso va después de todos los que llevan
 * a él, salvo las vueltas. Entre dos ramas va antes el `else`, y tras un `while` va antes lo de fuera que lo de dentro.
 * Importa porque de varios usos de lo mismo solo se avisa de uno.
 */
function enOrden({ siguientes }: Cuerpo): readonly number[] {
  const vistos = new Set([0]);
  const acabados: number[] = [];
  const pila = [{ paso: 0, quedan: [...(siguientes[0] ?? [])] }];
  for (let aqui = pila.at(-1); aqui !== undefined; aqui = pila.at(-1)) {
    const siguiente = aqui.quedan.shift();
    if (siguiente === undefined) {
      acabados.push(aqui.paso);
      pila.pop();
    } else if (!vistos.has(siguiente)) {
      vistos.add(siguiente);
      pila.push({ paso: siguiente, quedan: [...(siguientes[siguiente] ?? [])] });
    }
  }
  return acabados.toReversed();
}

/** Los pasos en el orden en que `rustc` se encuentra los préstamos: el `if` y todo lo que lo sigue, antes que el `else`. */
function deFrente({ siguientes }: Cuerpo): readonly number[] {
  const vistos = new Set<number>();
  const pila = [0];
  for (let paso = pila.pop(); paso !== undefined; paso = pila.pop()) {
    if (vistos.has(paso)) continue;
    vistos.add(paso);
    pila.push(...(siguientes[paso] ?? []).toReversed());
  }
  return [...vistos];
}

/** Para cada paso, las variables que todavía se van a leer cuando el programa llega a él. */
function vivasEn(
  cuerpo: Cuerpo,
  anteriores: readonly (readonly number[])[],
  cuenta: Cuenta,
): readonly ReadonlySet<number>[] {
  const vivas = cuerpo.pasos.map(() => new Set<number>());
  const pendientes = new Set([...cuerpo.pasos.keys()].toReversed());
  for (const paso of pendientes) {
    pendientes.delete(paso);
    const antes = vivas[paso];
    const este = cuerpo.pasos[paso];
    if (antes === undefined || este === undefined) continue;
    const cuantas = antes.size;
    const mata = new Set<number>();
    const destino = escribeEn(cuerpo, paso);
    if (destino?.camino.length === 0) mata.add(destino.local);
    if (este.clase === 'acabar') mata.add(este.local);
    for (const siguiente of cuerpo.siguientes[paso] ?? [])
      for (const local of vivas[siguiente] ?? []) if (!mata.has(local)) antes.add(local);
    for (const operando of operandosDe(cuerpo, paso))
      if (operando.clase !== 'constante') antes.add(operando.sitio.local);
    if (este.clase === 'asignar' && este.valor.clase === 'prestar') antes.add(este.valor.sitio.local);
    if (destino !== null && destino.camino.length > 0) antes.add(destino.local);
    // Sin mirar los usos, a una variable con nombre se la da por usada hasta su llave.
    if (cuenta === 'llaves' && este.clase === 'acabar' && cuerpo.locales[este.local]?.nombre !== null)
      antes.add(este.local);
    // Lo que se devuelve está en la variable 0.
    if (este.clase === 'devolver') antes.add(0);
    if (antes.size !== cuantas) for (const anterior of anteriores[paso] ?? []) pendientes.add(anterior);
  }
  return vivas;
}

/** Lo que ocupa cada región: pasos del programa y, a partir de `pasos.length`, el final de cada región de la firma. */
function ocupar(cuerpo: Cuerpo, vivas: readonly ReadonlySet<number>[]): readonly Set<number>[] {
  const cuantos = cuerpo.pasos.length;
  const regiones = Array.from({ length: cuerpo.regiones }, () => new Set<number>());
  for (const region of [ESTATICA, ...cuerpo.universales.map((una) => una.region)]) {
    const suya = regiones[region];
    for (let paso = 0; paso < cuantos; paso++) suya?.add(paso);
    suya?.add(cuantos + region);
  }
  vivas.forEach((locales, paso) => {
    for (const local of locales)
      for (const region of regionesDe(cuerpo.locales[local]?.tipo ?? { clase: 'nada' }))
        regiones[region]?.add(paso);
  });
  const porMenor = new Map<Region, Region[]>();
  for (const { mayor, menor } of cuerpo.duran) porMenor.set(menor, [...(porMenor.get(menor) ?? []), mayor]);
  const pendientes = new Set(regiones.keys());
  for (const menor of pendientes) {
    pendientes.delete(menor);
    for (const mayor of porMenor.get(menor) ?? []) {
      const suya = regiones[mayor];
      if (suya === undefined) continue;
      const cuantas = suya.size;
      for (const punto of regiones[menor] ?? []) suya.add(punto);
      if (suya.size !== cuantas) pendientes.add(mayor);
    }
  }
  return regiones;
}

/** Quien pone otro valor en la variable, o la deja morir, se olvida de lo que tenía prestado. */
function seOlvida(cuerpo: Cuerpo, prestado: Sitio, punto: number): boolean {
  const paso = cuerpo.pasos[punto];
  const escrito = paso?.clase === 'asignar' ? paso.a : null;
  return (
    (paso?.clase === 'acabar' && paso.local === prestado.local) ||
    (escrito !== null && chocan(prestado, escrito, 'honda'))
  );
}

/** Los préstamos que hay que vigilar: lo que está detrás de una referencia compartida no lo puede cambiar nadie. */
function prestamosDe(
  cuerpo: Cuerpo,
  regiones: readonly ReadonlySet<number>[],
  llega: ReadonlySet<number>,
): readonly Prestamo[] {
  const hechos = cuerpo.pasos.flatMap((paso, lugar) => {
    if (!llega.has(lugar) || paso.clase !== 'asignar' || paso.valor.clase !== 'prestar') return [];
    const { sitio, modo, region } = paso.valor;
    if (sitio.camino.some((tramo) => tramo.paso === 'seguir' && tramo.por === 'compartida')) return [];
    return [{ paso: lugar, linea: paso.linea, sitio, modo, region, destino: paso.a.local }];
  });
  return hechos.map(({ destino, ...prestamo }): Prestamo => {
    const region = regiones[prestamo.region] ?? new Set();
    const puntos = new Set<number>();
    const pendientes = [...(cuerpo.siguientes[prestamo.paso] ?? [])];
    for (let punto = pendientes.pop(); punto !== undefined; punto = pendientes.pop()) {
      if (puntos.has(punto) || !region.has(punto)) continue;
      puntos.add(punto);
      if (!seOlvida(cuerpo, prestamo.sitio, punto)) pendientes.push(...(cuerpo.siguientes[punto] ?? []));
    }
    const activa =
      prestamo.modo === 'en-dos-fases'
        ? cuerpo.pasos.findIndex(
            (_, lugar) =>
              lugar > prestamo.paso &&
              operandosDe(cuerpo, lugar).some(
                (operando) => operando.clase !== 'constante' && operando.sitio.local === destino,
              ),
          )
        : null;
    return { ...prestamo, puntos, activa };
  });
}

// ─── Qué está lleno y qué se ha movido ────────────────────────────────────────────────────────────

/** El sitio hasta la primera referencia: lo que hay detrás no se puede mover, y está lleno si lo está ella. */
function propio({ local, camino }: Sitio): string {
  let clave = String(local);
  for (const tramo of camino) {
    if (tramo.paso === 'campo') clave += `.${tramo.campo}`;
    else if (tramo.por === 'caja') clave += '.*';
    else break;
  }
  return clave;
}
export const detrasDeReferencia = ({ camino }: Sitio): boolean =>
  camino.some((tramo) => tramo.paso === 'seguir' && tramo.por !== 'caja');

const contiene = (mayor: string, menor: string): boolean => menor === mayor || menor.startsWith(`${mayor}.`);

/** Un sitio y todos los que lo contienen, del mayor al menor. */
const desdeLaVariable = (clave: string): readonly string[] =>
  clave.split('.').map((_, lugar, partes) => partes.slice(0, lugar + 1).join('.'));

/**
 * ¿Es `mayor` el mismo sitio que `menor`, o uno que lo contiene? Para `rustc`, un campo que lleva préstamos es distinto
 * cada vez que se nombra, porque cada vez que lo lee le da regiones nuevas.
 */
const abarca = (mayor: Sitio, menor: Sitio): boolean =>
  mayor.local === menor.local &&
  mayor.camino.every((tramo, lugar) => {
    const otro = menor.camino[lugar];
    return otro !== undefined && coincide(tramo, otro) && !(tramo.paso === 'campo' && tramo.lleva);
  });

class Comprobador {
  private readonly errores = new Map<string, ErrorDePrestamos>();
  private readonly movidas = new Map<string, { sitio: Sitio; error: ErrorDePrestamos }>();
  private readonly avisados = new Set<string>();
  /** Los pasos que quieren prestar en exclusiva algo de una variable que no es `mut`. */
  private readonly sinPermiso = new Map<number, { readonly pasos: Set<number>; readonly sitio: Sitio }>();
  private readonly cuerpo: Cuerpo;
  private readonly anteriores: readonly (readonly number[])[];
  private readonly orden: readonly number[];
  private readonly llega: ReadonlySet<number>;
  private readonly regiones: readonly ReadonlySet<number>[];
  private readonly prestamos: readonly Prestamo[];
  /** En qué orden se miran. De los que chocan con lo mismo solo se cuenta el primero. */
  private readonly turnos: readonly number[];
  /** Lo que se le exige a cada región. */
  private readonly exigen: ReadonlyMap<Region, readonly Dura[]>;
  /** Las variables y los trozos suyos que alguien saca o rellena: de cada uno se sigue si puede estar vacío. */
  private readonly sitios: ReadonlySet<string>;
  private readonly vacios: Vacios;
  private readonly vaciosSinVueltas: Vacios;
  private readonly estrenadas: readonly ReadonlySet<number>[];
  private readonly vivas: readonly ReadonlySet<number>[];
  private readonly porCaminos: PorCaminos | null;

  constructor(cuerpo: Cuerpo, cuenta: Cuenta) {
    this.cuerpo = cuerpo;
    this.anteriores = anterioresDe(cuerpo);
    this.orden = enOrden(cuerpo);
    this.llega = new Set(this.orden);
    this.vivas = vivasEn(cuerpo, this.anteriores, cuenta);
    this.regiones = ocupar(cuerpo, this.vivas);
    const prestamos = prestamosDe(cuerpo, this.regiones, this.llega);
    const olvida = (cual: number, paso: number): boolean => {
      const suyo = prestamos[cual];
      return suyo !== undefined && seOlvida(cuerpo, suyo.sitio, paso);
    };
    this.porCaminos = cuenta === 'polonius' ? seguirCaminos(cuerpo, this.vivas, prestamos, olvida) : null;
    this.prestamos = prestamos.map((uno, cual) => ({
      ...uno,
      puntos: this.porCaminos?.puntos[cual] ?? uno.puntos,
    }));
    const orden = deFrente(cuerpo);
    this.turnos = this.prestamos
      .map(({ paso }, cual) => ({ cual, llega: orden.indexOf(paso) }))
      .toSorted((uno, otro) => uno.llega - otro.llega)
      .map(({ cual }) => cual);
    this.exigen = Map.groupBy(cuerpo.duran, ({ mayor }) => mayor);
    this.sitios = new Set([
      ...cuerpo.locales.keys().map(String),
      ...cuerpo.pasos.flatMap((_, paso) =>
        [
          ...this.salenEn(paso),
          ...(escribeEn(cuerpo, paso) === null ? [] : [escribeEn(cuerpo, paso) ?? entero(0)]),
        ]
          .filter((sitio) => !detrasDeReferencia(sitio))
          .flatMap((sitio) => desdeLaVariable(propio(sitio))),
      ),
    ]);
    const deLocal = (local: number): readonly string[] =>
      [...this.sitios].filter((sitio) => contiene(String(local), sitio));
    const alEmpezar = cuerpo.locales.flatMap(({ parametro }, local) => (parametro ? [] : deLocal(local)));
    const vaciarse = (paso: number, antes: ReadonlySet<string>): ReadonlySet<string> => {
      const despues = new Set(antes);
      const vaciar = (clave: string): void => {
        for (const sitio of this.sitios) if (contiene(clave, sitio)) despues.add(sitio);
      };
      for (const sitio of this.salenEn(paso)) if (!detrasDeReferencia(sitio)) vaciar(propio(sitio));
      const este = cuerpo.pasos[paso];
      if (este?.clase === 'acabar') vaciar(String(este.local));
      const destino = escribeEn(cuerpo, paso);
      if (destino !== null && !detrasDeReferencia(destino))
        for (const sitio of despues) if (contiene(propio(destino), sitio)) despues.delete(sitio);
      return despues;
    };
    this.vacios = this.propagar(new Set(alEmpezar), vaciarse, true);
    this.vaciosSinVueltas = this.propagar(new Set(alEmpezar), vaciarse, false);
    const parametros = cuerpo.locales.flatMap(({ parametro }, local) => (parametro ? [local] : []));
    this.estrenadas = this.propagar(
      new Set(parametros),
      (paso, antes) => {
        const despues = new Set(antes);
        const este = cuerpo.pasos[paso];
        const destino = escribeEn(cuerpo, paso);
        if (este?.clase === 'acabar') despues.delete(este.local);
        if (destino?.camino.length === 0) despues.add(destino.local);
        return despues;
      },
      true,
    ).antes;
  }

  /** Lleva un conjunto hacia delante por todos los caminos. Sin vueltas, nadie regresa a la cabeza de un bucle. */
  private propagar<T>(
    alEmpezar: ReadonlySet<T>,
    pasar: (paso: number, antes: ReadonlySet<T>) => ReadonlySet<T>,
    conVueltas: boolean,
  ): { readonly antes: readonly ReadonlySet<T>[]; readonly despues: readonly ReadonlySet<T>[] } {
    const entradas = this.cuerpo.pasos.map(() => new Set<T>());
    const salidas = this.cuerpo.pasos.map((): ReadonlySet<T> => new Set());
    for (const uno of alEmpezar) entradas[0]?.add(uno);
    const pendientes = new Set(this.orden);
    for (const paso of pendientes) {
      pendientes.delete(paso);
      const despues = pasar(paso, entradas[paso] ?? new Set());
      salidas[paso] = despues;
      for (const siguiente of this.cuerpo.siguientes[paso] ?? []) {
        const suya = entradas[siguiente];
        if (suya === undefined || (!conVueltas && siguiente <= paso)) continue;
        const cuantos = suya.size;
        for (const uno of despues) suya.add(uno);
        if (suya.size !== cuantos) pendientes.add(siguiente);
      }
    }
    return { antes: entradas, despues: salidas };
  }

  private salenEn(paso: number): readonly Sitio[] {
    return operandosDe(this.cuerpo, paso).flatMap((operando) =>
      operando.clase === 'mover' ? [operando.sitio] : [],
    );
  }

  comprobar(): Comprobacion {
    for (const paso of this.orden) this.mirar(paso);
    for (const paso of this.orden) this.siSePara(paso);
    this.firmas();
    for (const { error } of this.movidas.values()) this.anotar(error);
    this.permisos();
    return {
      prestamos: this.prestamos,
      errores: [...this.errores.values()].toSorted(
        (uno, otro) => uno.linea - otro.linea || uno.paso - otro.paso,
      ),
      regiones: this.regiones.map(
        (region) => new Set([...region].filter((punto) => punto < this.cuerpo.pasos.length)),
      ),
      vacios: this.vacios,
      vaciosSinVueltas: this.vaciosSinVueltas,
      vivas: this.vivas,
      porCaminos: this.porCaminos,
    };
  }

  /** Con uno, `rustc` señala el préstamo. Con más, los junta y señala la línea en la que falta el `mut`. */
  private permisos(): void {
    for (const [local, { pasos, sitio }] of this.sinPermiso) {
      const [paso = 0] = pasos;
      const donde = [...pasos].map((cual) => this.cuerpo.pasos[cual]?.linea ?? 0);
      const [linea = 0] = pasos.size > 1 ? [this.cuerpo.locales[local]?.linea] : donde;
      this.anotar({
        codigo: 'E0596',
        linea,
        paso,
        prestamo: null,
        antes: pasos.size > 1 ? [...new Set(donde)] : [],
        sitio,
      });
    }
  }

  private anotar(error: ErrorDePrestamos): void {
    const clave = `${error.codigo ?? ''}/${error.linea}/${error.sitio === null ? '' : this.clave(error.sitio)}`;
    if (!this.errores.has(clave)) this.errores.set(clave, error);
  }
  private clave({ local, camino }: Sitio): string {
    return [local, ...camino.map((tramo) => (tramo.paso === 'campo' ? tramo.campo : '*'))].join('.');
  }

  private mirar(paso: number): void {
    const este = this.cuerpo.pasos[paso];
    if (este === undefined) return;
    this.prestamos.forEach((prestamo, cual) => {
      if (prestamo.activa === paso) this.tocar(paso, prestamo.sitio, 'activar', 'honda', cual);
    });
    switch (este.clase) {
      case 'asignar':
        if (este.valor.clase === 'prestar') {
          const { sitio, modo } = este.valor;
          this.tocar(
            paso,
            sitio,
            modo === 'compartido' ? 'mirar' : modo === 'exclusivo' ? 'prestar' : 'reservar',
            'honda',
          );
          this.lleno(paso, sitio);
        } else for (const operando of operandosDe(this.cuerpo, paso)) this.gastar(paso, operando);
        this.escribir(paso, este.a, 'somera');
        return;
      case 'llamar':
        for (const operando of este.argumentos) this.gastar(paso, operando);
        this.escribir(paso, este.a, 'honda');
        return;
      case 'elegir':
        this.gastar(paso, este.operando);
        return;
      case 'destruir':
        this.tocar(paso, este.sitio, este.cambia ? 'cambiar' : 'soltar', 'destruir');
        return;
      case 'acabar':
        this.tocar(paso, entero(este.local), 'soltar', 'somera');
        return;
      case 'devolver':
        this.cuerpo.locales.forEach(({ parametro }, local) => {
          if (parametro) this.tocar(paso, entero(local), 'soltar', 'somera');
        });
        return;
      case 'nada':
    }
  }

  private gastar(paso: number, operando: Operando): void {
    if (operando.clase === 'constante') return;
    const { clase, sitio } = operando;
    if (clase === 'mover' && detrasDeReferencia(sitio)) this.error('E0507', paso, sitio);
    this.tocar(paso, sitio, clase, 'honda');
    this.lleno(paso, sitio);
  }

  private escribir(paso: number, sitio: Sitio, profundidad: Profundidad): void {
    const { local, camino } = sitio;
    // Para escribir en un campo o detrás de un puntero, lo de antes tiene que estar lleno.
    for (let hasta = camino.length - 1; hasta >= 0; hasta--) {
      const base = { local, camino: camino.slice(0, hasta) };
      if (camino[hasta]?.paso === 'seguir') {
        this.sinVaciar(paso, base);
        break;
      }
      const vacio = desdeLaVariable(propio(base)).find((uno) => this.vacios.antes[paso]?.has(uno) === true);
      if (vacio !== undefined) this.falta(paso, vacio, base);
    }
    this.tocar(paso, sitio, 'escribir', profundidad);
  }

  private error(
    codigo: Codigo | null,
    paso: number,
    sitio: Sitio | null,
    prestamo: number | null = null,
  ): void {
    const linea = this.cuerpo.pasos[paso]?.linea ?? 0;
    this.anotar({ codigo, linea, paso, prestamo, antes: [], sitio });
  }

  /** ¿Se puede cambiar lo que hay en este sitio? Detrás de `&` no, y detrás de `&mut` da igual cómo sea la variable. */
  private cambiable({ local, camino }: Sitio): boolean {
    if (camino.some((tramo) => tramo.paso === 'seguir' && tramo.por === 'compartida')) return false;
    return (
      camino.some((tramo) => tramo.paso === 'seguir' && tramo.por === 'exclusiva') ||
      this.cuerpo.locales[local]?.cambia === true
    );
  }

  private tocar(
    paso: number,
    sitio: Sitio,
    como:
      'copiar' | 'mirar' | 'mover' | 'prestar' | 'reservar' | 'activar' | 'escribir' | 'cambiar' | 'soltar',
    profundidad: Profundidad,
    propioPrestamo: number | null = null,
  ): void {
    // Destruir una variable y darla por muerta es lo mismo para quien lo lee: se avisa una vez por línea.
    const deLinea = como === 'soltar' || como === 'cambiar' || como === 'escribir';
    const clave = `${this.clave(sitio)}@${deLinea ? `línea ${this.cuerpo.pasos[paso]?.linea ?? 0}` : paso}`;
    if (como === 'activar' && this.avisados.has(`reserva ${this.clave(sitio)}`)) return;
    // `a += 1` lee y escribe de una vez. Si ya se ha dicho que no se puede leer, no se añade que no se puede escribir.
    if (como === 'escribir' && abarca(sitio, sitio) && this.avisados.has(`${this.clave(sitio)}@${paso}`))
      return;
    if (this.avisados.has(clave)) return;
    // De una variable que nunca ha tenido valor no se dice que le falte el `mut`: lo primero que le falta es el valor.
    const prohibido = this.estrenadas[paso]?.has(sitio.local) === true && !this.cambiable(sitio);
    if ((como === 'prestar' || como === 'reservar') && prohibido) {
      if (detrasDeReferencia(sitio)) this.error('E0596', paso, sitio);
      else {
        const suyo = this.sinPermiso.get(sitio.local) ?? { pasos: new Set(), sitio };
        suyo.pasos.add(paso);
        this.sinPermiso.set(sitio.local, suyo);
      }
      this.avisados.add(clave);
    }
    if (como === 'escribir' && prohibido) {
      this.error(sitio.camino.length === 0 ? 'E0384' : 'E0594', paso, sitio);
      this.avisados.add(clave);
    }
    for (const cual of this.turnos) {
      const prestamo = this.prestamos[cual];
      if (
        prestamo === undefined ||
        cual === propioPrestamo ||
        !prestamo.puntos.has(paso) ||
        !chocan(prestamo.sitio, sitio, profundidad)
      )
        continue;
      const compartido = prestamo.modo === 'compartido';
      const lee = como === 'copiar' || como === 'mirar';
      if (compartido && (lee || como === 'reservar')) continue;
      const reservado = prestamo.activa !== null && prestamo.paso < paso && paso < prestamo.activa;
      if (lee && reservado) continue;
      this.avisados.add(como === 'reservar' ? `reserva ${this.clave(sitio)}` : clave);
      this.avisados.add(clave);
      if (como === 'soltar') {
        this.noViveBastante(paso, cual, prestamo);
        return;
      }
      const codigo: Record<typeof como, Codigo> = {
        copiar: 'E0503',
        mirar: 'E0502',
        mover: 'E0505',
        escribir: 'E0506',
        cambiar: 'E0506',
        prestar: compartido ? 'E0502' : 'E0499',
        reservar: 'E0499',
        activar: compartido ? 'E0502' : 'E0499',
      };
      const donde = como === 'activar' ? (this.prestamos[propioPrestamo ?? cual]?.paso ?? paso) : paso;
      this.error(codigo[como], donde, sitio, cual);
      return;
    }
  }

  /** Lo prestado muere antes que quien lo tiene prestado. El código depende de quién lo tenga y de qué sea. */
  private noViveBastante(paso: number, cual: number, prestamo: Prestamo): void {
    if (this.avisados.has(`muere ${cual}`)) return;
    this.avisados.add(`muere ${cual}`);
    const { sitio, linea } = prestamo;
    // Si ya se ha dicho que ese préstamo no se podía hacer, no se dice además que dura demasiado.
    if (this.avisados.has(`${sitio.local}@${prestamo.paso}`)) return;
    const cota = this.cotaDe(prestamo.region);
    const porque = cota === null ? null : this.porQueDura(prestamo.region, cota);
    if (porque?.motivo === 'devolver') {
      this.anotar({ codigo: 'E0515', linea: porque.linea, paso, prestamo: cual, antes: [], sitio });
      return;
    }
    const temporal = this.cuerpo.locales[sitio.local]?.nombre === null;
    this.anotar({ codigo: temporal ? 'E0716' : 'E0597', linea, paso, prestamo: cual, antes: [], sitio });
  }

  /** Las regiones de la firma, o la de todo el programa, que caben en una: las que la obligan a durar más que la función. */
  private deLaFirma(region: Region): readonly Region[] {
    const { pasos, universales } = this.cuerpo;
    return [ESTATICA, ...universales.map((una) => una.region)].filter(
      (una) => this.regiones[region]?.has(pasos.length + una) === true,
    );
  }

  /** ¿Se queda con él en este paso alguien que dura más que la función? */
  private seEscapa(cual: number, paso: number, { region, puntos }: Prestamo): boolean {
    return this.porCaminos === null
      ? puntos.has(paso) && this.deLaFirma(region).length > 0
      : this.porCaminos.seEscapa[cual]?.has(paso) === true;
  }

  /** Lo que se sabe por la firma: ¿dura `mayor` por lo menos lo que `menor`? */
  private seSabe(mayor: Region, menor: Region): boolean {
    const vistas = new Set([mayor]);
    for (const una of vistas)
      for (const otra of this.cuerpo.sabidas) if (otra.mayor === una) vistas.add(otra.menor);
    return mayor === ESTATICA || vistas.has(menor);
  }

  /** De las que caben en una región, la que dura más que todas. Entre dos que no se pueden comparar, la última. */
  private cotaDe(region: Region): Region | null {
    const [primera = null, ...otras] = this.deLaFirma(region);
    return otras.reduce((cota, una) => (cota !== null && this.seSabe(cota, una) ? cota : una), primera);
  }

  /** ¿La nombra algún paso al que se llegue? */
  private seUsa(local: number): boolean {
    return this.orden.some((paso) => {
      const este = this.cuerpo.pasos[paso];
      const presta = este?.clase === 'asignar' && este.valor.clase === 'prestar' ? este.valor.sitio : null;
      return (
        presta?.local === local ||
        escribeEn(this.cuerpo, paso)?.local === local ||
        operandosDe(this.cuerpo, paso).some((uno) => uno.clase !== 'constante' && uno.sitio.local === local)
      );
    });
  }

  /** Lo que se usa tiene que estar lleno, él y todo lo que tiene dentro. */
  private lleno(paso: number, sitio: Sitio): void {
    if (this.sinVaciar(paso, sitio) || detrasDeReferencia(sitio)) return;
    const dentro = this.vacioDentroDe(propio(sitio), this.vacios.antes[paso] ?? new Set());
    if (dentro !== null) this.falta(paso, dentro, sitio);
  }
  /** Si el sitio, o lo que lo contiene, puede estar vacío: entonces ya no se mira lo que tiene dentro. */
  private sinVaciar(paso: number, sitio: Sitio): boolean {
    const cercano = desdeLaVariable(propio(sitio)).findLast((uno) => this.sitios.has(uno));
    if (cercano === undefined || this.vacios.antes[paso]?.has(cercano) !== true) return false;
    this.falta(paso, cercano, sitio);
    return true;
  }
  /**
   * De varios trozos vacíos se mira uno solo. `rustc` busca primero entre los hermanos, del último que nombra el programa
   * al primero, y después dentro de cada uno, empezando por el último que ha mirado.
   */
  private vacioDentroDe(clave: string, vacios: ReadonlySet<string>): string | null {
    const dentroDe = (mayor: string): string[] =>
      [...this.sitios].filter(
        (otro) => otro.startsWith(`${mayor}.`) && !otro.slice(mayor.length + 1).includes('.'),
      );
    const porVer = [dentroDe(clave)];
    for (let hermanos = porVer.pop(); hermanos !== undefined; hermanos = porVer.pop()) {
      const uno = hermanos.pop();
      if (uno === undefined) continue;
      if (vacios.has(uno)) return uno;
      porVer.push(dentroDe(uno), hermanos);
    }
    return null;
  }

  /** Se usa `sitio` y puede que `vacio`, que es él, lo que lo contiene o algo de dentro, no tenga nada. */
  private falta(paso: number, vacio: string, sitio: Sitio): void {
    const { movimientos, mudado } = this.quienLoMovio(paso, vacio);
    const linea = this.cuerpo.pasos[paso]?.linea ?? 0;
    if (movimientos.length === 0) {
      const clave = `vacía ${sitio.local}`;
      if (this.avisados.has(clave)) return;
      this.avisados.add(clave);
      this.error('E0381', paso, sitio);
      return;
    }
    const clave = movimientos.join(' ');
    const ya = this.movidas.get(clave);
    if (ya !== undefined && abarca(sitio, ya.sitio)) return;
    const antes = [...new Set(movimientos.map((cual) => this.cuerpo.pasos[cual]?.linea ?? 0))];
    this.movidas.set(clave, {
      sitio,
      error: { codigo: 'E0382', linea, paso, prestamo: null, antes, sitio, mudado },
    });
  }

  /**
   * Los pasos que pudieron sacar lo que falta, o algo que lo contiene, yendo hacia atrás por todos los caminos. Lo que
   * se sacó en la vuelta anterior de un bucle solo cuenta si no hay nada antes y si al bucle se llegó con todo lleno.
   */
  private quienLoMovio(
    desde: number,
    vacio: string,
  ): { readonly movimientos: readonly number[]; readonly mudado: Mudado } {
    const culpables = new Set<number>();
    const vistos = new Set<number>();
    const vueltas: number[] = [];
    const loAbarca = (sitio: Sitio): boolean => !detrasDeReferencia(sitio) && contiene(propio(sitio), vacio);
    const recorrer = (pendientes: number[], porLaVuelta: boolean): void => {
      for (let paso = pendientes.pop(); paso !== undefined; paso = pendientes.pop()) {
        if (vistos.has(paso)) continue;
        vistos.add(paso);
        if (this.salenEn(paso).some(loAbarca)) {
          culpables.add(paso);
          continue;
        }
        const destino = escribeEn(this.cuerpo, paso);
        if (destino !== null && loAbarca(destino)) continue;
        for (const anterior of this.deDonde(paso))
          (anterior < paso || porLaVuelta ? pendientes : vueltas).push(anterior);
      }
    };
    recorrer([...this.deDonde(desde)], false);
    const entraLlena = this.cuerpo.locales[Number(vacio.split('.')[0])]?.parametro === true || !vistos.has(0);
    const enOtraVuelta = culpables.size === 0 && entraLlena;
    if (enOtraVuelta) recorrer(vueltas, true);
    const movimientos = [...culpables].toSorted((uno, otro) => uno - otro);
    const lineaDe = (paso: number): number => this.cuerpo.pasos[paso]?.linea ?? 0;
    const mudado = enOtraVuelta
      ? 'en-otra-vuelta'
      : movimientos.every((paso) => lineaDe(paso) === lineaDe(desde))
        ? 'en-la-misma-linea'
        : this.puedeLlegarLleno(desde, loAbarca)
          ? 'quiza'
          : 'antes';
    return { movimientos, mudado };
  }
  /** ¿Hay algún camino hasta aquí por el que nadie lo haya sacado, o por el que se haya vuelto a llenar? */
  private puedeLlegarLleno(desde: number, loAbarca: (sitio: Sitio) => boolean): boolean {
    const vistos = new Set(this.deDonde(desde));
    for (const paso of vistos) {
      if (this.salenEn(paso).some(loAbarca)) continue;
      const destino = escribeEn(this.cuerpo, paso);
      if (paso === 0 || (destino !== null && loAbarca(destino))) return true;
      for (const anterior of this.deDonde(paso)) vistos.add(anterior);
    }
    return false;
  }
  private deDonde(paso: number): readonly number[] {
    return (this.anteriores[paso] ?? []).filter((anterior) => this.llega.has(anterior));
  }

  /**
   * Una llamada, una suma o un destructor pueden parar el programa a medias, y entonces mueren todas las variables. Lo
   * que la firma obliga a que dure más que la función no puede estar señalando a ninguna.
   */
  private siSePara(paso: number): void {
    const este = this.cuerpo.pasos[paso];
    const para =
      este?.clase === 'llamar' ||
      este?.clase === 'destruir' ||
      (este?.clase === 'asignar' && este.valor.clase === 'juntar' && este.valor.desborda);
    if (!para) return;
    for (const [cual, prestamo] of this.prestamos.entries())
      if (
        this.seEscapa(cual, paso, prestamo) &&
        chocan(prestamo.sitio, entero(prestamo.sitio.local), 'somera')
      )
        this.noViveBastante(paso, cual, prestamo);
  }

  /** Lo que la función promete en su firma: una región no puede tener que durar más que otra si no se ha dicho. */
  private firmas(): void {
    const { universales, recibidas } = this.cuerpo;
    for (const una of universales) {
      // De cada región se cuenta solo lo primero que falla.
      const otra = this.deLaFirma(una.region).find((region) => !this.seSabe(una.region, region));
      if (otra === undefined) continue;
      const porque = this.porQueDura(una.region, otra);
      const conNombre = universales.find(({ region }) => region === otra)?.nombre !== null;
      // `rustc` dice que se escapa el primer parámetro que lleva esa región. Si no se usa nunca, lo cuenta sin código.
      const primero = recibidas.find(({ firma }) => firma === una.region)?.local ?? null;
      const seEscapa = porque?.motivo === 'argumento' && primero !== null && this.seUsa(primero);
      const codigo =
        otra === ESTATICA
          ? seEscapa
            ? 'E0521'
            : null
          : (una.nombre !== null) !== conNombre
            ? 'E0621'
            : null;
      this.anotar({ codigo, linea: porque?.linea ?? 0, paso: 0, prestamo: null, antes: [], sitio: null });
    }
  }

  /**
   * Quién obliga a `mayor` a durar lo que `menor`. Se busca la cadena más corta de exigencias que lleva de una a otra, y
   * de ella se señala lo que más le dice a quien lee. Entre dos iguales, lo que queda más cerca del final.
   */
  private porQueDura(mayor: Region, menor: Region): Culpable | null {
    const vistas = new Map<Region, Culpable | null>([[mayor, null]]);
    for (const [aqui, porque] of vistas) {
      if (aqui === menor) return porque;
      for (const una of this.exigen.get(aqui) ?? [])
        if (!vistas.has(una.menor))
          vistas.set(una.menor, porque !== null && DICE[porque.motivo] > DICE[una.motivo] ? porque : una);
    }
    return null;
  }
}

export const comprobarCuerpo = (cuerpo: Cuerpo, cuenta: Cuenta = 'usos'): Comprobacion =>
  new Comprobador(cuerpo, cuenta).comprobar();
