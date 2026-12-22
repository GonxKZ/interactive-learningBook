/**
 * Decisores de la parada que existen de verdad, los programas sobre los que opinan y el que lleva la
 * contraria a cada uno. Aquí se cuentan los pasos de todos, también los que gasta un decisor en
 * contestar, así que lo que hace la contraria no se da por sabido: se ejecuta.
 */
export type Decisor =
  | { readonly tipo: 'siempre-si' }
  | { readonly tipo: 'siempre-no' }
  /** Ejecuta el programa ese número de pasos. Si no se ha parado, contesta que no. */
  | { readonly tipo: 'limite'; readonly pasos: number }
  /** Ejecuta el programa hasta que se para o hasta que se repite un estado. No tiene límite. */
  | { readonly tipo: 'repeticion' };

export type Programa =
  /** Cuenta hasta un número y se para. */
  | { readonly tipo: 'cuenta'; readonly hasta: number }
  | { readonly tipo: 'da-vueltas' }
  /** Cuenta y no se para nunca. Su estado no se repite, porque el número es siempre otro. */
  | { readonly tipo: 'cuenta-sin-fin' }
  /** Le pregunta al decisor por sí misma y hace lo contrario de lo que conteste. */
  | { readonly tipo: 'contraria'; readonly de: Decisor };

export const contrariaDe = (de: Decisor): Programa => ({ tipo: 'contraria', de });

export type Resultado =
  | { readonly tipo: 'se-para'; readonly pasos: number }
  /** Se han gastado los pasos. `repite` dice si se sabe que ha vuelto a un estado anterior. */
  | { readonly tipo: 'sigue'; readonly repite: boolean };

export interface Respuesta {
  readonly respuesta: 'se-para' | 'no-se-para';
  readonly pasos: number;
}

/** Los pasos que se le dejan a un programa o a un decisor antes de dejar de esperarlo. */
export const PACIENCIA = 1_000_000;

const SIGUE: Resultado = { tipo: 'sigue', repite: false };
const DA_VUELTAS: Resultado = { tipo: 'sigue', repite: true };

/** Lo que contesta un decisor cuando ya se sabe lo que verá al ejecutar el programa. */
function responder(decisor: Decisor, ver: (pasos: number) => Resultado, quedan: number): Respuesta | null {
  if (quedan <= 0) return null;
  if (decisor.tipo === 'siempre-si') return { respuesta: 'se-para', pasos: 1 };
  if (decisor.tipo === 'siempre-no') return { respuesta: 'no-se-para', pasos: 1 };

  const limite = decisor.tipo === 'limite' ? decisor.pasos : Number.POSITIVE_INFINITY;
  const visto = ver(Math.min(quedan, limite));
  if (visto.tipo === 'se-para') return { respuesta: 'se-para', pasos: visto.pasos };
  if (decisor.tipo === 'limite') return quedan < limite ? null : { respuesta: 'no-se-para', pasos: limite };
  // Vuelve al mismo estado en el segundo paso, y ahí se entera.
  return visto.repite && quedan >= 2 ? { respuesta: 'no-se-para', pasos: 2 } : null;
}

/** Lo que hace la contraria después de oír la respuesta, con los pasos que le quedaban al preguntar. */
function llevarLaContraria(oida: Respuesta | null, quedan: number): Resultado {
  if (oida === null) return SIGUE;
  if (oida.respuesta === 'se-para') return quedan > oida.pasos ? DA_VUELTAS : SIGUE;
  const pasos = 1 + oida.pasos + 1;
  return pasos <= quedan + 1 ? { tipo: 'se-para', pasos } : SIGUE;
}

/**
 * La contraria pregunta por sí misma, y el decisor la ejecuta con un paso menos, y dentro de esa
 * ejecución vuelve a preguntar. En lugar de bajar por ahí se sube: con 0 pasos no hace nada, y lo que
 * hace con `n` se calcula con lo que hacía con menos.
 */
function ejecutarContraria(de: Decisor, quedan: number): Resultado {
  const tope = de.tipo === 'limite' ? Math.min(quedan, de.pasos) : quedan;
  let conMenos = SIGUE;
  for (let pasos = 1; pasos <= tope; pasos += 1) {
    const anterior = conMenos;
    conMenos = llevarLaContraria(
      responder(de, () => anterior, pasos - 1),
      pasos - 1,
    );
    // Si ya se ha decidido, con más pasos hará lo mismo.
    if (conMenos !== SIGUE) return conMenos;
  }
  if (tope === quedan) return conMenos;
  return llevarLaContraria(
    responder(de, () => conMenos, quedan - 1),
    quedan - 1,
  );
}

/** Ejecuta un programa hasta que se para o hasta que se gastan los pasos. */
export function ejecutar(programa: Programa, quedan: number): Resultado {
  switch (programa.tipo) {
    case 'cuenta': {
      const pasos = programa.hasta + 1;
      return pasos <= quedan ? { tipo: 'se-para', pasos } : SIGUE;
    }
    case 'da-vueltas':
      return quedan >= 2 ? DA_VUELTAS : SIGUE;
    case 'cuenta-sin-fin':
      return SIGUE;
    case 'contraria':
      return ejecutarContraria(programa.de, quedan);
  }
}

/** Lo que contesta el decisor, o `null` si se gastan los pasos sin que conteste. */
export const decidir = (decisor: Decisor, programa: Programa, quedan: number): Respuesta | null =>
  responder(decisor, (pasos) => ejecutar(programa, pasos), quedan);

export interface Juicio {
  readonly respuesta: Respuesta | null;
  readonly deVerdad: Resultado;
  readonly veredicto: 'acierta' | 'falla' | 'no-contesta';
}

/** Compara lo que dice el decisor con lo que hace el programa, al que se espera el doble que a él. */
export function juzgar(decisor: Decisor, programa: Programa, paciencia = PACIENCIA): Juicio {
  const respuesta = decidir(decisor, programa, paciencia);
  const deVerdad = ejecutar(programa, 2 * paciencia);
  const veredicto =
    respuesta === null
      ? 'no-contesta'
      : (respuesta.respuesta === 'se-para') === (deVerdad.tipo === 'se-para')
        ? 'acierta'
        : 'falla';
  return { respuesta, deVerdad, veredicto };
}
