/** Dónde está cada paño de una tira plegada en acordeón, mientras se abre. */
export interface Pano {
  /** Cuánto se aparta de su sitio en la página, en píxeles, hacia abajo y hacia el lector. */
  readonly y: number;
  readonly z: number;
  /** Giro alrededor de su borde de arriba, en grados. */
  readonly giro: number;
  /** Cuánta luz le llega, de 0 a 1: viene de arriba, así que se apagan los paños que miran hacia abajo. */
  readonly luz: number;
}

const EN_SOMBRA = 0.18;

/** `angulo` va de 90, plegada, a 0, abierta. Los paños salen y vuelven: uno hacia el lector, otro hacia la página. */
export function desplegar(altos: readonly number[], angulo: number): readonly Pano[] {
  const [plano, saliente] = [Math.cos((angulo * Math.PI) / 180), Math.sin((angulo * Math.PI) / 180)];
  let [y, z] = [0, 0];
  return altos.map((alto, i) => {
    const sentido = i % 2 === 0 ? 1 : -1;
    const pano = { y, z, giro: sentido * angulo, luz: sentido === 1 ? 1 : 1 - EN_SOMBRA * saliente };
    y += alto * (plano - 1);
    z += sentido * alto * saliente;
    return pano;
  });
}
