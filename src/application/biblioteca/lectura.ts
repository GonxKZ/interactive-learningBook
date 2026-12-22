/**
 * En qué orden conviene leer un grupo de obras.
 *
 * Primero lo introductorio y al final lo que se consulta. Dentro de cada nivel, de lo más antiguo a lo
 * más reciente, porque así se ve cómo una idea lleva a la siguiente. Y por encima de todo, una obra va
 * después de las que pide leer antes, aunque esas sean más difíciles: de nada sirve abrir la segunda
 * parte de un curso sin la primera.
 *
 * El catálogo trae a veces requisitos en círculo (A pide B y B pide A). Esos no ordenan nada y se
 * ignoran; los demás se respetan siempre.
 */
import type { Nivel, Recurso } from '#dominio/catalogo/recurso.ts';
import type { IdRecurso } from '#dominio/compartido/identificadores.ts';

/** El puesto de cada nivel, de lo más fácil a lo que se consulta. Si el dominio añade uno, aquí falta. */
const PUESTO_DEL_NIVEL: Readonly<Record<Nivel, number>> = {
  introductorio: 0,
  intermedio: 1,
  avanzado: 2,
  consulta: 3,
};
const esNivel = (valor: string): valor is Nivel => Object.hasOwn(PUESTO_DEL_NIVEL, valor);

/** En el orden de `PUESTO_DEL_NIVEL`, que los escribe de menor a mayor. */
export const NIVELES_EN_ORDEN: readonly Nivel[] = Object.keys(PUESTO_DEL_NIVEL).filter(esNivel);

export type ObraQueOrdenar = Pick<
  Recurso,
  'id' | 'titulo' | 'anio' | 'anioOriginal' | 'nivel' | 'prerrequisitos' | 'copiaDe'
>;

/** Los títulos se comparan como los ordenaría una persona: «Ch. 9» antes que «Ch. 10», sin mirar tildes. */
const colacion = new Intl.Collator('es', { sensitivity: 'base', numeric: true });

function antesSinRequisitos(a: ObraQueOrdenar, b: ObraQueOrdenar): number {
  return (
    PUESTO_DEL_NIVEL[a.nivel] - PUESTO_DEL_NIVEL[b.nivel] ||
    a.anioOriginal - b.anioOriginal ||
    a.anio - b.anio ||
    colacion.compare(a.titulo, b.titulo) ||
    (a.id < b.id ? -1 : 1)
  );
}

interface Nodo {
  readonly obra: ObraQueOrdenar;
  /** Las obras del grupo que pide leer antes. */
  readonly pide: Nodo[];
  /** Las que esperan a que se lea esta. */
  readonly desbloquea: Nodo[];
  faltan: number;
  colocada: boolean;
}

/** Todas las obras a las que se llega desde `desde` siguiendo «pide leer antes». */
function alcanzables(desde: Nodo): ReadonlySet<Nodo> {
  const vistas = new Set<Nodo>();
  const pendientes = [desde];
  for (let actual = pendientes.pop(); actual !== undefined; actual = pendientes.pop()) {
    for (const siguiente of actual.pide) {
      if (!vistas.has(siguiente)) {
        vistas.add(siguiente);
        pendientes.push(siguiente);
      }
    }
  }
  return vistas;
}

/**
 * El orden de lectura del grupo. `originalDe` dice de qué obra es copia un identificador, para que pedir
 * una copia o su original sea lo mismo.
 */
export function ordenDeLectura(
  obras: readonly ObraQueOrdenar[],
  originalDe: (id: IdRecurso) => IdRecurso = (id) => id,
): readonly IdRecurso[] {
  // Los nodos quedan en el lugar que tendría cada obra si no hubiera requisitos.
  const nodos = [...obras]
    .sort(antesSinRequisitos)
    .map((obra): Nodo => ({ obra, pide: [], desbloquea: [], faltan: 0, colocada: false }));
  // Primero cada obra por su identificador; después, sin pisar a nadie, por el de su original.
  const porId = new Map<IdRecurso, Nodo>(nodos.map((nodo) => [nodo.obra.id, nodo]));
  for (const nodo of nodos) {
    const original = nodo.obra.copiaDe ?? originalDe(nodo.obra.id);
    if (!porId.has(original)) porId.set(original, nodo);
  }

  for (const nodo of nodos) {
    for (const requisito of nodo.obra.prerrequisitos) {
      if (requisito.clase !== 'obra') continue;
      const otro = porId.get(requisito.id) ?? porId.get(originalDe(requisito.id));
      if (otro !== undefined && !nodo.pide.includes(otro)) nodo.pide.push(otro);
    }
  }
  for (const nodo of nodos) {
    for (const otro of nodo.pide) {
      // Un requisito en círculo es el que, a su vez, acaba pidiendo la obra que lo pide. Pedirse a sí
      // misma es el círculo más corto.
      if (alcanzables(otro).has(nodo)) continue;
      nodo.faltan += 1;
      otro.desbloquea.push(nodo);
    }
  }

  const orden: IdRecurso[] = [];
  // Sin círculos siempre hay alguna lista para leer; se coge la que iría antes.
  const siguiente = (): Nodo | undefined => nodos.find((nodo) => !nodo.colocada && nodo.faltan === 0);
  for (let nodo = siguiente(); nodo !== undefined; nodo = siguiente()) {
    nodo.colocada = true;
    orden.push(nodo.obra.id);
    for (const abierto of nodo.desbloquea) abierto.faltan -= 1;
  }
  return orden;
}
