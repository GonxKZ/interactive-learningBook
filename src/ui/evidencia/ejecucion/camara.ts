/**
 * La mesa vista en perspectiva: la misma cuenta que hace el navegador con `transform`, para poder dibujar
 * encima lo que no es una caja (los hilos) y para llevar un valor desde el código hasta su casilla.
 *
 * El plano se inclina alejando el borde de arriba, se gira un poco y crece desde su centro. Con `levanta`
 * a cero no hace nada: el dibujo está impreso en la página.
 */
import { CAMPO, LUZ } from '#dominio/montaje/camara.ts';

const RADIANES = Math.PI / 180;

export interface Camara {
  /** De 0, impreso en la página, a 1, levantado. */
  readonly levanta: number;
  /** Medidas del plano, en píxeles. */
  readonly ancho: number;
  readonly alto: number;
}

/**
 * Grados con el papel levantado del todo. El motor mira sus montajes desde más abajo; aquí hay letra que leer,
 * y más tumbada no se lee.
 */
const POSE = { inclina: 34, gira: -9, crece: 0.985 } as const;
/** Tumbado ocupa menos alto. Del hueco que deja, qué parte se queda abajo: el dibujo no se aleja de su letrero. */
const HUECO_ABAJO = 0.7;
/** Cuánto puede salirse de su sitio el papel levantado, por los dos lados juntos. Fuera hay margen. */
const HOLGURA = 1.1;
/** A cuántos altos del plano está la cámara para verlo entero con el campo de visión del motor. */
const LEJOS = 1 / (2 * Math.tan(CAMPO / 2));

/** Cuánto se va hacia la derecha y hacia abajo la sombra de algo levantado un píxel sobre la página. */
export const SOMBRA = { x: -LUZ[0] / LUZ[2], y: LUZ[1] / LUZ[2] } as const;

export interface Ajuste {
  readonly inclina: number;
  readonly gira: number;
  readonly distancia: number;
  readonly sube: number;
  readonly crece: number;
}

export function ajusteDe({ levanta, ancho, alto }: Camara): Ajuste {
  const distancia = Math.max(900, Math.max(alto, ancho) * LEJOS);
  // Al girar, lo alto se va hacia los lados y lo ancho hacia arriba: cuanto más desparejo, menos gira.
  const gira = POSE.gira * Math.min(1, ancho / alto, (2 * alto) / ancho);
  // Y se tumba menos: si no, para caber habría que encogerlo hasta no poder leerlo.
  const inclina = POSE.inclina * Math.min(1, (1.3 * ancho) / alto);
  const [giro, vuelco] = [Math.abs(gira) * RADIANES, inclina * RADIANES];
  // El borde de abajo es el que queda más cerca de quien mira, y el que más ocupa.
  const cerca = distancia / (distancia - (alto / 2) * Math.sin(vuelco));
  const ocupa = (ancho * Math.cos(giro) + alto * Math.sin(giro)) * cerca;
  const crece = Math.min(POSE.crece, (ancho * HOLGURA) / ocupa);
  // La esquina que más sube y la que más baja.
  const medio = ((alto * Math.cos(giro) + ancho * Math.sin(giro)) / 2) * crece;
  const [caeAlto, caeHondo] = [medio * Math.cos(vuelco), medio * Math.sin(vuelco)];
  const arriba = alto / 2 - (caeAlto * distancia) / (distancia + caeHondo);
  const abajo = alto / 2 - (caeAlto * distancia) / (distancia - caeHondo);
  const sube = (arriba + abajo) * (1 - HUECO_ABAJO) - arriba;
  return {
    inclina: inclina * levanta,
    gira: gira * levanta,
    distancia,
    sube: sube * levanta,
    crece: 1 + (crece - 1) * levanta,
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

/**
 * Dónde se ve un punto que está `z` píxeles por encima del plano cuando el papel está levantado del todo, desde la
 * esquina del plano sin transformar. Las alturas bajan con `levanta`: en la página todo es plano.
 */
export function crearProyeccion(camara: Camara): (x: number, y: number, z: number) => Proyectado {
  const { inclina, gira, distancia, sube, crece } = ajusteDe(camara);
  const [ox, oy] = [camara.ancho / 2, camara.alto / 2];
  const [senoZ, cosenoZ] = [Math.sin(gira * RADIANES), Math.cos(gira * RADIANES)];
  const [senoX, cosenoX] = [Math.sin(inclina * RADIANES), Math.cos(inclina * RADIANES)];
  return (x, y, altura) => {
    const z = altura * camara.levanta;
    const [px, py] = [(x - ox) * crece, (y - oy) * crece];
    const xGirado = px * cosenoZ - py * senoZ;
    const yGirado = px * senoZ + py * cosenoZ;
    const yInclinado = yGirado * cosenoX - z * senoX + sube;
    const zInclinado = yGirado * senoX + z * cosenoX;
    const escala = distancia / (distancia - zInclinado);
    return { x: ox + xGirado * escala, y: oy + yInclinado * escala, escala };
  };
}
