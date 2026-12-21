/**
 * La mesa vista en perspectiva: la misma cuenta que hace el navegador con `transform`, para poder dibujar
 * encima lo que no es una caja (los hilos) y para llevar un valor desde el código hasta su casilla.
 *
 * El plano se inclina alejando el borde de arriba, se gira un poco y crece desde su centro. Con `levanta`
 * a cero no hace nada: el dibujo está impreso en la página.
 */
export interface Camara {
  /** De 0, impreso en la página, a 1, levantado. */
  readonly levanta: number;
  /** Medidas del plano, en píxeles. */
  readonly ancho: number;
  readonly alto: number;
}

/** Grados y distancias con el papel levantado del todo. */
const POSE = { inclina: 33, gira: -7, distancia: 1500, sube: 0.03, crece: 0.985 } as const;

export interface Ajuste {
  readonly inclina: number;
  readonly gira: number;
  readonly distancia: number;
  readonly sube: number;
  readonly crece: number;
}

export function ajusteDe({ levanta, alto }: Camara): Ajuste {
  return {
    inclina: POSE.inclina * levanta,
    gira: POSE.gira * levanta,
    distancia: Math.max(POSE.distancia, alto * 2.2),
    sube: POSE.sube * alto * levanta,
    crece: 1 + (POSE.crece - 1) * levanta,
  };
}

/** El `transform` del plano, con el origen en su centro. */
export function transformacion(camara: Camara): string {
  if (camara.levanta === 0) return 'none';
  const { inclina, gira, distancia, sube, crece } = ajusteDe(camara);
  return `perspective(${distancia}px) translateY(${sube}px) rotateX(${inclina}deg) rotateZ(${gira}deg) scale(${crece})`;
}

export interface Proyectado {
  readonly x: number;
  readonly y: number;
  /** Cuánto se agranda o se encoge ahí: 1 en el plano de la página. */
  readonly escala: number;
}

const RADIANES = Math.PI / 180;

/** Dónde se ve un punto del plano levantado `z` píxeles, desde la esquina del plano sin transformar. */
export function crearProyeccion(camara: Camara): (x: number, y: number, z: number) => Proyectado {
  const { inclina, gira, distancia, sube, crece } = ajusteDe(camara);
  const [ox, oy] = [camara.ancho / 2, camara.alto / 2];
  const [senoZ, cosenoZ] = [Math.sin(gira * RADIANES), Math.cos(gira * RADIANES)];
  const [senoX, cosenoX] = [Math.sin(inclina * RADIANES), Math.cos(inclina * RADIANES)];
  return (x, y, z) => {
    const [px, py] = [(x - ox) * crece, (y - oy) * crece];
    const xGirado = px * cosenoZ - py * senoZ;
    const yGirado = px * senoZ + py * cosenoZ;
    const yInclinado = yGirado * cosenoX - z * senoX + sube;
    const zInclinado = yGirado * senoX + z * cosenoX;
    const escala = distancia / (distancia - zInclinado);
    return { x: ox + xGirado * escala, y: oy + yInclinado * escala, escala };
  };
}
