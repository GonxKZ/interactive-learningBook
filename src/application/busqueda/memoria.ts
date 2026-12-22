/**
 * Recuerda lo último que se calculó. Al escribir, cada pulsación repite todas las palabras de la consulta
 * menos la última: con esto solo se vuelve a mirar en el vocabulario la que cambia.
 */
export function conMemoria<Valor>(
  calcular: (clave: string) => Valor,
  maximo: number,
): (clave: string) => Valor {
  // De la que hace más que no se pide a la más reciente: un `Map` conserva el orden en que se añade.
  const recordados = new Map<string, Valor>();
  return (clave) => {
    const valor = recordados.get(clave) ?? calcular(clave);
    recordados.delete(clave);
    recordados.set(clave, valor);
    for (const vieja of recordados.keys()) {
      if (recordados.size <= maximo) break;
      recordados.delete(vieja);
    }
    return valor;
  };
}
