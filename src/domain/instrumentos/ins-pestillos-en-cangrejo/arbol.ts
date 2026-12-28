/** Un árbol B+ con las páginas en una lista, y los tres pasos de partir una: crear la nueva, recortar la vieja y avisar. */
export interface Pagina {
  readonly id: string;
  readonly claves: readonly number[];
  /** Uno más que claves, o `null` si es una hoja. */
  readonly hijos: readonly string[] | null;
  /** Hasta qué clave llega, sin contarla, y cuál es la de su derecha. */
  readonly hasta: number;
  readonly derecha: string | null;
}

export interface Arbol {
  readonly caben: number;
  readonly paginas: readonly Pagina[];
}

export const RAIZ = 'raíz';

export function paginaDe({ paginas }: Arbol, id: string): Pagina {
  const pagina = paginas.find((una) => una.id === id);
  if (pagina === undefined) throw new RangeError(`No hay ninguna página ${id}`);
  return pagina;
}

const conPagina = (arbol: Arbol, id: string, cambios: Partial<Pagina>): Arbol => ({
  ...arbol,
  paginas: arbol.paginas.map((una) => (una.id === id ? { ...una, ...cambios } : una)),
});

export const esHoja = ({ hijos }: Pagina): boolean => hijos === null;
/** Si le cabe otra clave. Lo que se parta debajo no llega más arriba. */
export const esSegura = ({ caben }: Arbol, { claves }: Pagina): boolean => claves.length < caben;

/** Por cuál de sus hijos se va a una clave. */
export function hijoPara({ claves, hijos }: Pagina, clave: number): string {
  const lugar = claves.filter((una) => una <= clave).length;
  const hijo = hijos?.[lugar];
  if (hijo === undefined) throw new RangeError('Una hoja no tiene hijos');
  return hijo;
}

/** De la raíz a la hoja en la que cae una clave. */
export function caminoA(arbol: Arbol, clave: number): readonly string[] {
  const camino = [RAIZ];
  for (let pagina = paginaDe(arbol, RAIZ); !esHoja(pagina);) {
    const hijo = hijoPara(pagina, clave);
    camino.push(hijo);
    pagina = paginaDe(arbol, hijo);
  }
  return camino;
}

const enOrden = (claves: readonly number[]): readonly number[] => claves.toSorted((a, b) => a - b);

export const meter = (arbol: Arbol, id: string, clave: number): Arbol =>
  conPagina(arbol, id, { claves: enOrden([...paginaDe(arbol, id).claves, clave]) });

/** La letra que le toca a la siguiente página: detrás de la B, la C. */
export function letraNueva({ paginas }: Arbol): string {
  const letras = paginas.map(({ id }) => id).filter((id) => id !== RAIZ);
  return String.fromCharCode(Math.max(...letras.map((letra) => letra.charCodeAt(0))) + 1);
}

/** Lo que se queda y lo que se va al partirla, y la clave que las separa. A un nodo se le quita, y en una hoja se queda. */
export function mitades(arbol: Arbol, id: string, clave: number | null) {
  const { claves, hijos } = paginaDe(arbol, id);
  const todas = clave === null ? claves : enOrden([...claves, clave]);
  const medio = Math.floor(arbol.caben / 2);
  const separa = todas[medio] ?? 0;
  return {
    separa,
    seQueda: { claves: todas.slice(0, medio), hijos: hijos?.slice(0, medio + 1) ?? null },
    seVa: {
      claves: todas.slice(hijos === null ? medio : medio + 1),
      hijos: hijos?.slice(medio + 1) ?? null,
    },
  };
}

/** Pone la mitad de la derecha en una página nueva, enlazada detrás de la vieja. Todavía nadie llega a ella desde arriba. */
export function crear(arbol: Arbol, id: string, clave: number | null): Arbol {
  const vieja = paginaDe(arbol, id);
  const nueva = letraNueva(arbol);
  const { seVa } = mitades(arbol, id, clave);
  return {
    ...conPagina(arbol, id, { derecha: nueva }),
    paginas: [
      ...conPagina(arbol, id, { derecha: nueva }).paginas,
      { id: nueva, ...seVa, hasta: vieja.hasta, derecha: vieja.derecha },
    ],
  };
}

export function recortar(arbol: Arbol, id: string, clave: number | null): Arbol {
  const { separa, seQueda } = mitades(arbol, id, clave);
  return conPagina(arbol, id, { ...seQueda, hasta: separa });
}

/** Apunta en la de arriba la clave que separa y la página nueva. Puede quedarse con una de más. */
export function avisar(arbol: Arbol, arriba: string, separa: number, nueva: string): Arbol {
  const { claves, hijos } = paginaDe(arbol, arriba);
  const lugar = claves.filter((una) => una <= separa).length;
  return conPagina(arbol, arriba, {
    claves: claves.toSpliced(lugar, 0, separa),
    hijos: (hijos ?? []).toSpliced(lugar + 1, 0, nueva),
  });
}

/** Los pisos, de arriba abajo, cada uno en el orden de sus claves. */
export function pisos(arbol: Arbol): readonly (readonly string[])[] {
  const salen: (readonly string[])[] = [];
  for (let piso: readonly string[] = [RAIZ]; piso.length > 0;) {
    salen.push(piso);
    piso = piso.flatMap((id) => paginaDe(arbol, id).hijos ?? []);
  }
  return salen;
}
