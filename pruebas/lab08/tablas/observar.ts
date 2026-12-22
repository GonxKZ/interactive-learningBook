/** Lo que hace el motor en cada caso, dicho igual que lo dice la traza del programa. */
import { MONTON_NUEVO } from '#dominio/laboratorios/lab08/comun/asignador.ts';
import { BASE, iniciarTabla } from '#dominio/laboratorios/lab08/tablas/modelo.ts';
import { aplicarPlan, planear } from '#dominio/laboratorios/lab08/tablas/planes.ts';
import type { OperacionObservada } from '../comun/huella.ts';
import type { Caso } from './casos.ts';

const SALE_BIEN = new Set(['puesta', 'esta', 'quitada']);

export function observarMotor({ forma, operaciones }: Caso): readonly OperacionObservada[] {
  let estado = iniciarTabla(forma);
  return operaciones.map((operacion) => {
    const plan = planear(estado, operacion);
    estado = aplicarPlan(estado, plan);
    return {
      accesos: plan.pasos.flatMap(({ accesos }) =>
        accesos.map(({ tipo, direccion, bytes }) => ({
          tipo,
          desplazamiento: direccion - BASE - MONTON_NUEVO.cima,
          bytes,
        })),
      ),
      resultado: SALE_BIEN.has(plan.resultado.tipo) ? '1' : '0',
    };
  });
}
