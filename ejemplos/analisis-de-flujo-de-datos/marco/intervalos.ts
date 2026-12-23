// node intervalos.ts función.ir bloque variable vueltas
// Entre qué dos números está cada variable.
import { readFileSync } from 'node:fs';
import { calcula } from './ejecuta.ts';
import { de } from './grafo.ts';
import { esVariable, leer } from './ir.ts';
import type { Analisis } from './marco.ts';
import { porVueltas } from './resuelve.ts';

type Tramo = { menor: bigint; mayor: bigint };
type Tramos = ReadonlyMap<string, Tramo>;
const TODO: Tramo = { menor: -(2n ** 63n), mayor: 2n ** 63n - 1n };

// region: junta
const abarca = (numeros: bigint[]): Tramo => ({
  menor: numeros.reduce((a, b) => (a < b ? a : b)),
  mayor: numeros.reduce((a, b) => (a > b ? a : b)),
});
const juntaDos = (uno: Tramo, otro: Tramo): Tramo =>
  abarca([uno.menor, uno.mayor, otro.menor, otro.mayor]);
// endregion

const [archivo = '', bloque = '', variable = '', tope = ''] =
  process.argv.slice(2);
const funcion = leer(readFileSync(archivo, 'utf8'));

const intervalos: Analisis<Tramos> = {
  hacia: 'delante',
  alEmpezar: new Map(),
  enElBorde: new Map(funcion.parametros.map((p) => [p, TODO])),
  junta: (uno, otro) =>
    [...otro].reduce((hasta, [nombre, tramo]) => {
      const suyo = hasta.get(nombre);
      const nuevo = suyo === undefined ? tramo : juntaDos(suyo, tramo);
      return new Map(hasta).set(nombre, nuevo);
    }, uno),
  cruza({ destino, operacion, operandos }, antes) {
    if (destino === null) return antes;
    const [a, b = a] = operandos.map((o) =>
      esVariable(o) ? antes.get(o) : abarca([BigInt(o)]),
    );
    const despues = new Map(antes);
    despues.delete(destino);
    if (a === undefined || b === undefined) return despues;
    const esquinas = [a.menor, a.mayor].flatMap((x) =>
      [b.menor, b.mayor].map((y) => calcula(operacion, x, y)),
    );
    const dan = esquinas.filter((n) => typeof n === 'bigint');
    const falta = dan.length < esquinas.length;
    return despues.set(destino, falta ? TODO : abarca(dan));
  },
  iguales: (uno, otro) =>
    uno.size === otro.size &&
    [...uno].every(
      ([n, { menor, mayor }]) =>
        otro.get(n)?.menor === menor && otro.get(n)?.mayor === mayor,
    ),
  escribe: () => '',
};

let vuelta = 0;
try {
  porVueltas(funcion, intervalos, undefined, ({ deja }) => {
    vuelta += 1;
    const tramo = de(deja, bloque).get(variable);
    const dice = tramo ? `de ${tramo.menor} a ${tramo.mayor}` : 'nada';
    console.log(`vuelta ${vuelta}  ${variable} va ${dice}`);
    if (vuelta === Number(tope)) throw new Error('…');
  });
} catch (e) {
  console.log(e instanceof Error ? e.message : e);
}
