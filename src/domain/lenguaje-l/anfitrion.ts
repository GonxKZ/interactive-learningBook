/**
 * El anfitrión: quien carga un programa de L, le pone límites, llama a `principal` o a las reglas y se queda
 * con lo que devuelven. Es el mismo para todas las maneras de ejecutar L.
 */
import type { ProgramaComprobado } from './analisis.ts';
import type { DeclaracionFuncion, DeclaracionRegla, SentenciaLigadura } from './ast.ts';
import { Fallo, sitioDe, type FalloSituado } from './fallos.ts';
import { comoEnt, comoEstructura, comoNum } from './operaciones.ts';
import { PARTICULA } from './tipos.ts';
import type { Valor } from './valores.ts';

/** Unidades que puede gastar cada llamada del anfitrión. */
export const PRESUPUESTO = 1_000_000;
/**
 * Niveles que puede haber abiertos a la vez. Una llamada abre los del árbol de su función, igual que en una
 * máquina ocupa los bytes de su marco.
 */
export const NIVELES_ABIERTOS = 2000;

export interface Limites {
  readonly presupuesto: number;
  readonly niveles: number;
}

/** Las constantes que el programa ve como `RADIO` y `LADO`. */
export interface Caja {
  readonly radio: number;
  readonly lado: number;
}

export interface Condiciones {
  readonly caja: Caja;
  readonly limites: Limites;
}

export const CONDICIONES: Condiciones = {
  caja: { radio: 1, lado: 100 },
  limites: { presupuesto: PRESUPUESTO, niveles: NIVELES_ABIERTOS },
};

/** Lo que deja una llamada del anfitrión, haya acabado bien o no. */
export interface Resultado {
  /** Las líneas que ha escrito, también si después ha fallado. */
  readonly salida: readonly string[];
  readonly fallo: FalloSituado | null;
  readonly gastado: number;
}

/** Una partícula de «P» con lo que una regla puede leer y cambiar. */
export interface Particula {
  readonly id: bigint;
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
  readonly edad: bigint;
}

/** Una regla lista para llamarla. */
export interface ReglaCargada {
  readonly nombre: string;
  /** Dónde está su nombre. */
  readonly sitio: FalloSituado['sitio'];
  /** Devuelve la partícula todavía en binary64, o `null` si la regla ha fallado. */
  readonly aplicar: (
    particula: Particula,
    dt: number,
  ) => Resultado & { readonly particula: Particula | null };
}

/** Un programa cuyas declaraciones ya tienen valor. */
export interface ProgramaCargado {
  /** Lo que ha pasado al calcularlas. */
  readonly inicio: Resultado;
  /** `null` si el programa no tiene `principal` o si el inicio ha fallado. */
  readonly principal: (() => Resultado) | null;
  /** En el orden en que están escritas. Ninguna, si el inicio ha fallado. */
  readonly reglas: readonly ReglaCargada[];
}

/** Una manera de ejecutar L. */
export type Implementacion = (comprobado: ProgramaComprobado, condiciones?: Condiciones) => ProgramaCargado;

// Lo que comparten

/** Lo que va dejando una llamada del anfitrión mientras se ejecuta. */
export interface Cuenta {
  readonly salida: string[];
  gastado: number;
  /** Los niveles de todas las llamadas que siguen abiertas. */
  niveles: number;
}

export const cuentaNueva = (): Cuenta => ({ salida: [], gastado: 0, niveles: 0 });

/** Si no queda bastante, se gasta lo que haya y el programa se detiene. */
export function gastar(cuenta: Cuenta, { presupuesto }: Limites, unidades: number): void {
  const quedan = presupuesto - cuenta.gastado;
  cuenta.gastado += Math.min(unidades, quedan);
  if (unidades > quedan) throw new Fallo('presupuesto-agotado');
}

/** Lo que cuesta empezar una llamada: una unidad de presupuesto y los niveles de su función. */
export function abrirLlamada(cuenta: Cuenta, limites: Limites, niveles: number): void {
  gastar(cuenta, limites, 1);
  if (cuenta.niveles + niveles > limites.niveles) throw new Fallo('pila-agotada');
  cuenta.niveles += niveles;
}

export type DeclaracionConValor = SentenciaLigadura | DeclaracionFuncion | DeclaracionRegla;
type Funcion = DeclaracionFuncion | DeclaracionRegla;

/** Lo que deja una llamada junto con lo que devuelve la función, que es `null` si ha fallado. */
export interface Devuelto extends Resultado {
  readonly valor: Valor;
}

/** Lo que cada manera de ejecutar L hace a su modo. Las dos cosas empiezan con el presupuesto entero. */
export interface Ejecutor {
  /** Calcula el valor de una declaración del nivel superior y lo guarda. */
  readonly declarar: (declaracion: DeclaracionConValor) => Resultado;
  /**
   * Llama a una función del nivel superior con las variables tal como quedaron al cargar el programa, así que
   * una llamada no nota lo que hicieron las anteriores.
   */
  readonly llamar: (funcion: Funcion, argumentos: readonly Valor[]) => Devuelto;
}

export const comoValor = ({ id, x, y, vx, vy, edad }: Particula): Valor => ({
  clase: 'estructura',
  numero: PARTICULA.numero,
  nombre: PARTICULA.nombre,
  campos: [id, x, y, vx, vy, edad],
});

export function enParticula(valor: Valor): Particula {
  const [id, x, y, vx, vy, edad] = comoEstructura(valor).campos;
  return {
    id: comoEnt(id),
    x: comoNum(x),
    y: comoNum(y),
    vx: comoNum(vx),
    vy: comoNum(vy),
    edad: comoEnt(edad),
  };
}

/** Da valor a todo lo que se declara en el programa y deja listas sus funciones para llamarlas. */
export function cargar(
  { programa: { declaraciones } }: ProgramaComprobado,
  { declarar, llamar }: Ejecutor,
): ProgramaCargado {
  const conValor = declaraciones.filter((declaracion) => declaracion.clase !== 'estructura');
  const salida: string[] = [];
  let gastado = 0;
  for (const declaracion of conValor) {
    const resultado = declarar(declaracion);
    for (const linea of resultado.salida) salida.push(linea);
    gastado += resultado.gastado;
    const { fallo } = resultado;
    if (fallo !== null) return { inicio: { salida, fallo, gastado }, principal: null, reglas: [] };
  }
  const principal = conValor.find(
    (declaracion) => declaracion.clase === 'funcion' && declaracion.nombre === 'principal',
  );
  return {
    inicio: { salida, fallo: null, gastado },
    principal: principal?.clase === 'funcion' ? () => llamar(principal, []) : null,
    reglas: conValor
      .filter((declaracion) => declaracion.clase === 'regla')
      .map((regla) => ({
        nombre: regla.nombre,
        sitio: sitioDe(regla.tramoNombre.inicio),
        aplicar: (particula, dt) => {
          const { valor, ...resultado } = llamar(regla, [comoValor(particula), dt]);
          return { ...resultado, particula: resultado.fallo === null ? enParticula(valor) : null };
        },
      })),
  };
}

// Lo que se hace con un programa cargado

/** Carga el programa y llama a `principal`, si la hay. Es lo que hace el botón de ejecutar. */
export function ejecutar(
  implementacion: Implementacion,
  comprobado: ProgramaComprobado,
  condiciones: Condiciones = CONDICIONES,
): Resultado {
  const { inicio, principal } = implementacion(comprobado, condiciones);
  if (principal === null) return inicio;
  const { salida, fallo, gastado } = principal();
  return { salida: [...inicio.salida, ...salida], fallo, gastado };
}

/** «P» guarda los números en binary32. Lo que no cabe pasa a infinito con su signo. */
export const redondear = ({ id, x, y, vx, vy, edad }: Particula): Particula => ({
  id,
  x: Math.fround(x),
  y: Math.fround(y),
  vx: Math.fround(vx),
  vy: Math.fround(vy),
  edad,
});

export interface ReglaFallida {
  readonly regla: string;
  /** El de la partícula que se ha quedado como estaba. */
  readonly id: bigint;
  readonly fallo: FalloSituado;
}

export interface PasoDeParticulas {
  readonly particulas: readonly Particula[];
  readonly salida: readonly string[];
  readonly fallos: readonly ReglaFallida[];
  readonly gastado: number;
}

/**
 * Aplica todas las reglas a cada partícula, en el orden en que están escritas. Si una falla, la partícula se
 * queda como estaba antes de esa regla y ya no se le aplican las demás.
 *
 * Un programa que ha fallado al cargarse no tiene reglas, así que las partículas no se mueven. Ese fallo no sale
 * entre los de aquí: está en `inicio`.
 */
export function moverParticulas(
  { reglas }: ProgramaCargado,
  particulas: readonly Particula[],
  dt: number,
): PasoDeParticulas {
  const salida: string[] = [];
  const fallos: ReglaFallida[] = [];
  let gastado = 0;
  const mover = (inicial: Particula): Particula => {
    let actual = redondear(inicial);
    for (const { nombre: regla, sitio, aplicar } of reglas) {
      const { particula, ...resultado } = aplicar(actual, dt);
      const { id } = actual;
      for (const linea of resultado.salida) salida.push(linea);
      gastado += resultado.gastado;
      if (resultado.fallo !== null) fallos.push({ regla, id, fallo: resultado.fallo });
      if (particula === null) return actual;
      if (particula.id !== id) {
        fallos.push({ regla, id, fallo: { clase: 'id-cambiado', sitio } });
        return actual;
      }
      actual = redondear(particula);
    }
    return actual;
  };
  return { particulas: particulas.map(mover), salida, fallos, gastado };
}
