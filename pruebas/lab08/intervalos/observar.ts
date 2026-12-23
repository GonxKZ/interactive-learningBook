/** Lo que hace el motor en cada caso, dicho igual que lo dice la traza del programa. */
import { BASE, construir } from '#dominio/laboratorios/lab08/intervalos/modelo.ts';
import { aplicarPlan, planear } from '#dominio/laboratorios/lab08/intervalos/planes.ts';
import type { OperacionObservada } from '../comun/huella.ts';
import type { Caso } from './casos.ts';

export function observarMotor({ forma, operaciones }: Caso): readonly OperacionObservada[] {
  let estado = construir(forma);
  return operaciones.map((operacion) => {
    const plan = planear(estado, operacion);
    estado = aplicarPlan(estado, plan);
    const { pasos, resultado } = plan;
    return {
      accesos: pasos.flatMap(({ accesos }) =>
        accesos.map(({ tipo, direccion, bytes }) => ({ tipo, desplazamiento: direccion - BASE, bytes })),
      ),
      resultado: resultado.tipo === 'suma' ? String(resultado.valor) : resultado.tipo,
    };
  });
}
