/** Lo que hace el motor en cada caso, dicho igual que lo dice la traza del programa. */
import {
  BASE,
  accesosDe,
  disposicionDe,
  iniciarConjunto,
  normalizar,
} from '#dominio/laboratorios/lab08/conjunto-disperso/modelo.ts';
import { aplicarPlan, planear } from '#dominio/laboratorios/lab08/conjunto-disperso/planes.ts';
import type { Resultado } from '#dominio/laboratorios/lab08/conjunto-disperso/planes.ts';
import type { OperacionObservada } from '../comun/huella.ts';
import { CASILLAS, UNIVERSO } from './casos.ts';
import type { Caso } from './casos.ts';

/** Resume una lista igual que el programa: cada elemento cuenta y también su orden. */
const sumar = (lista: readonly number[]): number =>
  lista.reduce((suma, valor) => (Math.imul(suma, 31) + valor + 1) >>> 0, 0);

const CODIGOS: Readonly<Record<Exclude<Resultado['tipo'], 'recorrido' | 'creado'>, string>> = {
  metido: '1:0',
  'ya-estaba': '0:0',
  quitado: '1:0',
  'no-estaba': '0:0',
  esta: '1:0',
  'no-esta': '0:0',
  vaciado: '1:0',
  llena: '2:0',
  vale: '1:0',
  'no-vale': '0:0',
  destruido: '1:0',
  'sin-pares': '1:0',
};

function codificar(resultado: Resultado): string {
  if (resultado.tipo === 'recorrido') return `1:${sumar(resultado.elementos)}`;
  if (resultado.tipo === 'creado') return `1:${resultado.handle.generacion}`;
  return CODIGOS[resultado.tipo];
}

export function observarMotor({
  estructura,
  sucia,
  handles,
  bits,
  semilla,
  operaciones,
}: Caso): readonly OperacionObservada[] {
  let estado = iniciarConjunto(
    normalizar({
      estructura,
      universo: UNIVERSO,
      sinLimpiar: sucia,
      semilla,
      handles,
      generacion: bits,
      casillas: CASILLAS,
    }),
  );
  const disposicion = disposicionDe(estado.configuracion);
  return operaciones.map((operacion) => {
    const plan = planear(estado, operacion);
    const accesos = accesosDe(
      disposicion,
      plan.pasos.flatMap(({ toques }) => toques),
    );
    estado = aplicarPlan(estado, plan);
    return {
      accesos: accesos.map(({ tipo, direccion, bytes }) => ({
        tipo,
        desplazamiento: direccion - BASE,
        bytes,
      })),
      resultado: codificar(plan.resultado),
    };
  });
}
