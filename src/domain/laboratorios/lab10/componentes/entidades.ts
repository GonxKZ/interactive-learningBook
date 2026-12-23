/**
 * Las entidades: un índice y la generación de quien lo ocupa.
 *
 * EnTT y Flecs llevan la misma lista, con las vivas delante y las muertas detrás. Destruir una la cambia por
 * la última viva y le sube la generación; crear otra coge la primera muerta. Por eso el índice que vuelve
 * antes es el último que se soltó. La generación, en cambio, es la de EnTT: Flecs la guarda en 16 bits y no
 * se salta ninguna.
 */

export interface Entidad {
  readonly indice: number;
  readonly generacion: number;
  /** Cuántas se habían creado cuando nació. No está en la memoria del programa: sirve para saber quién es quién. */
  readonly nacida: number;
}

export interface Entidades {
  readonly lista: readonly Entidad[];
  /** Las primeras de la lista están vivas. */
  readonly vivas: number;
  readonly creadas: number;
}

export const SIN_ENTIDADES: Entidades = { lista: [], vivas: 0, creadas: 0 };

/**
 * La generación siguiente con esos bits. EnTT se salta la que tiene todos los bits a uno, que la usa para
 * decir «nadie», y al acabarse vuelve a cero.
 */
export function siguienteGeneracion(generacion: number, bits: number): number {
  if (bits === 0) return 0;
  const todosUnos = 2 ** bits - 1;
  return generacion + 1 >= todosUnos ? 0 : generacion + 1;
}

export function crear({ lista, vivas, creadas }: Entidades): {
  readonly entidades: Entidades;
  readonly entidad: Entidad;
  readonly reciclada: boolean;
} {
  const libre = lista[vivas];
  const entidad = {
    indice: libre?.indice ?? lista.length,
    generacion: libre?.generacion ?? 0,
    nacida: creadas,
  };
  return {
    entidades: {
      lista: libre === undefined ? [...lista, entidad] : lista.with(vivas, entidad),
      vivas: vivas + 1,
      creadas: creadas + 1,
    },
    entidad,
    reciclada: libre !== undefined,
  };
}

/** La entidad viva que ocupa un índice, si hay alguna. */
export const vivaEn = ({ lista, vivas }: Entidades, indice: number): Entidad | undefined =>
  lista.slice(0, vivas).find((una) => una.indice === indice);

export const lasVivas = ({ lista, vivas }: Entidades): readonly Entidad[] => lista.slice(0, vivas);

export function destruir(entidades: Entidades, indice: number, bits: number): Entidades {
  const { lista, vivas } = entidades;
  const lugar = lista.findIndex((una) => una.indice === indice);
  const suya = lista[lugar];
  const ultima = lista[vivas - 1];
  if (suya === undefined || ultima === undefined || lugar >= vivas) return entidades;
  const muerta = { ...suya, generacion: siguienteGeneracion(suya.generacion, bits) };
  return { ...entidades, lista: lista.with(lugar, ultima).with(vivas - 1, muerta), vivas: vivas - 1 };
}
