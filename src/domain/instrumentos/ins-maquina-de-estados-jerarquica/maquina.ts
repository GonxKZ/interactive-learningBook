/** Una máquina de estados jerárquica escrita: qué estados hay, cuál contiene a cuál y qué hace cada uno con cada evento. */

export interface EstadoEscrito {
  readonly id: string;
  readonly nombre: string;
  /** El estado que lo contiene, o `null` si es de los de fuera. */
  readonly madre: string | null;
  /** Por cuál de los de dentro se empieza al llegar a él. */
  readonly inicial: string | null;
}

export interface Transicion {
  readonly desde: string;
  readonly evento: string;
  readonly hacia: string;
}

export interface Maquina {
  readonly inicial: string;
  readonly estados: readonly EstadoEscrito[];
  readonly transiciones: readonly Transicion[];
}

export const estadoDe = ({ estados }: Maquina, id: string): EstadoEscrito | undefined =>
  estados.find((estado) => estado.id === id);

export const nombreDe = (maquina: Maquina, id: string): string => estadoDe(maquina, id)?.nombre ?? id;

/** El estado y todos los que lo contienen, de dentro afuera. Si el lector ha hecho un círculo, se corta. */
export function linaje(maquina: Maquina, id: string): readonly string[] {
  const vistos: string[] = [];
  let estado = estadoDe(maquina, id);
  while (estado !== undefined && !vistos.includes(estado.id)) {
    vistos.push(estado.id);
    estado = estado.madre === null ? undefined : estadoDe(maquina, estado.madre);
  }
  return vistos;
}

export const esHoja = ({ estados }: Maquina, id: string): boolean =>
  !estados.some(({ madre }) => madre === id);

/** Los que se atraviesan desde `id` hasta la hoja en la que se acaba, siguiendo el inicial de cada uno. */
export function bajada(maquina: Maquina, id: string): readonly string[] {
  const camino: string[] = [];
  let estado = estadoDe(maquina, id);
  while (estado !== undefined && !camino.includes(estado.id)) {
    camino.push(estado.id);
    const { inicial } = estado;
    estado = inicial === null ? undefined : estadoDe(maquina, inicial);
  }
  return camino;
}

export const transicionDe = (
  { transiciones }: Maquina,
  desde: string,
  evento: string,
): Transicion | undefined => transiciones.find((una) => una.desde === desde && una.evento === evento);

export interface Cambio {
  /** De dentro afuera, en el orden en que se sale. */
  readonly salen: readonly string[];
  /** De fuera adentro, en el orden en que se entra. */
  readonly entran: readonly string[];
}

/** De qué estados se sale y en cuáles se entra al ir de la hoja `desde` a `hacia`. */
export function cambio(maquina: Maquina, desde: string, hacia: string): Cambio {
  const antes = linaje(maquina, desde);
  const despues = [...linaje(maquina, hacia)].reverse();
  const dentro = bajada(maquina, hacia).slice(1);
  return {
    salen: antes.filter((id) => !despues.includes(id)),
    entran: [...despues.filter((id) => !antes.includes(id)), ...dentro],
  };
}

export const eventosDe = ({ transiciones }: Maquina): readonly string[] => [
  ...new Set(transiciones.map(({ evento }) => evento)),
];

/** La misma máquina sin estados que contengan a otros: cada hoja escribe lo que antes le resolvía quien la contenía. */
export function aplanar(maquina: Maquina): Maquina {
  const hojas = maquina.estados.filter(({ id }) => esHoja(maquina, id));
  const hojaDe = (id: string): string => bajada(maquina, id).at(-1) ?? id;
  const transiciones = hojas.flatMap(({ id }) =>
    eventosDe(maquina).flatMap((evento): readonly Transicion[] => {
      const trata = linaje(maquina, id)
        .map((quien) => transicionDe(maquina, quien, evento))
        .find((una) => una !== undefined);
      return trata === undefined ? [] : [{ desde: id, evento, hacia: hojaDe(trata.hacia) }];
    }),
  );
  return {
    inicial: hojaDe(maquina.inicial),
    estados: hojas.map((hoja) => ({ ...hoja, madre: null, inicial: null })),
    transiciones,
  };
}
