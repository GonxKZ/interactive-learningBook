// Qué variables valen siempre lo mismo en cada punto.
import { calcula } from './ejecuta.ts';
import { esVariable, type Funcion } from './ir.ts';
import type { Analisis } from './marco.ts';

/** Un número, o `varía`. Si un nombre no está, no se sabe nada de él. */
export type Valores = ReadonlyMap<string, string>;

// region: junta
function juntaDos(uno?: string, otro?: string): string | undefined {
  if (uno === undefined) return otro;
  if (otro === undefined || uno === otro) return uno;
  return 'varía';
}
// endregion

function pon(en: Valores, nombre: string, valor?: string): Valores {
  const nuevo = new Map(en);
  if (valor === undefined) nuevo.delete(nombre);
  else nuevo.set(nombre, valor);
  return nuevo;
}

export const constantes = ({
  parametros,
}: Funcion): Analisis<Valores> => ({
  hacia: 'delante',
  alEmpezar: new Map(),
  enElBorde: new Map(parametros.map((p) => [p, 'varía'])),
  junta: (uno, otro) =>
    [...otro].reduce(
      (hasta, [nombre, valor]) =>
        pon(hasta, nombre, juntaDos(hasta.get(nombre), valor)),
      uno,
    ),
  // region: cruza
  cruza({ destino, operacion, operandos }, antes) {
    if (destino === null) return antes;
    const valores = operandos.map((o) =>
      esVariable(o) ? antes.get(o) : o,
    );
    if (valores.includes(undefined)) return pon(antes, destino);
    if (valores.includes('varía')) return pon(antes, destino, 'varía');
    const [a = '', b = '0'] = valores;
    const da = calcula(operacion, BigInt(a), BigInt(b));
    // Si la cuenta falla, detrás de esta línea no hay nadie.
    if (typeof da === 'string') return pon(antes, destino);
    return pon(antes, destino, String(da));
  },
  // endregion
  iguales: (uno, otro) =>
    uno.size === otro.size &&
    [...uno].every(([n, v]) => otro.get(n) === v),
  escribe: (hecho) =>
    [...hecho]
      .toSorted(([a], [b]) => a.localeCompare(b, 'es'))
      .map(([nombre, valor]) => `${nombre}=${valor}`)
      .join(', ') || '·',
});
