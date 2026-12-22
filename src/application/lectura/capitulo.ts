/**
 * Lo que la página de un capítulo dice de él además de su texto: cómo se llama, qué pregunta abre, en
 * qué lugar del libro está, qué conviene haber leído antes y qué viene después. Todo sale del plan.
 */
import type { IdCapitulo } from '#dominio/compartido/identificadores.ts';
import type { Numeracion, PlanDeCapitulo, PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';

/** Otro capítulo, tal como se nombra desde este. */
export interface Vecino {
  readonly id: IdCapitulo;
  readonly titulo: string;
  /** «2·15». */
  readonly etiqueta: string;
  /** Si ya tiene texto: a un capítulo sin escribir no se enlaza. */
  readonly escrito: boolean;
}

export interface FichaDeCapitulo {
  readonly id: IdCapitulo;
  readonly titulo: string;
  readonly pregunta: string;
  readonly promesa: string;
  readonly numeracion: Numeracion;
  readonly volumen: Pick<PlanDeVolumen, 'numero' | 'nombre' | 'titulo'>;
  /** Qué parte de los capítulos del libro va antes que este, de 0 a 1. */
  readonly leido: number;
  readonly anterior: Vecino | null;
  readonly siguiente: Vecino | null;
  readonly prerrequisitos: readonly Vecino[];
  readonly dialogaCon: readonly Vecino[];
}

interface Lugar {
  readonly capitulo: PlanDeCapitulo;
  readonly volumen: PlanDeVolumen;
  readonly numeracion: Numeracion;
}

/** Cada capítulo en el orden en que se lee, con su número como lo hace `numerar`. */
function lugaresDe(plan: readonly PlanDeVolumen[]): readonly Lugar[] {
  return plan.flatMap((volumen) =>
    volumen.capitulos.map((capitulo, indice) => ({
      capitulo,
      volumen,
      numeracion: {
        volumen: volumen.numero,
        numero: indice + 1,
        etiqueta: `${volumen.numero}·${indice + 1}`,
      },
    })),
  );
}

/** `null` si el capítulo no está en el plan. `escritos` son los que ya tienen texto. */
export function fichaDeCapitulo(
  plan: readonly PlanDeVolumen[],
  id: IdCapitulo,
  escritos: ReadonlySet<IdCapitulo>,
): FichaDeCapitulo | null {
  const lugares = lugaresDe(plan);
  const posicion = lugares.findIndex(({ capitulo }) => capitulo.id === id);
  const aqui = lugares[posicion];
  if (aqui === undefined) return null;

  const comoVecino = ({ capitulo, numeracion }: Lugar): Vecino => ({
    id: capitulo.id,
    titulo: capitulo.titulo,
    etiqueta: numeracion.etiqueta,
    escrito: escritos.has(capitulo.id),
  });
  const nombrado = (otro: IdCapitulo): Vecino => {
    const suyo = lugares.find(({ capitulo }) => capitulo.id === otro);
    if (suyo === undefined) throw new Error(`«${id}» pide «${otro}», que no está en el plan`);
    return comoVecino(suyo);
  };
  const vecino = (lugar: Lugar | undefined): Vecino | null =>
    lugar === undefined ? null : comoVecino(lugar);
  const { capitulo, volumen, numeracion } = aqui;
  return {
    id,
    titulo: capitulo.titulo,
    pregunta: capitulo.pregunta,
    promesa: capitulo.promesa,
    numeracion,
    volumen: { numero: volumen.numero, nombre: volumen.nombre, titulo: volumen.titulo },
    leido: posicion / lugares.length,
    anterior: vecino(lugares[posicion - 1]),
    siguiente: vecino(lugares[posicion + 1]),
    prerrequisitos: capitulo.prerrequisitos.map(nombrado),
    dialogaCon: capitulo.dialogaCon.map(nombrado),
  };
}
