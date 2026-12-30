const COLGADA = Symbol('no ha contestado');
const VECES = 2;

/**
 * Hace algo en una página recién abierta y la cierra al acabar. Si pasa el plazo sin que conteste, la cierra y empieza de
 * nuevo en otra.
 *
 * Una de cada muchas miles, Chrome deja de contestar a una página, y la prueba se quedaba esperando veinte minutos hasta
 * caducar. Lo que se ha llegado a medir no se repite nunca, tampoco si trae errores, así que esto no tapa ningún defecto. Y
 * si es la página la que se queda dando vueltas, lo hará también en la segunda y saldrá.
 */
export async function conPlazo<P extends { close: () => Promise<void> }, T>(
  plazo: number,
  abrir: () => Promise<P>,
  hacer: (pagina: P) => Promise<T>,
): Promise<T> {
  for (let vez = 1; vez <= VECES; vez += 1) {
    const pagina = await abrir();
    let reloj: ReturnType<typeof setTimeout> | undefined;
    const agotado = new Promise<typeof COLGADA>((ya) => {
      reloj = setTimeout(() => {
        ya(COLGADA);
      }, plazo);
    });
    try {
      // Lo que pierde la carrera falla luego, al cerrarse su página, y ese fallo no es de nadie.
      const hecho = await Promise.race([hacer(pagina), agotado]);
      if (hecho !== COLGADA) return hecho;
    } finally {
      clearTimeout(reloj);
      await pagina.close();
    }
  }
  throw new Error(`Chrome no ha contestado en ${String(plazo / 1000)} s, dos veces seguidas.`);
}
