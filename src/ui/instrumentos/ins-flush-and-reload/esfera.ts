/** El reloj es media vuelta: a la izquierda, una lectura que no tarda nada, y a la derecha, la más lenta. */
const CENTRO = 24;
const RADIO = 19;

/** El punto que marca esa parte del recorrido, de 0 a 1. */
export function enLaEsfera(parte: number, radio = RADIO): readonly [x: number, y: number] {
  const angulo = Math.PI * (1 - Math.min(1, Math.max(0, parte)));
  return [CENTRO + radio * Math.cos(angulo), CENTRO - radio * Math.sin(angulo)];
}

/** El trozo de esfera que hay entre dos partes. */
export function arco(desde: number, hasta: number, radio = RADIO): string {
  const [inicio, fin] = [desde, hasta].map((parte) =>
    enLaEsfera(parte, radio)
      .map((lugar) => lugar.toFixed(1))
      .join(' '),
  );
  return `M${inicio ?? ''}A${radio} ${radio} 0 0 1 ${fin ?? ''}`;
}
