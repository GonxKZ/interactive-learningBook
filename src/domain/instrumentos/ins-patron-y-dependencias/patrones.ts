/**
 * Los seis patrones de estructura del capítulo, cada uno con un trabajo del observatorio partido en trozos. Un trozo no puede
 * empezar hasta que han acabado los que necesita, y eso son las flechas.
 */
export const PATRONES = [
  'tareas',
  'franjas',
  'mitades',
  'saltos',
  'tuberia',
  'tuberia-ancha',
  'eventos',
] as const;
export type Patron = (typeof PATRONES)[number];

export interface Trabajo {
  readonly id: string;
  /** Lo que se lee en él: la foto, la franja o el trozo de la lista. */
  readonly dice: string;
  readonly hace: string;
  /** En momentos. */
  readonly dura: number;
  /** Los que tienen que haber acabado, por su sitio en la lista. Van siempre delante. */
  readonly necesita: readonly number[];
  /** Dónde se dibuja: la fila, desde arriba, y el centro, de cero a uno. */
  readonly fila: number;
  readonly x: number;
}
export type Grafo = readonly Trabajo[];

const enFila = (cuantos: number): readonly number[] => Array.from({ length: cuantos }, (_, i) => i);
const centro = (i: number, cuantos: number): number => (i + 0.5) / cuantos;

/* — Uno a uno ————————————————————————————————————————————————————————————————— */

/** Ocho fotos, y ninguna necesita nada de otra. */
const tareas: Grafo = enFila(8).map((i) => ({
  id: `foto-${i + 1}`,
  dice: String(i + 1),
  hace: `buscar en la foto ${i + 1}`,
  dura: 2,
  necesita: [],
  fila: 0,
  x: centro(i, 8),
}));

/** Una foto en ocho franjas y tres fases. Desde la segunda, cada franja lee también filas de las de al lado. */
const FASES = ['limpiar', 'suavizar', 'buscar'] as const;
const franjas: Grafo = FASES.flatMap((fase, fila) =>
  enFila(8).map((i) => ({
    id: `${fase}-${i + 1}`,
    dice: String(i + 1),
    hace: `${fase} la franja ${i + 1}`,
    dura: 1,
    necesita:
      fila === 0 ? [] : [i - 1, i, i + 1].filter((j) => j >= 0 && j < 8).map((j) => (fila - 1) * 8 + j),
    fila,
    x: centro(i, 8),
  })),
);

/** Ordenar una lista: se ordenan cuatro trozos y se mezclan de dos en dos. Mezclar el doble tarda el doble. */
const mitades: Grafo = [
  ...enFila(4).map((i) => ({
    id: `ordenar-${i + 1}`,
    dice: '1/4',
    hace: `ordenar el trozo ${i + 1}`,
    dura: 3,
    necesita: [],
    fila: 0,
    x: centro(i, 4),
  })),
  ...enFila(2).map((i) => ({
    id: `mezclar-${i + 1}`,
    dice: '1/2',
    hace: `mezclar dos trozos en ${i === 0 ? 'la primera mitad' : 'la segunda mitad'}`,
    dura: 2,
    necesita: [2 * i, 2 * i + 1],
    fila: 1,
    x: centro(i, 2),
  })),
  {
    id: 'mezclar-todo',
    dice: 'todo',
    hace: 'mezclar las dos mitades',
    dura: 4,
    necesita: [4, 5],
    fila: 2,
    x: 0.5,
  },
];

/**
 * Las fotos de `saltos.cpp`, en el orden de la noche. En el primer salto cada una pregunta a la siguiente, que no espera a
 * nadie. En el segundo, a la que está a dos, y en el tercero, a cuatro, con lo que hayan apuntado en el anterior.
 */
export const NOCHE = Array.from('BECADGHF');
const saltos: Grafo = enFila(3).flatMap((fila) =>
  NOCHE.map((foto, i) => ({
    id: `salto-${fila + 1}-${foto.toLowerCase()}`,
    dice: foto,
    hace: `el salto ${fila + 1} de la foto ${foto}`,
    dura: 1,
    necesita: fila === 0 ? [] : [i, i + 2 ** fila].filter((j) => j < 8).map((j) => (fila - 1) * 8 + j),
    fila,
    x: centro(i, 8),
  })),
);

/** Las seis fotos de `tuberia.py`. Leer y guardar van siempre de una en una. */
export const TARDA = { leer: 2, buscar: 6, guardar: 1 } as const;
const FOTOS = 6;
const tuberia = (variosBuscan: boolean): Grafo =>
  enFila(FOTOS).flatMap((foto) =>
    (['leer', 'buscar', 'guardar'] as const).map((etapa, fila) => {
      const suyo = foto * 3 + fila;
      const deUnaEnUna = !(variosBuscan && etapa === 'buscar');
      return {
        id: `${etapa}-${foto}`,
        dice: String(foto),
        hace: `${etapa} la foto ${foto}`,
        dura: TARDA[etapa],
        necesita: [...(foto > 0 && deUnaEnUna ? [suyo - 3] : []), ...(fila > 0 ? [suyo - 1] : [])],
        fila,
        x: centro(foto, FOTOS),
      };
    }),
  );

/** Un punto nuevo en una foto pone en marcha lo demás, y nadie lo sabía al empezar. */
const eventos: Grafo = [
  { id: 'foto', dice: 'A', hace: 'mirar la foto A', dura: 2, necesita: [], fila: 0, x: 0.2 },
  { id: 'otra', dice: 'B', hace: 'mirar la foto B', dura: 3, necesita: [], fila: 0, x: 0.7 },
  {
    id: 'repetir',
    dice: 'A2',
    hace: 'repetir la A, porque hay un punto nuevo',
    dura: 3,
    necesita: [0],
    fila: 1,
    x: 0.1,
  },
  { id: 'avisar', dice: 'av', hace: 'avisar a otro telescopio', dura: 1, necesita: [0], fila: 1, x: 0.4 },
  {
    id: 'lejos',
    dice: 'T',
    hace: 'mirar la foto del otro telescopio',
    dura: 4,
    necesita: [3],
    fila: 2,
    x: 0.4,
  },
  { id: 'medir', dice: 'm', hace: 'medir lo que brilla la B', dura: 1, necesita: [1], fila: 1, x: 0.7 },
  {
    id: 'juntar',
    dice: '+',
    hace: 'comparar las tres fotos del punto',
    dura: 2,
    necesita: [2, 4],
    fila: 3,
    x: 0.25,
  },
  { id: 'apuntar', dice: 'ap', hace: 'apuntar la B en el catálogo', dura: 1, necesita: [5], fila: 2, x: 0.7 },
];

export const GRAFOS: Readonly<Record<Patron, Grafo>> = {
  tareas,
  franjas,
  mitades,
  saltos,
  tuberia: tuberia(false),
  'tuberia-ancha': tuberia(true),
  eventos,
};

/* — Repartirlo —————————————————————————————————————————————————————————————————— */

export const HILOS_COMO_MUCHO = 8;

/** Lo que hace un hilo, desde qué momento y hasta cuál, sin contar el último. */
export interface Turno {
  readonly trabajo: number;
  readonly hilo: number;
  readonly desde: number;
  readonly hasta: number;
}

/** Cada hilo que queda libre coge el primero de la lista que ya tenga todo lo que necesita. */
export function repartir(grafo: Grafo, hilos: number): readonly Turno[] {
  const turnos: Turno[] = [];
  /** En qué momento acaba cada trabajo de los que ya tienen hilo, y cuándo queda libre cada hilo. */
  const acaba = new Map<number, number>();
  const libre = Array.from({ length: hilos }, () => 0);
  const listo = (trabajo: number, momento: number): boolean =>
    (acaba.get(trabajo) ?? Number.POSITIVE_INFINITY) <= momento;
  for (let momento = 0; turnos.length < grafo.length; momento += 1)
    libre.forEach((desdeCuando, hilo) => {
      if (desdeCuando > momento) return;
      const trabajo = grafo.findIndex(
        ({ necesita }, i) => !acaba.has(i) && necesita.every((antes) => listo(antes, momento)),
      );
      const suyo = grafo[trabajo];
      if (suyo === undefined) return;
      const hasta = momento + suyo.dura;
      turnos.push({ trabajo, hilo, desde: momento, hasta });
      acaba.set(trabajo, hasta);
      libre[hilo] = hasta;
    });
  return turnos;
}
const finalDe = (turnos: readonly Turno[]): number => Math.max(...turnos.map(({ hasta }) => hasta));

/** Los repartos de cada patrón, con uno, dos… y hasta ocho hilos. Son siempre los mismos y se miran en cada paso. */
const conCadaCuantos = (grafo: Grafo): readonly (readonly Turno[])[] =>
  enFila(HILOS_COMO_MUCHO).map((antes) => repartir(grafo, antes + 1));
const REPARTOS: Readonly<Record<Patron, readonly (readonly Turno[])[]>> = {
  tareas: conCadaCuantos(GRAFOS.tareas),
  franjas: conCadaCuantos(GRAFOS.franjas),
  mitades: conCadaCuantos(GRAFOS.mitades),
  saltos: conCadaCuantos(GRAFOS.saltos),
  tuberia: conCadaCuantos(GRAFOS.tuberia),
  'tuberia-ancha': conCadaCuantos(GRAFOS['tuberia-ancha']),
  eventos: conCadaCuantos(GRAFOS.eventos),
};
export const repartoDe = (patron: Patron, hilos: number): readonly Turno[] =>
  REPARTOS[patron][hilos - 1] ?? [];
export const acabaEn = (patron: Patron, hilos: number): number => finalDe(repartoDe(patron, hilos));

/** Todo el trabajo que hay, que es lo que tardaría un solo hilo. */
export const todoElTrabajo = (grafo: Grafo): number => grafo.reduce((suma, { dura }) => suma + dura, 0);
/** Contar de una en una las que quedan detrás son siete sumas. Saltando, ocho en cada vuelta. */
export const unoSolo = (patron: Patron): number =>
  patron === 'saltos' ? NOCHE.length - 1 : todoElTrabajo(GRAFOS[patron]);

/** La cadena de trabajos que se esperan unos a otros y más tarda, del primero al último. De ahí no se baja. */
export function laCadena(grafo: Grafo): { readonly trabajos: readonly number[]; readonly dura: number } {
  const cadenas: { trabajos: readonly number[]; dura: number }[] = [];
  grafo.forEach(({ necesita, dura }, i) => {
    const antes = necesita
      .map((uno) => cadenas[uno] ?? { trabajos: [], dura: 0 })
      .reduce<{ trabajos: readonly number[]; dura: number }>(
        (mayor, una) => (una.dura > mayor.dura ? una : mayor),
        { trabajos: [], dura: 0 },
      );
    cadenas.push({ trabajos: [...antes.trabajos, i], dura: antes.dura + dura });
  });
  return cadenas.reduce((mayor, una) => (una.dura > mayor.dura ? una : mayor), { trabajos: [], dura: 0 });
}
