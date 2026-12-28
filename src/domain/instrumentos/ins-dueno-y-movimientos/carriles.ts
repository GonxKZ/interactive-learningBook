/**
 * Lo que se dibuja al lado del programa. Cada variable tiene un carril, y en cada línea se ve cómo la ha dejado la última
 * vez que se ha pasado por ella: con un valor, vacía o destruida.
 */
import type { Funcion } from '#dominio/laboratorios/lab07/prestamos/lenguaje.ts';
import type { Ejecucion, Hecho, Llamada, Paso, Variable, Visto } from './ejecutar.ts';

/** Cómo sigue el carril hacia abajo. `copia` es un valor que no hay que destruir. */
export type Trazo = 'suya' | 'copia' | 'vacia' | 'sin-estrenar' | 'nada';
export interface Celda {
  readonly variable: Variable;
  /** El carril, contando desde 0. */
  readonly via: number;
  readonly viene: Trazo;
  readonly sigue: Trazo;
  readonly nace: boolean;
  /** Lo que acaba de llegarle en esta línea. */
  readonly llega: Visto | null;
  /** Lo que se ha llevado una llamada o un `return`. */
  readonly sale: boolean;
  /** Lo que se destruye aquí, con su turno. */
  readonly destruye: readonly { readonly orden: number; readonly valor: Visto }[];
}
export interface Renglon {
  readonly linea: number;
  readonly celdas: readonly Celda[];
  /** De un carril a otro, cuando el valor pasa de una variable a otra en la misma función. */
  readonly pasa: readonly { readonly de: number; readonly a: number; readonly copia: boolean }[];
  /** Lo que se destruye sin haber sido de nadie. */
  readonly deNadie: readonly { readonly orden: number; readonly valor: Visto }[];
  /** Es de la vuelta anterior de un bucle: en esta todavía no se ha llegado. */
  readonly deAntes: boolean;
}

const trazoDe = ({ tiene, estrenada }: Variable): Trazo =>
  tiene === null ? (estrenada ? 'vacia' : 'sin-estrenar') : tiene.id === null ? 'copia' : 'suya';

/** `p.nombre`, `v[2]` y `*caja` cuelgan de su variable. */
export const raizDe = (nombre: string): string => /[a-z_]\w*/iu.exec(nombre)?.[0] ?? '';
const laDe = (variables: readonly Variable[], nombre: string | null): Variable | undefined =>
  nombre === null ? undefined : variables.findLast((una) => una.nombre === raizDe(nombre));

/** Lo que se va dibujando de una función en marcha. */
interface Marcha {
  linea: number;
  variables: readonly Variable[];
}

/** ¿Cuántos carriles hacen falta? Los mismos en todos los pasos. */
export const cuantosCarriles = ({ pasos }: Ejecucion): number =>
  Math.max(
    1,
    ...pasos.flatMap(({ llamadas }) =>
      llamadas.flatMap(({ variables }) => variables.map(({ puesto }) => puesto + 1)),
    ),
  );

class Dibujante {
  private readonly renglones = new Map<number, Renglon>();
  private readonly marchas = new Map<number, Marcha>();
  private readonly funciones: readonly Funcion[];
  constructor(funciones: readonly Funcion[]) {
    this.funciones = funciones;
  }

  dibujar(pasos: readonly Paso[]): readonly Renglon[] {
    for (const paso of pasos) this.dar(paso);
    return [...this.renglones.values()].toSorted((uno, otro) => uno.linea - otro.linea);
  }

  private dar({ linea, hechos, llamadas }: Paso): void {
    const aqui = llamadas.at(-1);
    if (aqui === undefined) return;
    const entra = hechos.find((hecho) => hecho.que === 'entra');
    const llama = llamadas.at(-2);
    if (entra !== undefined && llama !== undefined) {
      // La línea que llama se queda sin lo que entrega.
      const entregadas = entra.lleva.flatMap(({ valor, de }) =>
        valor.id === null || de === null ? [] : [de],
      );
      this.apuntar(llama, llama.linea, [], entregadas);
    }
    if (!this.marchas.has(aqui.cual)) this.estrenar(aqui.funcion);
    const devuelto = hechos.find((hecho) => hecho.que === 'devuelve');
    this.apuntar(aqui, linea, hechos, devuelto?.de === null || devuelto === undefined ? [] : [devuelto.de]);
  }

  /** Al entrar otra vez en una función, lo que se dibujó de la vez anterior se borra. */
  private estrenar(nombre: string): void {
    const suya = this.funciones.find((una) => una.nombre === nombre);
    if (suya === undefined) return;
    for (const linea of this.renglones.keys())
      if (linea >= suya.linea && linea <= suya.cuerpo.cierra) this.renglones.delete(linea);
  }

  private apuntar(
    { cual, funcion, variables }: Llamada,
    linea: number,
    hechos: readonly Hecho[],
    salen: readonly string[],
  ): void {
    const marcha = this.marchas.get(cual);
    const antes = marcha?.variables ?? [];
    if (marcha !== undefined && linea > marcha.linea) this.pasarDeLargo(marcha.linea + 1, linea, antes);
    if (marcha !== undefined && linea < marcha.linea) this.volverAtras(funcion, linea);
    const seguido = marcha?.linea === linea ? this.renglones.get(linea) : undefined;
    this.renglones.set(linea, this.renglon(linea, antes, variables, hechos, salen, seguido));
    this.marchas.set(cual, { linea, variables });
  }

  private renglon(
    linea: number,
    antes: readonly Variable[],
    ahora: readonly Variable[],
    hechos: readonly Hecho[],
    salen: readonly string[],
    seguido: Renglon | undefined,
  ): Renglon {
    const destruidos = hechos.flatMap((hecho) => (hecho.que === 'destruye' ? [hecho] : []));
    const todas = [...antes, ...ahora];
    const cuales = new Map(todas.map((una) => [una.id, una]));
    for (const { variable } of seguido?.celdas ?? [])
      if (!cuales.has(variable.id)) cuales.set(variable.id, variable);
    const salidas = new Set(salen.map((nombre) => laDe(todas, nombre)?.id));
    const celdas = [...cuales.values()].map((variable): Celda => {
      const vieja = seguido?.celdas.find((una) => una.variable.id === variable.id);
      const previa = antes.find(({ id }) => id === variable.id);
      const actual = ahora.find(({ id }) => id === variable.id);
      const suyos = destruidos.filter(({ de }) => de !== null && laDe(todas, de)?.id === variable.id);
      const llega =
        actual !== undefined && hechos.some((hecho) => leLlega(hecho, actual, ahora)) ? actual.tiene : null;
      return {
        variable,
        via: variable.puesto,
        viene: vieja?.viene ?? (previa === undefined ? 'nada' : trazoDe(previa)),
        sigue: actual === undefined ? 'nada' : trazoDe(actual),
        nace: vieja?.nace ?? previa === undefined,
        llega: llega ?? vieja?.llega ?? null,
        sale: vieja?.sale === true || salidas.has(variable.id),
        destruye: [...(vieja?.destruye ?? []), ...suyos],
      };
    });
    const pasa = hechos.flatMap((hecho): Renglon['pasa'] => {
      if (hecho.que !== 'mueve' && hecho.que !== 'copia') return [];
      const [de, a] = [laDe(todas, hecho.de), laDe(ahora, hecho.a)];
      return de === undefined || a === undefined || de.id === a.id
        ? []
        : [{ de: de.puesto, a: a.puesto, copia: hecho.que === 'copia' }];
    });
    const deNadie = destruidos.filter(({ de }) => de === null);
    return {
      linea,
      celdas: celdas.toSorted((una, otra) => una.via - otra.via),
      pasa: [...(seguido?.pasa ?? []), ...pasa],
      deNadie: [...(seguido?.deNadie ?? []), ...deNadie],
      deAntes: false,
    };
  }

  /** Las líneas por las que no se ha pasado, porque eran de otra rama o no hacen nada, dejan todo como estaba. */
  private pasarDeLargo(desde: number, hasta: number, variables: readonly Variable[]): void {
    for (let linea = desde; linea < hasta; linea++)
      this.renglones.set(linea, this.renglon(linea, variables, variables, [], [], undefined));
  }
  /** En un bucle se vuelve arriba. Lo que hay más abajo es de la vuelta anterior. */
  private volverAtras(nombre: string, linea: number): void {
    const suya = this.funciones.find((una) => una.nombre === nombre);
    for (const [cual, renglon] of this.renglones)
      if (cual > linea && suya !== undefined && cual <= suya.cuerpo.cierra)
        this.renglones.set(cual, { ...renglon, deAntes: true });
  }
}

/** ¿Le ha llegado algo nuevo a la propia variable, y no a algo que tiene dentro? */
function leLlega(hecho: Hecho, { id, nombre }: Variable, ahora: readonly Variable[]): boolean {
  switch (hecho.que) {
    case 'tiene':
      return hecho.variable === nombre && laDe(ahora, nombre)?.id === id;
    case 'mueve':
    case 'copia':
    case 'clona':
      return hecho.a === nombre && laDe(ahora, nombre)?.id === id;
    case 'entra':
      return hecho.lleva.some(({ a }) => a === nombre);
    default:
      return false;
  }
}

/** Lo que hay que dibujar en cada línea después de los primeros `dados` pasos. */
export const carrilesDe = (
  { pasos }: Ejecucion,
  dados: number,
  funciones: readonly Funcion[],
): readonly Renglon[] => new Dibujante(funciones).dibujar(pasos.slice(0, dados));
