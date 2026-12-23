/**
 * Bloques de texto junto a los puntos de los que hablan.
 *
 * Cada bloque quiere empezar a cierta altura, la de su punto en el mapa, pero no puede pisar al anterior.
 * Se busca el reparto que menos se aparta de lo que quiere cada uno (la suma de los cuadrados de las
 * distancias), sin cambiar el orden. Es una regresión isótona: los bloques que chocan forman un grupo, y el
 * grupo se coloca en la media de lo que quieren los suyos.
 */
export interface Bloque {
  /** Dónde querría empezar. */
  readonly deseado: number;
  readonly alto: number;
}

interface Grupo {
  suma: number;
  cuantos: number;
}

/**
 * Dónde empieza cada bloque, en el orden en que llegan, con al menos `separacion` entre uno y el siguiente
 * y todos entre 0 y `alto`. Si no caben, empiezan en 0, seguidos, y se salen por abajo.
 */
export function alinear(bloques: readonly Bloque[], separacion: number, alto: number): readonly number[] {
  // Lo que ocupan los anteriores. Restándolo, «no pisarse» pasa a ser «no ir hacia atrás».
  const ocupado: number[] = [];
  let total = 0;
  for (const bloque of bloques) {
    ocupado.push(total);
    total += bloque.alto + separacion;
  }
  const holgura = Math.max(0, alto - (total - separacion));

  const media = ({ suma, cuantos }: Grupo): number => suma / cuantos;
  const grupos: Grupo[] = [];
  bloques.forEach(({ deseado }, k) => {
    let nuevo: Grupo = { suma: deseado - (ocupado[k] ?? 0), cuantos: 1 };
    for (let previo = grupos.at(-1); previo !== undefined && media(previo) > media(nuevo);) {
      grupos.pop();
      nuevo = { suma: previo.suma + nuevo.suma, cuantos: previo.cuantos + nuevo.cuantos };
      previo = grupos.at(-1);
    }
    grupos.push(nuevo);
  });

  const holguras = grupos.flatMap((grupo) =>
    Array.from({ length: grupo.cuantos }, () => Math.max(0, Math.min(holgura, media(grupo)))),
  );
  return holguras.map((suya, k) => suya + (ocupado[k] ?? 0));
}
