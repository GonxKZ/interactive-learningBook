// Qué signo sale de cada cuenta, probando con todos los de −6 a 6.
import { calcula } from './ejecuta.ts';
import { tabla } from './tabla.ts';

const SIGNOS = ['-', '0', '+'] as const;
const signo = (n: bigint) => (n < 0n ? '-' : n > 0n ? '+' : '0');
const numeros = Array.from({ length: 13 }, (_, i) => BigInt(i - 6));

function sale(operacion: string, uno: string, otro: string): string {
  const vistos = new Set<string>();
  for (const a of numeros.filter((n) => signo(n) === uno))
    for (const b of numeros.filter((n) => signo(n) === otro)) {
      const da = calcula(operacion, a, b);
      if (typeof da === 'bigint') vistos.add(signo(da));
    }
  const [solo = 'nada'] = vistos;
  return vistos.size > 1 ? '?' : solo;
}

for (const [operacion, como] of [
  ['suma_e', '+'],
  ['resta_e', '-'],
  ['mul_e', '*'],
  ['div_e', '/'],
] as const) {
  tabla([
    [`a ${como} b`, ...SIGNOS.map((b) => `b ${b}`)],
    ...SIGNOS.map((a) => [
      `a ${a}`,
      ...SIGNOS.map((b) => sale(operacion, a, b)),
    ]),
  ]);
  console.log();
}
