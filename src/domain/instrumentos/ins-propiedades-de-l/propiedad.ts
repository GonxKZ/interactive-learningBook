/** Una función de L, una regla que debería cumplir y las maneras de buscarle un caso en el que no la cumpla. */
import { CONDICIONES, analizar, ejecutarEnMaquina, interpretar } from '#dominio/lenguaje-l/index.ts';
import type { ClaseDeFallo, Implementacion, ReglaCargada } from '#dominio/lenguaje-l/index.ts';

/** Los números de un caso, escritos en decimal. Uno por cada parámetro de la regla. */
export type Caso = readonly string[];
export type Generador = 'parejo' | 'bordes';
export type Veredicto = 'cumple' | 'no-cumple' | ClaseDeFallo;

const MENOR = -(2n ** 63n);
const MAYOR = 2n ** 63n - 1n;
/** Donde más fallan las cuentas con enteros de 64 bits. */
const BORDES: readonly bigint[] = [0n, 1n, -1n, 2n, -2n, MAYOR, MAYOR - 1n, MENOR, MENOR + 1n];

/**
 * El programa entero. Los números llegan en los campos enteros de una partícula: así se analiza una vez y se
 * llama a la regla con todos los casos.
 */
const programaCon = (fuente: string, variables: number): string => `${fuente}
regla prueba(p: Particula, dt: Num) -> Particula {
    escribe(texto(propiedad(${['p.id', 'p.edad'].slice(0, variables).join(', ')})));
    devuelve p;
}
`;

const cargadas = new Map<string, readonly ReglaCargada[]>();

function reglas(fuente: string, variables: number): readonly ReglaCargada[] {
  const programa = programaCon(fuente, variables);
  const guardadas = cargadas.get(programa);
  if (guardadas !== undefined) return guardadas;
  const { comprobado } = analizar(programa);
  const maneras: readonly Implementacion[] = [interpretar, ejecutarEnMaquina];
  const nuevas =
    comprobado === null ? [] : maneras.flatMap((manera) => manera(comprobado, CONDICIONES).reglas);
  cargadas.set(programa, nuevas);
  return nuevas;
}

function preguntar(regla: ReglaCargada, [a = '0', b = '0']: Caso): Veredicto {
  const particula = { id: BigInt(a), x: 0, y: 0, vx: 0, vy: 0, edad: BigInt(b) };
  const { salida, fallo } = regla.aplicar(particula, 0);
  if (fallo !== null) return fallo.clase;
  return salida.at(-1) === 'cierto' ? 'cumple' : 'no-cumple';
}

/** Lo que dice de un caso cada manera de ejecutar L: primero el intérprete y después la máquina virtual. */
export const veredictos = (fuente: string, caso: Caso): readonly Veredicto[] =>
  reglas(fuente, caso.length).map((regla) => preguntar(regla, caso));

export function comprobar(fuente: string, caso: Caso): Veredicto {
  const [regla] = reglas(fuente, caso.length);
  if (regla === undefined) throw new TypeError(`La función o su regla no son de L:\n${fuente}`);
  return preguntar(regla, caso);
}

// Los casos al azar

/** Treinta y dos bits al azar, y el estado con el que se sacan los siguientes. */
function sacar(azar: number): readonly [number, number] {
  const siguiente = (azar + 0x6d2b79f5) >>> 0;
  let bits = Math.imul(siguiente ^ (siguiente >>> 15), 1 | siguiente);
  bits = (bits + Math.imul(bits ^ (bits >>> 7), 61 | bits)) ^ bits;
  return [(bits ^ (bits >>> 14)) >>> 0, siguiente];
}

function numero(generador: Generador, azar: number): readonly [bigint, number] {
  const [altos, uno] = sacar(azar);
  const [bajos, dos] = sacar(uno);
  const cualquiera = BigInt.asIntN(64, (BigInt(altos) << 32n) | BigInt(bajos));
  if (generador === 'parejo') return [cualquiera, dos];
  const [suerte, tres] = sacar(dos);
  if (suerte % 2 === 0) return [BORDES[(suerte >>> 1) % BORDES.length] ?? 0n, tres];
  // Se quita un número de bits al azar, para que los pequeños salgan tanto como los grandes.
  return [cualquiera >> BigInt((suerte >>> 1) % 64), tres];
}

export function casoAlAzar(generador: Generador, azar: number, variables: number): readonly [Caso, number] {
  const caso: string[] = [];
  let sigue = azar;
  while (caso.length < variables) {
    const [sale, despues] = numero(generador, sigue);
    caso.push(sale.toString());
    sigue = despues;
  }
  return [caso, sigue];
}

// Encoger

const abs = (n: bigint): bigint => (n < 0n ? -n : n);

/** Números más cerca del cero que `n`. Primero los más pequeños, y luego cada vez más cerca de `n`. */
function menores(n: bigint): readonly bigint[] {
  const tamano = abs(n);
  const lista: bigint[] = [];
  for (let cerca = 0n; cerca < tamano && cerca < 4n; cerca += 1n) lista.push(cerca, -cerca);
  for (let paso = tamano / 2n; paso > 0n; paso /= 2n) lista.push(tamano - paso, paso - tamano);
  return lista;
}

/** Los casos más pequeños que toca probar, en orden. En cada uno solo cambia un número. */
export const masPequenos = (caso: Caso): readonly Caso[] => {
  const vistos = new Set<string>();
  return caso
    .flatMap((texto, lugar) => menores(BigInt(texto)).map((n) => caso.with(lugar, n.toString())))
    .filter((otro) => {
      const clave = otro.join(' ');
      if (vistos.has(clave)) return false;
      vistos.add(clave);
      return true;
    });
};

/** Lo que mide un caso. Al encoger siempre baja, y por eso encoger se acaba. */
export const tamanoDe = (caso: Caso): bigint => caso.reduce((suma, texto) => suma + abs(BigInt(texto)), 0n);
