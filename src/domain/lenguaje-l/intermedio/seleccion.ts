/**
 * Qué cuentas se pueden hacer dentro de otra instrucción de la máquina.
 *
 * Una instrucción de x86-64 puede leer de memoria y sumar a la vez, o comparar y saltar sin guardar el
 * resultado. El método se llama «maximal munch»: desde el final del bloque hacia atrás, cada instrucción se
 * lleva todas las que le caben.
 */
import {
  daSiempreLoMismo,
  puedeFallar,
  registrosDe,
  type Bloque,
  type FuncionIr,
  type Instruccion,
  type Operacion,
  type Operando,
} from './ir.ts';
import { cambiarFinal } from './ssa.ts';

const COMPARAN = new Set<Operacion>([
  ...(['IGUAL_E', 'MENOR_E', 'MENOR_IG_E', 'MAYOR_E', 'MAYOR_IG_E'] as const),
  ...(['IGUAL_N', 'MENOR_N', 'MENOR_IG_N', 'MAYOR_N', 'MAYOR_IG_N', 'IGUAL_B'] as const),
]);
/** Su segundo operando puede estar en memoria. */
const LEEN_MEMORIA = new Set<Operacion>([
  ...(['SUMA_E', 'RESTA_E', 'MUL_E', 'SUMA_N', 'RESTA_N', 'MUL_N', 'DIV_N'] as const),
  ...(['IGUAL_E', 'MENOR_E', 'MENOR_IG_E', 'MAYOR_E', 'MAYOR_IG_E'] as const),
]);
/** Dan lo mismo con los operandos cambiados de orden. */
const CONMUTAN = new Set<Operacion>(['SUMA_E', 'MUL_E', 'SUMA_N', 'MUL_N', 'IGUAL_E']);
export const conmuta = (operacion: Operacion): boolean => CONMUTAN.has(operacion);

/** Lo que solo lee de la memoria. */
export const seLee = (operacion: Operacion): boolean => operacion === 'campo' || operacion === 'global';

/** Quien se lleva la cuenta: una instrucción o el `si` del final de un bloque. */
type Raiz = Operacion | 'si';
function cabe(raiz: Raiz, lugar: number, dentro: Operacion): boolean {
  if (raiz === 'si' || raiz === 'NO') return COMPARAN.has(dentro) || dentro === 'NO';
  return lugar === 1 && LEEN_MEMORIA.has(raiz) && seLee(dentro);
}

/** Cuántas veces se escribe y se lee cada registro. */
function contar({ bloques, parametros }: FuncionIr): {
  readonly escrituras: ReadonlyMap<number, number>;
  readonly lecturas: ReadonlyMap<number, number>;
} {
  const escrituras = new Map<number, number>(parametros.map((parametro) => [parametro, 1]));
  const lecturas = new Map<number, number>();
  const sumar = (cuenta: Map<number, number>, registro: number): void => {
    cuenta.set(registro, (cuenta.get(registro) ?? 0) + 1);
  };
  for (const { instrucciones, final } of bloques) {
    for (const { destino, operandos } of instrucciones) {
      if (destino !== null) sumar(escrituras, destino);
      for (const registro of registrosDe(operandos)) sumar(lecturas, registro);
    }
    cambiarFinal(final, (operando) => {
      for (const registro of registrosDe([operando])) sumar(lecturas, registro);
      return operando;
    });
  }
  return { escrituras, lecturas };
}

/** La función sin `phi`, con cada cuenta que cabe en otra metida dentro de ella. */
export function anidar(funcion: FuncionIr): FuncionIr {
  const { escrituras, lecturas } = contar(funcion);
  const anidarBloque = (bloque: Bloque): Bloque => {
    const quedan: (Instruccion | null)[] = [...bloque.instrucciones];
    const lugares = new Map(
      bloque.instrucciones.flatMap(({ destino }, lugar) =>
        destino === null ? [] : [[destino, lugar] as const],
      ),
    );
    /** La que da ese valor, si se puede hacer más tarde, justo antes de la instrucción `hasta`. */
    const movible = (operando: Operando, hasta: number): { lugar: number; cuenta: Instruccion } | null => {
      if (operando.clase !== 'registro') return null;
      const { registro } = operando;
      const lugar = lugares.get(registro);
      const cuenta = lugar === undefined ? null : (quedan[lugar] ?? null);
      if (lugar === undefined || cuenta === null || lugar >= hasta) return null;
      if (escrituras.get(registro) !== 1 || lecturas.get(registro) !== 1) return null;
      if (!daSiempreLoMismo(cuenta.operacion) || puedeFallar(cuenta)) return null;
      const lee = new Set(registrosDe(cuenta.operandos));
      const cambian = quedan
        .slice(lugar + 1, hasta)
        .some((otra) => otra !== null && otra.destino !== null && lee.has(otra.destino));
      return cambian ? null : { lugar, cuenta };
    };
    const meter = (raiz: Raiz, operandos: readonly Operando[], desde: number): readonly Operando[] => {
      const llevar = (operando: Operando, lugar: number): Operando => {
        const suya = movible(operando, desde);
        if (suya === null || !cabe(raiz, lugar, suya.cuenta.operacion)) return operando;
        const { cuenta } = suya;
        quedan[suya.lugar] = null;
        return {
          clase: 'cuenta',
          cuenta: { ...cuenta, operandos: meter(cuenta.operacion, cuenta.operandos, desde) },
        };
      };
      const [a, b, ...resto] = operandos;
      const alReves =
        raiz !== 'si' && CONMUTAN.has(raiz) && resto.length === 0 && a !== undefined && b !== undefined;
      if (alReves && b.clase !== 'constante') {
        const suya = movible(a, desde);
        const otra = movible(b, desde);
        const laOtraCabe = otra !== null && cabe(raiz, 1, otra.cuenta.operacion);
        if (suya !== null && cabe(raiz, 1, suya.cuenta.operacion) && !laOtraCabe) return [b, llevar(a, 1)];
      }
      return operandos.map(llevar);
    };
    const final = cambiarFinal(bloque.final, (operando) => {
      if (bloque.final.clase !== 'si') return operando;
      const [metido = operando] = meter('si', [operando], quedan.length);
      return metido;
    });
    for (let lugar = quedan.length - 1; lugar >= 0; lugar -= 1) {
      const raiz = quedan[lugar];
      if (raiz === null || raiz === undefined) continue;
      quedan[lugar] = { ...raiz, operandos: meter(raiz.operacion, raiz.operandos, lugar) };
    }
    return { ...bloque, instrucciones: quedan.filter((una) => una !== null), final };
  };
  return { ...funcion, bloques: funcion.bloques.map(anidarBloque) };
}

/** Las cuentas que lleva dentro una instrucción, con la de más dentro al final. */
export const cuentasDe = (operandos: readonly Operando[]): readonly Instruccion[] =>
  operandos.flatMap((operando) =>
    operando.clase === 'cuenta' ? [operando.cuenta, ...cuentasDe(operando.cuenta.operandos)] : [],
  );
