/**
 * Funciones que recuerdan lo que ya han calculado. Solo sirven para las que dan siempre lo mismo con lo
 * mismo: el resultado no cambia, solo tarda menos.
 */

/** Recuerda lo último que ha dado `calcular`, hasta `cuantos` resultados. `claveDe` distingue las preguntas. */
export function recordar<Pregunta extends readonly unknown[], Respuesta extends object | string>(
  claveDe: (...pregunta: Pregunta) => string,
  calcular: (...pregunta: Pregunta) => Respuesta,
  cuantos = 256,
): (...pregunta: Pregunta) => Respuesta {
  const sabidas = new Map<string, Respuesta>();
  return (...pregunta) => {
    const clave = claveDe(...pregunta);
    const sabida = sabidas.get(clave);
    if (sabida !== undefined) return sabida;
    const nueva = calcular(...pregunta);
    const [masVieja] = sabidas.keys();
    if (sabidas.size >= cuantos && masVieja !== undefined) sabidas.delete(masVieja);
    sabidas.set(clave, nueva);
    return nueva;
  };
}

/** Lo que se saca de un objeto que no cambia, calculado una sola vez por objeto. */
export function unaVezPorObjeto<Objeto extends object, Respuesta extends object>(
  calcular: (objeto: Objeto) => Respuesta,
): (objeto: Objeto) => Respuesta {
  const sabidas = new WeakMap<Objeto, Respuesta>();
  return (objeto) => {
    const sabida = sabidas.get(objeto) ?? calcular(objeto);
    sabidas.set(objeto, sabida);
    return sabida;
  };
}
