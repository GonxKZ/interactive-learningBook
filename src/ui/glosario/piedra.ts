/**
 * Cómo se talla una piedra del muro: el contorno, que no es recto del todo, y las rayas de la cara de abajo y de
 * la de la derecha, que son las que no reciben luz. Solo geometría; las tintas están en la hoja de estilos.
 */
import { crearAzar, tirarReal } from '#dominio/azar/azar.ts';

export interface Talla {
  readonly contorno: string;
  readonly rayas: string;
}

type Punto = readonly [x: number, y: number];

/** Lo que se separa del borde de su sitio: entre dos piedras queda una junta. */
const JUNTA = 1.1;
const ESQUINA = 3.2;
const PASO = 2.7;

const redondo = (n: number): number => Math.round(n * 10) / 10;
const escribir = ([x, y]: Punto): string => `${redondo(x)} ${redondo(y)}`;
const medio = ([ax, ay]: Punto, [bx, by]: Punto): Punto => [(ax + bx) / 2, (ay + by) / 2];

/** El mismo número da siempre la misma piedra: el libro se imprime igual cada vez. */
export function tallar(ancho: number, alto: number, semilla: number): Talla {
  let azar = crearAzar(semilla);
  const entre = (desde: number, hasta: number): number => {
    const { valor, azar: siguiente } = tirarReal(azar);
    azar = siguiente;
    return desde + (hasta - desde) * valor;
  };

  const esquinas: readonly Punto[] = [
    [JUNTA, JUNTA],
    [ancho - JUNTA, JUNTA],
    [ancho - JUNTA, alto - JUNTA],
    [JUNTA, alto - JUNTA],
  ];
  const puntos = esquinas.flatMap((esquina, i): readonly Punto[] => {
    const siguiente = esquinas[(i + 1) % esquinas.length] ?? esquina;
    const largo = Math.hypot(siguiente[0] - esquina[0], siguiente[1] - esquina[1]);
    const [ux, uy] = [(siguiente[0] - esquina[0]) / largo, (siguiente[1] - esquina[1]) / largo];
    // Hacia dentro: así ninguna muerde a la de al lado.
    const en = (camino: number, dentro: number): Punto => [
      esquina[0] + ux * camino - uy * dentro,
      esquina[1] + uy * camino + ux * dentro,
    ];
    const tramos = Math.max(1, Math.round((largo - 2 * ESQUINA) / 19));
    const golpes = Array.from({ length: tramos + 1 }, (_, k) =>
      en(ESQUINA + ((largo - 2 * ESQUINA) * k) / tramos, entre(0, 1.1)),
    );
    return [en(0, entre(0.4, 1.2)), ...golpes];
  });
  const [primero = [0, 0], segundo = primero] = puntos;
  const curvas = puntos.map((_, i) => {
    const desde = puntos[(i + 1) % puntos.length] ?? primero;
    const hasta = puntos[(i + 2) % puntos.length] ?? primero;
    return `Q${escribir(desde)} ${escribir(medio(desde, hasta))}`;
  });

  const rayas: string[] = [];
  const raya = (x: number, y: number, largo: number): void => {
    rayas.push(`M${escribir([x, y])}l${escribir([largo * 0.62, -largo])}`);
  };
  for (let x = 4; x < ancho - 5; x += PASO * entre(0.8, 1.2))
    raya(x, alto - 2.6, entre(2, 3.6) + (2.4 * x) / ancho);
  for (let y = alto - 5; y > 8; y -= PASO * entre(0.8, 1.2)) {
    const largo = entre(2.4, 4.2) + (1.6 * y) / alto;
    raya(ancho - 2.6 - largo * 0.62, y, largo);
  }
  return { contorno: `M${escribir(medio(primero, segundo))}${curvas.join('')}Z`, rayas: rayas.join('') };
}
