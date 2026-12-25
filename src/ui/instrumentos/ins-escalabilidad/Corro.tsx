/**
 * Los mismos hilos en corro, dos veces. Para esperar turno, cada uno mira al del medio. Para ponerse de acuerdo, cada
 * uno habla con todos los demás. El último que ha llegado lleva sus líneas en otro color: trae una, o tantas como hilos
 * había.
 */
import { enCorro } from './curvas.ts';

type Punto = readonly [x: number, y: number];

const trazo = ([x1, y1]: Punto, [x2, y2]: Punto): string =>
  `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;

const CENTRO: Punto = [50, 50];

export function Corro({
  hilos,
  hablan,
}: {
  readonly hilos: number;
  readonly hablan: 'uno' | 'todos' | 'nadie';
}) {
  const sitios = enCorro(hilos);
  const lineas = sitios.map((sitio, i) => {
    if (hablan === 'nadie') return [];
    return hablan === 'uno'
      ? [trazo(sitio, CENTRO)]
      : sitios.slice(0, i).map((anterior) => trazo(sitio, anterior));
  });
  return (
    <svg className="hilos-corro" viewBox="0 0 100 100" aria-hidden>
      <path d={lineas.slice(0, -1).flat().join('')} />
      <path data-nuevas d={(lineas.at(-1) ?? []).join('')} />
      {hablan === 'uno' && <rect x={41} y={41} width={18} height={18} />}
      {sitios.map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={hilos > 10 ? 6 : 7.5}
          data-nuevo={i === hilos - 1 ? '' : undefined}
        />
      ))}
    </svg>
  );
}
