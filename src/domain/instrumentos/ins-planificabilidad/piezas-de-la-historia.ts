/** Lo que se lee al señalar un trabajo o un rato de procesador en la línea de tiempo. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { finalDe, quitesDe, ratosDe, trabajosDe, type Quite, type Rato, type Trabajo } from './historia.ts';
import type { Espera, Estado, Tramo } from './simulacion.ts';

export const idDeTarea = (tarea: number): string => `tarea-${tarea + 1}`;
export const idDeHistoria = (tarea: number): string => `${idDeTarea(tarea)}/historia`;
export const idDeTrabajo = (tarea: number, numero: number): string => `${idDeTarea(tarea)}/trabajo-${numero}`;

/** El trabajo al que se fue un rato. */
function trabajoDe(estado: Estado, { tarea, llego }: Rato): string {
  const suyo = trabajosDe(estado, tarea).find((trabajo) => trabajo.llego === llego);
  return idDeTrabajo(tarea, suyo?.numero ?? 1);
}
export const idDeRato = (estado: Estado, rato: Rato): string =>
  `${trabajoDe(estado, rato)}/rato-${rato.desde}`;

export const faltan = (ms: number): string => (ms === 1 ? 'le falta 1 ms' : `le faltan ${ms} ms`);

const nombre = ({ tareas }: Estado, tarea: number): string => `«${tareas[tarea]?.nombre ?? ''}»`;
const enLista = new Intl.ListFormat('es', { type: 'conjunction' });

/* — La historia de una tarea ——————————————————————————————————————————————— */

export function historia(estado: Estado, tarea: number): PiezaViva {
  const { hechos = 0, incumplidos = 0, periodo = 0 } = estado.tareas[tarea] ?? {};
  return {
    id: idDeHistoria(tarea),
    padre: idDeTarea(tarea),
    nombre: `Los trabajos de ${nombre(estado, tarea)}`,
    valor: `${hechos} a tiempo y ${incumplidos} tarde`,
    explicacion: `Cada ${periodo} ms llega uno, y ese es también el plazo del anterior.`,
    partes: trabajosDe(estado, tarea).map(({ numero }) => idDeTrabajo(tarea, numero)),
    relaciones: [],
  };
}

/* — Un trabajo ————————————————————————————————————————————————————————————— */

const VALOR: Readonly<Record<Trabajo['como'], (trabajo: Trabajo) => string>> = {
  acabado: ({ hasta }) => `acabó en el ${hasta}`,
  vencido: () => 'no llegó a su plazo',
  pendiente: ({ falta }) => faltan(falta),
};

function comoLeFue({ como, llego, plazo, hasta, falta }: Trabajo): string {
  switch (como) {
    case 'acabado': {
      const justo = hasta === plazo ? ', justo cuando vencía su plazo' : '';
      return `Llegó en el ${llego} y tenía hasta el ${plazo}. Acabó a los ${hasta - llego} ms de llegar${justo}.`;
    }
    case 'vencido':
      return `Llegó en el ${llego} y tenía hasta el ${plazo}. Al vencer ${falta === 1 ? 'le faltaba 1 ms' : `le faltaban ${falta} ms`}, y lo que no se ha hecho se tira.`;
    case 'pendiente':
      return `Llegó en el ${llego} y tiene hasta el ${plazo}.`;
  }
}

const loQueCuesta = ({ rato: { desde, hasta }, ms }: Quite): string =>
  ms === hasta - desde ? `Le hizo esperar ${ms} ms.` : `Llegó con ese rato empezado y esperó ${ms} ms.`;

export function trabajo(estado: Estado, suyo: Trabajo): PiezaViva {
  const { tarea, numero, llego } = suyo;
  const id = idDeTrabajo(tarea, numero);
  const quites = quitesDe(estado, suyo);
  const esperando = quites.reduce((suma, { ms }) => suma + ms, 0);
  return {
    id,
    padre: idDeHistoria(tarea),
    nombre: `Trabajo ${numero} de ${nombre(estado, tarea)}`,
    valor: VALOR[suyo.como](suyo),
    explicacion:
      esperando === 0
        ? comoLeFue(suyo)
        : `${comoLeFue(suyo)} De todo ese tiempo, ${esperando} ms los pasó esperando.`,
    partes: ratosDe(estado)
      .filter((rato) => rato.tarea === tarea && rato.llego === llego)
      .map((rato) => idDeRato(estado, rato)),
    relaciones: quites.map((quite) => ({
      tipo: 'espera',
      hacia: idDeRato(estado, quite.rato),
      explicacion: loQueCuesta(quite),
    })),
  };
}

/* — Un rato de procesador ——————————————————————————————————————————————————— */

function porQueElla(estado: Estado, { tarea }: Rato, esperaban: readonly Espera[], plazo: number): string {
  const [otra, ...mas] = esperaban;
  if (otra === undefined) return 'Nadie más tenía trabajo.';
  const suyo = estado.tareas[tarea]?.periodo ?? 0;
  const ajeno = estado.tareas[otra.tarea]?.periodo ?? 0;
  if (estado.regla === 'rm') {
    if (mas.length > 0) {
      return `Esperaban ${enLista.format(esperaban.map((una) => nombre(estado, una.tarea)))}, y a ninguna le llega trabajo más a menudo.`;
    }
    return suyo === ajeno
      ? `Le llega trabajo tan a menudo como a ${nombre(estado, otra.tarea)}, y va antes en la lista.`
      : `Va antes que ${nombre(estado, otra.tarea)} porque le llega trabajo cada ${suyo} ms y a la otra, cada ${ajeno}.`;
  }
  if (mas.length > 0) {
    const plazos = esperaban.map((una) => `el de ${nombre(estado, una.tarea)}, en el ${una.plazo}`);
    return `Su plazo vence en el ${plazo}, y ninguno de los otros vence antes: ${enLista.format(plazos)}.`;
  }
  return otra.plazo === plazo
    ? `Su plazo vence en el ${plazo}, igual que el de ${nombre(estado, otra.tarea)}, y va antes en la lista.`
    : `Su plazo vence en el ${plazo} y el de ${nombre(estado, otra.tarea)}, en el ${otra.plazo}.`;
}

/** Los que llegaron con el rato empezado y no se lo quitaron. */
function losQueLlegan(estado: Estado, tramos: readonly Tramo[]): readonly string[] {
  return tramos.slice(1).flatMap(({ desde, esperaban }, lugar) => {
    const antes = tramos[lugar]?.esperaban ?? [];
    return esperaban
      .filter((una) => !antes.some((otra) => otra.tarea === una.tarea && otra.plazo === una.plazo))
      .map((una) =>
        estado.regla === 'rm'
          ? `En el ${desde} llegó trabajo para ${nombre(estado, una.tarea)}, que va detrás.`
          : `En el ${desde} llegó trabajo para ${nombre(estado, una.tarea)}, pero no vence hasta el ${una.plazo}.`,
      );
  });
}

function porQueAcaba(estado: Estado, rato: Rato): string {
  const final = finalDe(estado, rato);
  if (final === null) return 'Todavía lo tiene.';
  if (final === 'acaba') return `Lo suelta en el ${rato.hasta} porque ha acabado.`;
  if (final === 'vence') return `Lo suelta en el ${rato.hasta} porque ha vencido su plazo.`;
  const porque =
    estado.regla === 'rm' ? 'a la que le llega trabajo más a menudo' : 'que tiene el plazo más cerca';
  return `En el ${rato.hasta} se lo quita ${nombre(estado, final.seLoQuita)}, ${porque}.`;
}

export function rato(estado: Estado, suyo: Rato): PiezaViva {
  const { tarea, llego, desde, hasta, tramos } = suyo;
  const plazo = llego + (estado.tareas[tarea]?.periodo ?? 0);
  return {
    id: idDeRato(estado, suyo),
    padre: trabajoDe(estado, suyo),
    nombre: `Rato de ${nombre(estado, tarea)}, del ${desde} al ${hasta}`,
    valor: `${hasta - desde} ms de procesador`,
    explicacion: [
      porQueElla(estado, suyo, tramos[0]?.esperaban ?? [], plazo),
      ...losQueLlegan(estado, tramos),
      porQueAcaba(estado, suyo),
    ].join(' '),
    partes: [],
    relaciones: [],
  };
}

/** El trabajo o el rato que se llama así, si existe. */
export function examinarHistoria(estado: Estado, tarea: number, parte: string): PiezaViva | null {
  if (parte === 'historia') return historia(estado, tarea);
  const [, numero, desde] = /^trabajo-([1-9]\d*)(?:\/rato-(\d+))?$/u.exec(parte) ?? [];
  const suyo = trabajosDe(estado, tarea).find((uno) => uno.numero === Number(numero));
  if (suyo === undefined) return null;
  if (desde === undefined) return trabajo(estado, suyo);
  const ese = ratosDe(estado).find(
    (uno) => uno.tarea === tarea && uno.llego === suyo.llego && uno.desde === Number(desde),
  );
  return ese === undefined ? null : rato(estado, ese);
}
