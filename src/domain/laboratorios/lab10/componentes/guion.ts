/** Qué orden toca en la mesa de los componentes. */
import type { Estado, Orden } from './estado.ts';

/** Una consulta empezada se acaba antes de seguir con el guion. */
export const queToca = ({ consulta, configuracion, hechas }: Estado): Orden | null =>
  consulta !== null ? { tipo: 'consultar' } : (configuracion.guion[hechas] ?? null);
