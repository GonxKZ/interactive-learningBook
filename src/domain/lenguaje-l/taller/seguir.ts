/**
 * Sigue de cerca una llamada del anfitrión: apunta cuánto ha valido cada trozo del programa y por dónde se ha
 * pasado. Es más lento que ejecutar, así que se usa con una sola partícula, la que el lector ha elegido.
 */
import { implementacionDe } from '../a-pasos.ts';
import type { ProgramaComprobado } from '../analisis.ts';
import {
  CONDICIONES,
  moverParticulas,
  type Condiciones,
  type Particula,
  type PasoDeParticulas,
  type ProgramaCargado,
  type Resultado,
} from '../anfitrion.ts';
import { indexarArbol, type LugarEnElArbol } from '../arbol.ts';
import type { Nodo } from '../ast.ts';
import { nucleoDeInterprete, type EstadoDeInterprete } from '../interprete-a-pasos.ts';
import { buscar } from '../tablas.ts';
import type { Valor } from '../valores.ts';

/** Lo que ha valido un trozo la última vez que se ha pasado por él. */
export interface ValorVisto {
  readonly valor: Valor;
  readonly veces: number;
}
export interface Seguimiento {
  /**
   * Por nodo. Los de una expresión son su valor; los de un `sea`, una asignación o un `devuelve`, lo que se
   * guarda o se devuelve.
   */
  readonly valores: ReadonlyMap<number, ValorVisto>;
  /** Los nodos por los que se ha pasado, aunque no tengan valor. */
  readonly pasados: ReadonlySet<number>;
}

const esLogica = (nodo: Nodo): boolean =>
  nodo.clase === 'binaria' && (nodo.operador === 'y' || nodo.operador === 'o');

class Observador {
  readonly valores = new Map<number, ValorVisto>();
  readonly pasados = new Set<number>();
  private readonly arbol: ReadonlyMap<number, LugarEnElArbol>;
  /** Las llamadas a funciones del programa que siguen abiertas. Su valor se sabe al volver. */
  private abiertas: number[] = [];

  constructor({ programa }: ProgramaComprobado) {
    this.arbol = indexarArbol(programa);
  }

  empezar(): void {
    this.abiertas = [];
  }
  olvidar(): void {
    this.valores.clear();
    this.pasados.clear();
    this.abiertas = [];
  }

  private apuntar(nodo: number, valor: Valor): void {
    this.valores.set(nodo, { valor, veces: (this.valores.get(nodo)?.veces ?? 0) + 1 });
    // Lo que vale la derecha de un `y` o de un `o`, si se calcula, es lo que vale el `y` o el `o`.
    const { padre, papel } = buscar(this.arbol, nodo);
    if (padre === null || papel !== 'derecho') return;
    if (esLogica(buscar(this.arbol, padre).nodo)) this.apuntar(padre, valor);
  }

  /** Mira el estado antes de un paso y devuelve lo que hay que mirar después. */
  mirar(estado: EstadoDeInterprete): () => void {
    const tarea = estado.tareas.at(-1);
    if (tarea === undefined) return () => undefined;
    const { hacer, nodo: id } = tarea;
    if (hacer === 'entrar') this.pasados.add(id);
    const { nodo } = buscar(this.arbol, id);
    const [marcos, valores] = [estado.marcos.length, estado.valores.length];
    const encima = estado.valores.at(-1);
    return () => {
      if (estado.fallo !== null) return;
      if (hacer === 'acabar' && encima !== undefined && SE_LLEVAN_UN_VALOR.has(nodo.clase))
        this.apuntar(id, encima);
      if (estado.marcos.length > marcos) {
        this.abiertas.push(id);
        return;
      }
      const ultimo = estado.valores.at(-1);
      if (estado.marcos.length < marcos) {
        const llamada = this.abiertas.pop();
        if (llamada !== undefined && ultimo !== undefined) this.apuntar(llamada, ultimo);
        return;
      }
      if (!DAN_UN_VALOR.has(nodo.clase) || ultimo === undefined) return;
      const quedan = estado.valores.length - valores;
      if (hacer === 'entrar') {
        if (quedan > 0) this.apuntar(id, ultimo);
        return;
      }
      // Un `y` o un `o` que tiene que mirar la derecha todavía no vale nada: solo ha gastado la izquierda.
      if (!esLogica(nodo) || quedan === 0) this.apuntar(id, ultimo);
    };
  }
}

const SE_LLEVAN_UN_VALOR: ReadonlySet<string> = new Set(['ligadura', 'asignacion', 'devuelve']);
const DAN_UN_VALOR: ReadonlySet<string> = new Set([
  'entero',
  'real',
  'texto',
  'bool',
  'identificador',
  'unaria',
  'binaria',
  'llamada',
  'campo',
  'literal-estructura',
  'con',
  'funcion-anonima',
]);

/** Un programa cargado que apunta en `observador` lo que pasa en cada llamada. */
function cargarObservando(
  comprobado: ProgramaComprobado,
  condiciones: Condiciones,
  observador: Observador,
): ProgramaCargado {
  const { reponer, paso } = nucleoDeInterprete;
  return implementacionDe<EstadoDeInterprete>({
    ...nucleoDeInterprete,
    reponer: (alCargar) => {
      observador.empezar();
      return reponer(alCargar);
    },
    paso: (estado, contexto) => {
      const despues = observador.mirar(estado);
      paso(estado, contexto);
      despues();
    },
  })(comprobado, condiciones);
}

const loVisto = ({ valores, pasados }: Observador): Seguimiento => ({
  valores: new Map(valores),
  pasados: new Set(pasados),
});

/** Aplica las reglas a una partícula y cuenta por dónde ha pasado y cuánto ha valido cada cosa. */
export function seguirParticula(
  comprobado: ProgramaComprobado,
  condiciones: Condiciones = CONDICIONES,
): (particula: Particula, dt: number) => PasoDeParticulas & Seguimiento {
  const observador = new Observador(comprobado);
  const cargado = cargarObservando(comprobado, condiciones, observador);
  // Lo que valen los `sea` del nivel superior se calcula una vez y vale para todos los pasos.
  const alCargar = loVisto(observador);
  return (particula, dt) => {
    observador.olvidar();
    const paso = moverParticulas(cargado, [particula], dt);
    const { valores, pasados } = observador;
    return {
      ...paso,
      valores: new Map([...alCargar.valores, ...valores]),
      pasados: new Set([...alCargar.pasados, ...pasados]),
    };
  };
}

/** Ejecuta `principal` y cuenta lo mismo. */
export function seguirPrincipal(
  comprobado: ProgramaComprobado,
  condiciones: Condiciones = CONDICIONES,
): Resultado & Seguimiento {
  const observador = new Observador(comprobado);
  const { inicio, principal } = cargarObservando(comprobado, condiciones, observador);
  if (principal === null) return { ...inicio, ...loVisto(observador) };
  const { salida, fallo, gastado } = principal();
  return { salida: [...inicio.salida, ...salida], fallo, gastado, ...loVisto(observador) };
}
