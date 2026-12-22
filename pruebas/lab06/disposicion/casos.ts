/**
 * Jerarquías al azar, siempre las mismas para la misma semilla, con las que se comparan las reglas de
 * disposición del laboratorio 6 con los compiladores y con la JVM.
 *
 * Las usan `medir.ts`, que las compila y las ejecuta, y `disposicion.prueba.ts`, que en la CI vuelve a
 * generarlas y compara el modelo con lo que se midió.
 */
import type { Azar } from '#dominio/azar/azar.ts';
import { crearAzar, elegir, tirarEntero, tirarReal } from '#dominio/azar/azar.ts';
import type { Campo } from '#dominio/laboratorios/lab06/comun/c.ts';
import type { ClaseCpp } from '#dominio/laboratorios/lab06/comun/cpp.ts';
import type {
  ClaseJava,
  InterfazJava,
  MetodoJava,
  TipoJava,
} from '#dominio/laboratorios/lab06/comun/java.ts';
import type { TipoRust } from '#dominio/laboratorios/lab06/comun/rust.ts';

export const SEMILLA = 4427;

/** Un dado que recuerda por dónde va. Solo vive aquí: los motores guardan el azar en su estado. */
class Dado {
  #azar: Azar;

  constructor(semilla: number) {
    this.#azar = crearAzar(semilla);
  }

  entero(minimo: number, maximo: number): number {
    const { valor, azar } = tirarEntero(this.#azar, minimo, maximo);
    this.#azar = azar;
    return valor;
  }

  sale(probabilidad: number): boolean {
    const { valor, azar } = tirarReal(this.#azar);
    this.#azar = azar;
    return valor < probabilidad;
  }

  uno<T>(opciones: readonly [T, ...T[]]): T {
    const { valor, azar } = elegir(this.#azar, opciones);
    this.#azar = azar;
    return valor;
  }
}

function generar<T>(cuantos: number, semilla: number, uno: (dado: Dado, indice: number) => T): readonly T[] {
  const dado = new Dado(semilla);
  return Array.from({ length: cuantos }, (_, indice) => uno(dado, indice));
}

const ESCALARES_C = ['char', 'short', 'int', 'long', 'float', 'double', 'puntero'] as const;
const TIPOS_DE_JAVA = [
  'boolean',
  'byte',
  'char',
  'short',
  'int',
  'float',
  'long',
  'double',
  'referencia',
] as const;
const TIPOS_DE_RUST = ['u8', 'u16', 'u32', 'u64', 'i32', 'f32', 'f64'] as const;

function campos<Tipo extends string>(
  dado: Dado,
  tipos: readonly [Tipo, ...Tipo[]],
  minimo: number,
  maximo: number,
  prefijo: string,
): readonly Campo<Tipo>[] {
  return Array.from({ length: dado.entero(minimo, maximo) }, (_, posicion) => ({
    nombre: `${prefijo}${posicion}`,
    tipo: dado.uno(tipos),
  }));
}

export const structsDeC = (cuantos: number): readonly (readonly Campo[])[] =>
  generar(cuantos, SEMILLA, (dado) => campos(dado, ESCALARES_C, 1, 9, 'c'));

/** Tandas de bloques pedidos seguidos a `malloc`, en bytes. */
export const pedidosDeMemoria = (cuantos: number): readonly (readonly number[])[] =>
  generar(cuantos, SEMILLA + 1, (dado) =>
    Array.from({ length: dado.entero(2, 12) }, () => dado.entero(1, dado.sale(0.7) ? 80 : 2000)),
  );

const FUNCIONES = ['f0', 'f1', 'f2', 'f3', 'f4'] as const;

/** Una jerarquía de C++ de una a seis clases; la última es la que se mide. */
export const jerarquiasDeCpp = (cuantos: number): readonly (readonly ClaseCpp[])[] =>
  generar(cuantos, SEMILLA + 2, (dado, indice) => {
    const clases: ClaseCpp[] = [];
    const antepasadas = new Map<string, readonly string[]>();
    const cuantas = dado.entero(1, 6);
    for (let numero = 0; numero < cuantas; numero += 1) {
      const nombre = `K${indice}n${numero}`;
      const bases: string[] = [];
      const vistas = new Set<string>();
      // Unas empiezan familia y otras heredan de hasta tres; la última, siempre que puede, hereda.
      const empieza = numero < cuantas - 1 && dado.sale(0.45);
      for (const { nombre: candidata } of clases.toReversed()) {
        const suyas = [candidata, ...(antepasadas.get(candidata) ?? [])];
        if (empieza || bases.length === 3 || suyas.some((clase) => vistas.has(clase)) || !dado.sale(0.75))
          continue;
        bases.push(candidata);
        for (const clase of suyas) vistas.add(clase);
      }
      antepasadas.set(nombre, [...vistas]);
      const virtuales = FUNCIONES.filter(() => dado.sale(0.35));
      const puras = virtuales.filter(() => dado.sale(0.06));
      // Una clase vacía no se coloca con estas reglas: si no tiene nada virtual, lleva algún campo.
      const propios = campos(dado, ESCALARES_C, virtuales.length === 0 ? 1 : 0, 4, `m${numero}x`);
      const destructor = dado.sale(0.4) ? dado.uno(['antes', 'despues'] as const) : undefined;
      clases.push({
        nombre,
        bases,
        campos: propios,
        virtuales,
        puras,
        ...(destructor === undefined ? {} : { destructorVirtual: destructor }),
        constructorPropio: dado.sale(0.3),
      });
    }
    return clases;
  });

const METODOS = ['m0', 'm1', 'm2', 'm3', 'm4', 'm5'] as const;

/** Lo que una clase puede hacer con un método que ya declaran sus antepasadas. */
function heredado(clases: readonly ClaseJava[], nombre: string): MetodoJava | undefined {
  return clases
    .toReversed()
    .flatMap(({ metodos }) => metodos)
    .find((metodo) => metodo.nombre === nombre && metodo.acceso !== 'private');
}

/** Una cadena de clases de Java, de la más alta a la más baja; se miden todas. */
export const jerarquiasDeJava = (cuantos: number): readonly (readonly ClaseJava[])[] =>
  generar(cuantos, SEMILLA + 3, (dado, indice) => {
    const clases: ClaseJava[] = [];
    const cuantas = dado.entero(1, 4);
    for (let numero = 0; numero < cuantas; numero += 1) {
      const metodos = METODOS.flatMap((nombre): readonly MetodoJava[] => {
        if (!dado.sale(0.4)) return [];
        const previo = heredado(clases, nombre);
        if (previo === undefined) {
          const acceso = dado.uno(['public', 'public', 'paquete', 'private'] as const);
          return [{ nombre, acceso, final: dado.sale(0.15), estatico: dado.sale(0.1) }];
        }
        if (previo.final === true || previo.estatico === true) return [];
        const acceso = previo.acceso === 'public' ? 'public' : dado.uno(['public', 'paquete'] as const);
        return [{ nombre, acceso, final: dado.sale(0.15) }];
      });
      clases.push({
        nombre: `J${indice}n${numero}`,
        padre: clases.at(-1)?.nombre ?? null,
        campos: campos<TipoJava>(dado, TIPOS_DE_JAVA, 0, 6, `v${numero}x`),
        metodos,
        final: numero === cuantas - 1 && dado.sale(0.3),
      });
    }
    return clases;
  });

export interface CasoDeRust {
  readonly campos: readonly Campo<TipoRust>[];
  readonly metodos: number;
  readonly conDestruccion: boolean;
}

export const structsDeRust = (cuantos: number): readonly CasoDeRust[] =>
  generar(cuantos, SEMILLA + 4, (dado) => ({
    campos: campos(dado, TIPOS_DE_RUST, 0, 8, 'c'),
    metodos: dado.entero(1, 4),
    conDestruccion: dado.sale(0.3),
  }));

export interface CasoDeInterfaces {
  /** Las que implementa la madre; vacío si no hay madre. */
  readonly deLaMadre: readonly InterfazJava[];
  readonly propias: readonly InterfazJava[];
}

/** Clases que implementan de una a seis interfaces, algunas a través de su madre. */
export const interfacesDeJava = (cuantos: number): readonly CasoDeInterfaces[] =>
  generar(cuantos, SEMILLA + 5, (dado, indice) => {
    const interfaces = Array.from({ length: dado.entero(1, 6) }, (_, posicion) => ({
      nombre: `I${indice}n${posicion}`,
      metodos: Array.from({ length: dado.entero(1, 3) }, (__, cual) => `i${indice}n${posicion}m${cual}`),
    }));
    const corte = dado.sale(0.5) ? dado.entero(0, interfaces.length) : 0;
    return { deLaMadre: interfaces.slice(0, corte), propias: interfaces.slice(corte) };
  });
