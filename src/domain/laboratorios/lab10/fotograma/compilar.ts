/**
 * Lo que hace un grafo del fotograma antes de mandar nada a la tarjeta: ver quién usa lo de quién, quitar
 * lo que nadie mira, repartir la memoria y decidir quién tiene que esperar a quién.
 */
import { FICHA, paginasDe, pase, RECURSOS } from './grafo.ts';
import type { Efecto, IdPase, IdRecurso, Pase } from './grafo.ts';

/** Cómo se reparte la memoria entre los recursos del fotograma. */
export type Reparto =
  /** Cada uno, la suya. */
  | 'sin-compartir'
  /** Al llegar un pase se busca el primer hueco que valga, y al acabar el último uso se devuelve. */
  | 'segun-llegan'
  /** Se conoce el fotograma entero: se colocan antes los grandes. */
  | 'grandes-primero';

/** Lo que escribe un pase en un recurso. Si otro lo vuelve a escribir, es otra versión. */
export interface Version {
  readonly recurso: IdRecurso;
  readonly numero: number;
  /** `null` si viene del fotograma anterior. */
  readonly escritor: IdPase | null;
  readonly lectores: readonly IdPase[];
}

/** Las versiones de cada recurso, en el orden en que se escriben. */
export function versiones(pases: readonly Pase[]): readonly Version[] {
  const lista: { recurso: IdRecurso; numero: number; escritor: IdPase | null; lectores: IdPase[] }[] = [];
  const ultima = (recurso: IdRecurso) => lista.findLast((una) => una.recurso === recurso);
  for (const { id, lee, escribe } of pases) {
    for (const recurso of lee) {
      let suya = ultima(recurso);
      if (suya === undefined) {
        suya = { recurso, numero: 0, escritor: null, lectores: [] };
        lista.push(suya);
      }
      suya.lectores.push(id);
    }
    for (const recurso of escribe) {
      lista.push({ recurso, numero: (ultima(recurso)?.numero ?? 0) + 1, escritor: id, lectores: [] });
    }
  }
  return lista;
}

export interface Descarte {
  readonly pase: IdPase;
  /** Lo que escribía y nadie va a leer. */
  readonly enBalde: readonly IdRecurso[];
}

/**
 * Los pases que sobran, en el orden en que se descubre: el recuento de la diapositiva 26 de O'Donnell.
 *
 * Cada pase cuenta lo que escribe y cada versión, quién la lee. La que llega a cero arrastra a su pase, y
 * el pase que llega a cero suelta lo que leía. Lo que sale por la pantalla y lo que se guarda para el
 * fotograma siguiente cuentan como leídos.
 */
export function descartar(pases: readonly Pase[]): readonly Descarte[] {
  const todas = versiones(pases);
  const lectores = new Map(todas.map((una) => [una, una.lectores.length]));
  const seGuarda = (una: Version): boolean =>
    FICHA[una.recurso].vida === 'sobrevive' &&
    todas.findLast(({ recurso }) => recurso === una.recurso) === una;
  const escritas = new Map(pases.map(({ id, escribe }) => [id, escribe.length]));
  const pila = todas.filter((una) => una.lectores.length === 0 && !seGuarda(una));
  const descartes: Descarte[] = [];
  for (let una = pila.pop(); una !== undefined; una = pila.pop()) {
    const { escritor } = una;
    if (escritor === null) continue;
    const quedan = (escritas.get(escritor) ?? 0) - 1;
    escritas.set(escritor, quedan);
    if (quedan > 0) continue;
    descartes.push({
      pase: escritor,
      enBalde: todas.filter((otra) => otra.escritor === escritor).map(({ recurso }) => recurso),
    });
    for (const leida of todas) {
      if (!leida.lectores.includes(escritor)) continue;
      const restan = (lectores.get(leida) ?? 0) - 1;
      lectores.set(leida, restan);
      if (restan === 0 && !seGuarda(leida)) pila.push(leida);
    }
  }
  return descartes;
}

/** Cuándo y dónde está un recurso: de qué pase a qué pase, y en qué páginas. */
export interface Estancia {
  readonly recurso: IdRecurso;
  /** Posiciones en el fotograma ya compilado, la primera y la última que lo usan. */
  readonly desde: number;
  readonly hasta: number;
  readonly pagina: number;
  readonly paginas: number;
}

const coinciden = (
  una: Pick<Estancia, 'desde' | 'hasta'>,
  otra: Pick<Estancia, 'desde' | 'hasta'>,
): boolean => una.desde <= otra.hasta && otra.desde <= una.hasta;

const seSolapan = (
  una: Pick<Estancia, 'pagina' | 'paginas'>,
  otra: Pick<Estancia, 'pagina' | 'paginas'>,
): boolean => una.pagina < otra.pagina + otra.paginas && otra.pagina < una.pagina + una.paginas;

export const chocan = (una: Estancia, otra: Estancia): boolean =>
  coinciden(una, otra) && seSolapan(una, otra);

/** Primer sitio en el que cabe sin pisar a nadie que esté vivo a la vez. */
function primerHueco(colocadas: readonly Estancia[], nueva: Omit<Estancia, 'pagina'>): number {
  const candidatos = [0, ...colocadas.map(({ pagina, paginas }) => pagina + paginas)].toSorted(
    (a, b) => a - b,
  );
  return candidatos.find((pagina) => colocadas.every((otra) => !chocan({ ...nueva, pagina }, otra))) ?? 0;
}

export function colocar(pedidas: readonly Omit<Estancia, 'pagina'>[], reparto: Reparto): readonly Estancia[] {
  const porTurno = pedidas.toSorted((a, b) => a.desde - b.desde);
  if (reparto === 'sin-compartir') {
    let pagina = 0;
    return porTurno.map((una) => {
      const suya = { ...una, pagina };
      pagina += una.paginas;
      return suya;
    });
  }
  const orden = reparto === 'segun-llegan' ? porTurno : porTurno.toSorted((a, b) => b.paginas - a.paginas);
  const colocadas: Estancia[] = [];
  for (const una of orden) colocadas.push({ ...una, pagina: primerHueco(colocadas, una) });
  return colocadas.toSorted((a, b) => a.desde - b.desde);
}

/** Alguien que tiene que esperar a otro, y por qué. */
export interface Barrera {
  readonly id: string;
  readonly espera: IdPase;
  readonly a: IdPase;
  readonly recurso: IdRecurso;
  /** `leer`: va a leer lo que el otro escribe. `reescribir`: el otro todavía lo está leyendo. `sitio`: usa su misma memoria. */
  readonly motivo: 'leer' | 'reescribir' | 'sitio';
}

function barreras(pases: readonly Pase[], estancias: readonly Estancia[]): readonly Barrera[] {
  const todas = versiones(pases);
  const lista: Barrera[] = [];
  const poner = (una: Omit<Barrera, 'id'>): void => {
    const id = `${una.a}/${una.espera}/${una.recurso}`;
    if (una.a !== una.espera && !lista.some((otra) => otra.id === id)) lista.push({ ...una, id });
  };
  pases.forEach(({ id, escribe }, turno) => {
    for (const { recurso, escritor, lectores } of todas) {
      if (escritor !== null && lectores.includes(id))
        poner({ espera: id, a: escritor, recurso, motivo: 'leer' });
    }
    for (const recurso of escribe) {
      const suyas = todas.filter((una) => una.recurso === recurso);
      const previa = suyas[suyas.findIndex(({ escritor }) => escritor === id) - 1];
      // Si nadie leyó lo de antes, hay que esperar al menos a que acabe quien lo escribía.
      const antes = previa?.lectores.length === 0 ? [previa.escritor] : (previa?.lectores ?? []);
      for (const uno of antes) if (uno !== null) poner({ espera: id, a: uno, recurso, motivo: 'reescribir' });
    }
    for (const nueva of estancias.filter(({ desde }) => desde === turno)) {
      for (const vieja of estancias.filter((otra) => otra.hasta < turno && seSolapan(otra, nueva))) {
        const ultimos = pases
          .slice(vieja.desde, vieja.hasta + 1)
          .filter(({ lee, escribe: suyos }) => [...lee, ...suyos].includes(vieja.recurso));
        for (const { id: ultimo } of ultimos)
          poner({ espera: id, a: ultimo, recurso: nueva.recurso, motivo: 'sitio' });
      }
    }
  });
  return lista;
}

export interface Peticion {
  readonly orden: readonly IdPase[];
  readonly efectos: readonly Efecto[];
  readonly reparto: Reparto;
  /** Si se ha olvidado decir que la historia sobrevive, se trata como cualquier otro recurso. */
  readonly historiaOlvidada: boolean;
}

export interface Plan {
  readonly declarados: readonly Pase[];
  readonly descartes: readonly Descarte[];
  /** Los que se ejecutan. */
  readonly pases: readonly Pase[];
  /** Los recursos que comparten la memoria del fotograma. */
  readonly estancias: readonly Estancia[];
  /** Las páginas de lo que tiene memoria propia todo el rato. */
  readonly aparte: number;
  readonly barreras: readonly Barrera[];
  /** Páginas que hay que tener para que quepa todo. */
  readonly pico: number;
  /** Páginas de lo que está vivo en el peor momento: por debajo de esto no se puede bajar. */
  readonly minimo: number;
  /** Páginas si cada recurso tuviera la suya. */
  readonly sueltas: number;
}

export function vivasEn(estancias: readonly Estancia[], turno: number): number {
  return estancias
    .filter(({ desde, hasta }) => desde <= turno && turno <= hasta)
    .reduce((suma, { paginas }) => suma + paginas, 0);
}

export const picoDe = (estancias: readonly Estancia[]): number =>
  estancias.reduce((mayor, { pagina, paginas }) => Math.max(mayor, pagina + paginas), 0);

export const compilar = ({ orden, efectos, reparto, historiaOlvidada }: Peticion): Plan =>
  compilarPases(
    orden.map((id) => pase(id, efectos)),
    reparto,
    historiaOlvidada,
  );

export function compilarPases(declarados: readonly Pase[], reparto: Reparto, historiaOlvidada = false): Plan {
  const descartes = descartar(declarados);
  const sobran = new Set(descartes.map(({ pase: cual }) => cual));
  const pases = declarados.filter(({ id }) => !sobran.has(id));
  const pedidas = RECURSOS.flatMap((recurso) => {
    const usos = pases.flatMap(({ lee, escribe }, turno) =>
      lee.includes(recurso) || escribe.includes(recurso) ? [turno] : [],
    );
    const [desde] = usos;
    const hasta = usos.at(-1);
    if (desde === undefined || hasta === undefined) return [];
    return [{ recurso, desde, hasta, paginas: paginasDe(recurso) }];
  });
  const comparte = ({ recurso }: { recurso: IdRecurso }): boolean =>
    FICHA[recurso].vida === 'fotograma' || (recurso === 'historia' && historiaOlvidada);
  const delFotograma = pedidas.filter(comparte);
  const estancias = colocar(delFotograma, reparto);
  return {
    declarados,
    descartes,
    pases,
    estancias,
    aparte: pedidas
      .filter((una) => !comparte(una) && FICHA[una.recurso].vida === 'sobrevive')
      .reduce((suma, { paginas }) => suma + paginas, 0),
    barreras: barreras(pases, estancias),
    pico: picoDe(estancias),
    minimo: Math.max(0, ...pases.map((_, turno) => vivasEn(estancias, turno))),
    sueltas: delFotograma.reduce((suma, { paginas }) => suma + paginas, 0),
  };
}

/** De quién depende cada lectura. Dos órdenes con las mismas dependencias dibujan lo mismo. */
export const dependencias = (orden: readonly IdPase[], efectos: readonly Efecto[]): ReadonlySet<string> =>
  new Set(
    versiones(orden.map((id) => pase(id, efectos))).flatMap(({ recurso, escritor, lectores }) =>
      lectores.map((lector) => `${escritor ?? 'ayer'}>${lector}:${recurso}`),
    ),
  );

/** Si se puede cambiar de sitio un pase sin que nadie lea otra cosa. */
export function mismasDependencias(
  uno: readonly IdPase[],
  otro: readonly IdPase[],
  efectos: readonly Efecto[],
): boolean {
  const [suyas, nuevas] = [dependencias(uno, efectos), dependencias(otro, efectos)];
  return suyas.size === nuevas.size && [...suyas].every((una) => nuevas.has(una));
}
