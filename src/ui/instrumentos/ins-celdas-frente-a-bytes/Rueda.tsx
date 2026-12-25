/** Una rueda dentada con lo que multiplica escrito en el centro. */
import type { Medidas } from '../formas/comun.ts';

/** De cada diente, su base, sus dos puntas y su otra base, todo alrededor del origen. */
const PERFIL = [
  [-0.32, 15.5],
  [-0.17, 19],
  [0.17, 19],
  [0.32, 15.5],
] as const;
const DIENTES = 10;
const PASO = (2 * Math.PI) / DIENTES;

const CONTORNO = Array.from({ length: DIENTES }, (_, i) => i * PASO)
  .flatMap((angulo) =>
    PERFIL.map(([giro, radio]) => {
      const donde = angulo + giro * PASO;
      return `${(radio * Math.cos(donde)).toFixed(2)} ${(radio * Math.sin(donde)).toFixed(2)}`;
    }),
  )
  .join('L');

/** `dientes` son los que ha girado desde que empezó la historia. La que no gira ya hizo su trabajo al compilar. */
export function Rueda({
  por,
  dientes = 0,
  activa = false,
  esValor = false,
}: {
  readonly por: number;
  readonly dientes?: number;
  readonly activa?: boolean;
  /** Lo que multiplica es el valor de la pieza en la que está. */
  readonly esValor?: boolean;
}) {
  const giro: Medidas = { '--giro': `${String((dientes * 360) / DIENTES)}deg` };
  return (
    <span className="escalas-rueda" data-activa={activa ? '' : undefined} style={giro}>
      <svg viewBox="-20 -20 40 40" aria-hidden="true">
        <path d={`M${CONTORNO}Z`} />
      </svg>
      <b data-valor={esValor ? '' : undefined}>{`×${por}`}</b>
    </span>
  );
}
