// Qué cuentas están hechas ya, se haya venido por donde se haya venido.
import { VACIO, corta, escribe, iguales } from './conjuntos.ts';
import type { Conjunto } from './conjuntos.ts';
import type { Funcion } from './ir.ts';
import { lineasDe, type Analisis, type Linea } from './marco.ts';

const SIGNOS: Record<string, string> = {
  suma_e: '+',
  resta_e: '-',
  mul_e: '*',
  div_e: '/',
  mod_e: '%',
  menor_e: '<',
  mayor_e: '>',
  igual_e: '==',
};

/** La cuenta que hace una línea, escrita como en L. */
export function cuentaDe({ operacion, operandos }: Linea): string | null {
  const signo = SIGNOS[operacion];
  return signo === undefined ? null : operandos.join(` ${signo} `);
}

export function disponibles(funcion: Funcion): Analisis<Conjunto> {
  const lineas = [...lineasDe(funcion).values()].flat();
  const todas = new Set(
    lineas.map(cuentaDe).filter((cuenta) => cuenta !== null),
  );
  return {
    // region: disponibles
    hacia: 'delante',
    alEmpezar: todas,
    enElBorde: VACIO,
    junta: corta,
    cruza(linea, antes) {
      const despues = new Set(antes);
      const cuenta = cuentaDe(linea);
      if (cuenta !== null) despues.add(cuenta);
      for (const otra of despues)
        if (otra.split(' ').includes(linea.destino ?? ''))
          despues.delete(otra);
      return despues;
    },
    // endregion
    iguales,
    escribe,
  };
}
