/**
 * La forma SSA: cada registro recibe su valor en un solo sitio.
 *
 * Una variable que cambia se parte en versiones. Donde se juntan dos caminos que traen versiones distintas hace
 * falta una `phi`, que da una nueva. Hay dos maneras de llegar a ella. La de Cytron y otros, que es esta, decide
 * primero dónde van las `phi` y después reparte las versiones. La de Braun y otros las busca sobre la marcha.
 */
import { buscar, en } from '../tablas.ts';
import { mismoValor } from '../valores.ts';
import { loQueViene, vivas } from './analisis-de-flujo.ts';
import { mismosElementos } from './conjuntos.ts';
import { calcularDominancia, domina, type Dominancia, type SucesoDeDominancia } from './dominancia.ts';
import { resolverFlujo } from './flujo.ts';
import {
  INDEFINIDO,
  enRegistro,
  operandosDeFinal,
  registrosDe,
  sucesoresDe,
  type Bloque,
  type Final,
  type FuncionIr,
  type Instruccion,
  type Operando,
  type RegistroVirtual,
} from './ir.ts';

/** `minima` pone las `phi` que piden los caminos; `podada`, solo las que alguien va a leer. */
export const FORMAS_DE_SSA = ['minima', 'podada'] as const;
export type FormaDeSsa = (typeof FORMAS_DE_SSA)[number];

/** Una variable pasa a tener una versión nueva. */
export interface VersionNueva {
  readonly tipo: 'version';
  readonly registro: number;
  readonly nuevo: number;
  readonly bloque: number;
  /** Quién le da valor: un parámetro, por su lugar, o una `phi` u otra instrucción, por su `id`. */
  readonly por: 'parametro' | 'phi' | 'instruccion';
  readonly cual: number;
}
/** Una lectura de una variable pasa a serlo de una versión. */
export interface LecturaResuelta {
  readonly tipo: 'lectura';
  readonly registro: number;
  readonly valor: Operando;
  readonly bloque: number;
  /** El `id` de la que lee, o `null` si es la última línea del bloque. */
  readonly instruccion: number | null;
  /** Cuál de sus operandos es. En una `phi`, el del bloque del que se viene. */
  readonly lugar: number;
}

export type SucesoDeSsa =
  | SucesoDeDominancia
  /** Empieza con una variable: los bloques que le dan valor. */
  | { readonly tipo: 'variable'; readonly registro: number; readonly bloques: readonly number[] }
  /** Hace falta una `phi`. `porque` es el bloque que tiene a este en su frontera. */
  | {
      readonly tipo: 'phi';
      readonly registro: number;
      readonly bloque: number;
      readonly porque: number;
      /** `null` si la forma podada no la pone, porque nadie va a leerla. */
      readonly id: number | null;
    }
  | { readonly tipo: 'entra'; readonly bloque: number }
  | VersionNueva
  | LecturaResuelta
  | { readonly tipo: 'sale'; readonly bloque: number };

type Avisar = (suceso: SucesoDeSsa) => void;

/** Una phi nueva. Su sitio no importa, porque nunca falla: es el de la primera instrucción de la función. */
export const phiNueva = (
  id: number,
  destino: number,
  operandos: readonly Operando[],
  vienen: readonly number[],
  nodo: number,
): Instruccion => ({
  id,
  operacion: 'phi',
  destino,
  operandos,
  datos: [],
  vienen,
  nodo,
  sitio: { linea: 1, columna: 1 },
  segura: true,
});

export const siguienteId = ({ bloques }: FuncionIr): number =>
  1 + Math.max(-1, ...bloques.flatMap(({ instrucciones }) => instrucciones.map(({ id }) => id)));

/** Los operandos de la última línea de un bloque, cambiados uno a uno. */
export function cambiarFinal(final: Final, cambiar: (operando: Operando) => Operando): Final {
  if (final.clase === 'si') return { ...final, condicion: cambiar(final.condicion) };
  if (final.clase === 'devuelve' && final.valor !== null) return { ...final, valor: cambiar(final.valor) };
  return final;
}

/** En qué bloques recibe valor cada registro, sin repetir. Los parámetros lo reciben en la entrada. */
function dondeSeDefinen({ bloques, parametros }: FuncionIr): ReadonlyMap<number, readonly number[]> {
  const donde = new Map<number, number[]>();
  const apuntar = (registro: number, bloque: number): void => {
    const suyos = donde.get(registro) ?? [];
    if (suyos.at(-1) !== bloque) suyos.push(bloque);
    donde.set(registro, suyos);
  };
  for (const parametro of parametros) apuntar(parametro, en(bloques, 0).id);
  for (const { id, instrucciones } of bloques) {
    for (const { destino } of instrucciones) if (destino !== null) apuntar(destino, id);
  }
  return donde;
}

/** Los registros que hay que partir en versiones: los de una variable y los que reciben valor en varios sitios. */
export function sonVariables(funcion: FuncionIr): ReadonlySet<number> {
  const veces = new Map<number, number>(funcion.parametros.map((registro) => [registro, 1]));
  for (const { instrucciones } of funcion.bloques) {
    for (const { destino } of instrucciones)
      if (destino !== null) veces.set(destino, (veces.get(destino) ?? 0) + 1);
  }
  return new Set(
    Array.from(veces)
      .filter(([registro, cuantas]) => cuantas > 1 || funcion.registros[registro]?.nombre !== '')
      .map(([registro]) => registro),
  );
}

/** Los registros nuevos, uno por versión. */
export class Versiones {
  readonly registros: RegistroVirtual[];
  private readonly cuantas = new Map<number, number>();

  constructor({ registros }: FuncionIr) {
    this.registros = [...registros];
  }

  nueva(registro: number): number {
    const version = (this.cuantas.get(registro) ?? 0) + 1;
    this.cuantas.set(registro, version);
    return this.registros.push({ ...en(this.registros, registro), version }) - 1;
  }
}

interface PhiPuesta {
  readonly id: number;
  readonly registro: number;
}

/** Dónde pone cada `phi` el método de Cytron: en la frontera de los bloques que definen, y en la de esas `phi`. */
function colocarPhis(
  funcion: FuncionIr,
  { frontera }: Dominancia,
  forma: FormaDeSsa,
  avisar: Avisar,
): ReadonlyMap<number, readonly PhiPuesta[]> {
  let siguiente = siguienteId(funcion);
  const { antes } = resolverFlujo(funcion, vivas(funcion));
  const variables = sonVariables(funcion);
  const phis = new Map(funcion.bloques.map(({ id }): [number, PhiPuesta[]] => [id, []]));
  for (const [registro, definen] of dondeSeDefinen(funcion)) {
    if (!variables.has(registro)) continue;
    avisar({ tipo: 'variable', registro, bloques: definen });
    const puestas = new Set<number>();
    const pendientes = definen.filter((bloque) => frontera.has(bloque));
    for (let porque = pendientes.shift(); porque !== undefined; porque = pendientes.shift()) {
      for (const bloque of buscar(frontera, porque)) {
        if (puestas.has(bloque)) continue;
        puestas.add(bloque);
        const sobra = forma === 'podada' && antes.get(bloque)?.has(registro) !== true;
        avisar({ tipo: 'phi', registro, bloque, porque, id: sobra ? null : siguiente });
        if (sobra) continue;
        buscar(phis, bloque).push({ id: siguiente, registro });
        siguiente += 1;
        // La `phi` también da valor a la variable, así que cuenta como una definición más.
        if (!definen.includes(bloque)) pendientes.push(bloque);
      }
    }
  }
  return phis;
}

/** El método de Cytron, Ferrante, Rosen, Wegman y Zadeck. */
export function construirSsa(
  funcion: FuncionIr,
  forma: FormaDeSsa = 'podada',
  avisar: Avisar = () => undefined,
): FuncionIr {
  const dominancia = calcularDominancia(funcion.bloques, avisar);
  const phis = colocarPhis(funcion, dominancia, forma, avisar);
  const variables = sonVariables(funcion);
  const versiones = new Versiones(funcion);
  const porId = new Map(funcion.bloques.map((bloque) => [bloque.id, bloque]));

  /** La versión que vale ahora de cada variable, con las de fuera debajo. */
  const pilas = new Map(Array.from(variables, (registro): [number, number[]] => [registro, []]));
  const estrenar = (registro: number, bloque: number, por: VersionNueva['por'], cual: number): number => {
    const nuevo = versiones.nueva(registro);
    buscar(pilas, registro).push(nuevo);
    avisar({ tipo: 'version', registro, nuevo, bloque, por, cual });
    return nuevo;
  };
  const leer =
    (bloque: number, instruccion: number | null) =>
    (operando: Operando, lugar: number): Operando => {
      if (operando.clase !== 'registro' || !variables.has(operando.registro)) return operando;
      const { registro } = operando;
      const nuevo = buscar(pilas, registro).at(-1);
      const valor = nuevo === undefined ? INDEFINIDO : enRegistro(nuevo);
      avisar({ tipo: 'lectura', registro, valor, bloque, instruccion, lugar });
      return valor;
    };

  // Lo que se va rellenando de cada `phi`, y los bloques ya renombrados.
  const abiertas = new Map(
    Array.from(phis, ([bloque, suyas]) => [
      bloque,
      suyas.map(({ id, registro }) => ({
        id,
        registro,
        destino: registro,
        operandos: new Array<Operando>(),
      })),
    ]),
  );
  const hechos = new Map<number, Pick<Bloque, 'instrucciones' | 'final'>>();
  const entrada = en(dominancia.orden, 0);
  const parametros = funcion.parametros.map((registro, lugar) =>
    variables.has(registro) ? estrenar(registro, entrada, 'parametro', lugar) : registro,
  );

  /** Renombra un bloque y devuelve las variables que han cambiado de versión en él. */
  const renombrar = (id: number): readonly number[] => {
    const { instrucciones, final } = buscar(porId, id);
    avisar({ tipo: 'entra', bloque: id });
    const puestas: number[] = [];
    for (const phi of buscar(abiertas, id)) {
      phi.destino = estrenar(phi.registro, id, 'phi', phi.id);
      puestas.push(phi.registro);
    }
    const nuevas = instrucciones.map((instruccion) => {
      const operandos = instruccion.operandos.map(leer(id, instruccion.id));
      const { destino } = instruccion;
      if (destino === null || !variables.has(destino)) return { ...instruccion, operandos };
      puestas.push(destino);
      return { ...instruccion, operandos, destino: estrenar(destino, id, 'instruccion', instruccion.id) };
    });
    const leerAlFinal = leer(id, null);
    hechos.set(id, {
      instrucciones: nuevas,
      final: cambiarFinal(final, (operando) => leerAlFinal(operando, 0)),
    });
    for (const otro of sucesoresDe(final)) {
      const lugar = buscar(dominancia.llegan, otro).indexOf(id);
      for (const phi of buscar(abiertas, otro))
        phi.operandos[lugar] = leer(otro, phi.id)(enRegistro(phi.registro), lugar);
    }
    return puestas;
  };
  // Baja por el árbol de dominadores. Al salir de un bloque, sus versiones dejan de valer.
  const pendientes: (
    { readonly entra: number } | { readonly sale: number; readonly puestas: readonly number[] }
  )[] = [{ entra: entrada }];
  for (let toca = pendientes.pop(); toca !== undefined; toca = pendientes.pop()) {
    if ('entra' in toca) {
      pendientes.push({ sale: toca.entra, puestas: renombrar(toca.entra) });
      const hijos = buscar(dominancia.hijos, toca.entra).map((entra) => ({ entra }));
      pendientes.push(...hijos.reverse());
    } else {
      for (const registro of toca.puestas) buscar(pilas, registro).pop();
      avisar({ tipo: 'sale', bloque: toca.sale });
    }
  }

  const bloques = funcion.bloques.flatMap((bloque): readonly Bloque[] => {
    const hecho = hechos.get(bloque.id);
    if (hecho === undefined) return [];
    const vienen = buscar(dominancia.llegan, bloque.id);
    const suyas = buscar(abiertas, bloque.id).map(({ id, destino, operandos }) =>
      phiNueva(id, destino, operandos, vienen, bloque.final.nodo),
    );
    return [{ ...bloque, instrucciones: [...suyas, ...hecho.instrucciones], final: hecho.final }];
  });
  return { ...funcion, parametros, registros: versiones.registros, bloques };
}

export const mismoOperando = (uno: Operando, otro: Operando): boolean => {
  if (uno.clase === 'registro') return otro.clase === 'registro' && uno.registro === otro.registro;
  if (uno.clase === 'constante') return otro.clase === 'constante' && mismoValor(uno.valor, otro.valor);
  return otro.clase === 'indefinido';
};

/** Lo que incumple un programa que dice estar en forma SSA. Vacío si está bien. */
export function defectosDeSsa(funcion: FuncionIr): readonly string[] {
  const { bloques, parametros } = funcion;
  const dominancia = calcularDominancia(bloques);
  const defectos: string[] = [];
  const donde = new Map(parametros.map((registro) => [registro, { bloque: en(bloques, 0).id, lugar: -1 }]));
  for (const { id: bloque, instrucciones } of bloques) {
    for (const [lugar, { destino, operacion }] of instrucciones.entries()) {
      if (destino === null) continue;
      if (donde.has(destino)) defectos.push(`el registro ${destino} recibe valor dos veces`);
      donde.set(destino, { bloque, lugar: operacion === 'phi' ? -1 : lugar });
    }
  }
  const mirar = (registro: number, bloque: number, lugar: number): void => {
    const suyo = donde.get(registro);
    const antes =
      suyo !== undefined &&
      (suyo.bloque === bloque ? suyo.lugar < lugar : domina(dominancia, suyo.bloque, bloque));
    if (!antes)
      defectos.push(`el registro ${registro} se lee en el bloque ${bloque} sin haber recibido valor`);
  };
  for (const { id, instrucciones, final } of bloques) {
    for (const [lugar, instruccion] of instrucciones.entries()) {
      if (instruccion.operacion !== 'phi') {
        for (const registro of registrosDe(instruccion.operandos)) mirar(registro, id, lugar);
        continue;
      }
      const vienen = new Set(instruccion.vienen);
      if (!mismosElementos(vienen, new Set(buscar(dominancia.llegan, id))))
        defectos.push(`la phi ${instruccion.id} no tiene un operando por cada bloque anterior`);
      for (const desde of vienen) {
        for (const registro of registrosDe(loQueViene(instruccion, desde))) mirar(registro, desde, Infinity);
      }
    }
    for (const operando of registrosDe(operandosDeFinal(final))) mirar(operando, id, Infinity);
  }
  return defectos;
}
