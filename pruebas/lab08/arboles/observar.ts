/** Lo que hace el motor en cada caso, dicho igual que lo dice la traza del programa. */
import { RESERVA, iniciarArbol } from '#dominio/laboratorios/lab08/arboles/modelo.ts';
import { aplicarPlan, planear } from '#dominio/laboratorios/lab08/arboles/planes.ts';
import { BASE } from '#dominio/laboratorios/lab08/comun/asignador.ts';
import type { OperacionObservada } from '../comun/huella.ts';
import type { Caso } from './casos.ts';

const SALE_BIEN = new Set(['puesta', 'esta', 'quitada']);

export function observarMotor({ forma, operaciones }: Caso): readonly OperacionObservada[] {
  const origen = forma.estrategia === 'b' ? RESERVA : BASE + forma.principio;
  let estado = iniciarArbol(forma);
  return operaciones.map((operacion) => {
    const { pasos, resultado } = planear(estado, operacion);
    estado = aplicarPlan(estado, { pasos, resultado });
    return {
      accesos: pasos.flatMap(({ accesos }) =>
        accesos.map(({ tipo, direccion, bytes }) => ({ tipo, desplazamiento: direccion - origen, bytes })),
      ),
      resultado:
        resultado.tipo === 'recorrido'
          ? ['1', ...resultado.claves].join(',')
          : SALE_BIEN.has(resultado.tipo)
            ? '1'
            : '0',
    };
  });
}
