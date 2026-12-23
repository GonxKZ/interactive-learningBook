/** Lo que se puede señalar: el reloj, el procesador, la cuenta hecha de antemano y cada tarea. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { cota, loQueQuitan, tiempoDeRespuesta, utilizacion } from './cuentas.ts';
import { trabajosDe } from './historia.ts';
import { examinarHistoria, faltan, idDeHistoria, idDeTarea, idDeTrabajo } from './piezas-de-la-historia.ts';
import { elegida, plazoDe, type Estado, type TareaViva } from './simulacion.ts';

export const porcentaje = (parte: number): string => `${(parte * 100).toFixed(1).replace('.', ',')}\u00a0%`;

/** Las fracciones no suman uno exacto: 1/3 + 2/3 se queda a un pelo. */
const pasaDe = (uso: number, tope: number): boolean => uso > tope + 1e-9;

/** ¿Dice la cuenta que todas llegarán siempre a tiempo? */
export function caben({ regla, tareas }: Estado): boolean {
  if (pasaDe(utilizacion(tareas), 1)) return false;
  return regla === 'edf' || tareas.every((_, i) => tiempoDeRespuesta(tareas, i).cabe);
}

const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });

const suelta = { padre: null, partes: [], relaciones: [] } as const;

export const piezas = ({ tareas }: Estado): readonly string[] => [
  'reloj',
  'procesador',
  'cuentas',
  ...tareas.map((_, i) => idDeTarea(i)),
];

const enMillares = new Intl.NumberFormat('es-ES');

/** Con periodos raros el número no cabe ni en un `number`, y entonces no se da. */
export const cuandoCoinciden = (coinciden: number): string =>
  Number.isSafeInteger(coinciden)
    ? `Todas vuelven a llegar a la vez en el ${enMillares.format(coinciden).replaceAll('.', '\u202f')}.`
    : 'Tardan tanto en volver a llegar todas a la vez que aquí no cabe ni el número.';

const reloj = ({ ahora, hasta, coinciden }: Estado): PiezaViva => ({
  ...suelta,
  id: 'reloj',
  nombre: 'El reloj',
  valor: `${ahora} ms`,
  explicacion:
    hasta === coinciden
      ? `En el ${hasta} vuelven a llegar todas a la vez, y desde ahí se repite todo.`
      : `Aquí se cuenta hasta el ${hasta}. ${cuandoCoinciden(coinciden)}`,
});

const MANDA = { rm: 'el periodo más corto', edf: 'el plazo más cercano' } as const;

function procesador(estado: Estado): PiezaViva {
  const quien = elegida(estado);
  return {
    ...suelta,
    id: 'procesador',
    nombre: 'El procesador',
    valor: quien === null ? 'libre' : `le toca a «${estado.tareas[quien]?.nombre ?? ''}»`,
    explicacion: `Se lo queda la tarea con trabajo que tenga ${MANDA[estado.regla]}, y se lo quita a la que esté corriendo.`,
    cifras: [cifra('Tiempo sin hacer nada', `${estado.ocioso} ms`)],
  };
}

function porQueCaben(estado: Estado): string {
  const uso = utilizacion(estado.tareas);
  if (pasaDe(uso, 1)) {
    return 'Piden más del 100 % del procesador, así que no hay ninguna regla con la que quepan.';
  }
  if (estado.regla === 'edf') {
    return 'Con esta regla caben siempre que no pidan más del 100 % del procesador.';
  }
  if (!pasaDe(uso, cota(estado.tareas.length))) return 'La utilización no llega a la cota, y con eso basta.';
  return `La cota no lo asegura, así que hay que calcular la respuesta de cada tarea. ${caben(estado) ? 'Ninguna' : 'Alguna'} pasa de su plazo.`;
}

const cuentas = (estado: Estado): PiezaViva => ({
  ...suelta,
  id: 'cuentas',
  nombre: 'La cuenta hecha antes de empezar',
  valor: caben(estado) ? 'caben' : 'no caben',
  explicacion: porQueCaben(estado),
  partes: estado.regla === 'rm' ? ['cuentas/uso', 'cuentas/cota'] : ['cuentas/uso'],
});

const uso = ({ tareas }: Estado): PiezaViva => ({
  ...suelta,
  id: 'cuentas/uso',
  padre: 'cuentas',
  nombre: 'Utilización',
  valor: porcentaje(utilizacion(tareas)),
  explicacion: `La parte del procesador que piden entre todas: ${tareas.map(({ computo, periodo }) => `${computo}/${periodo}`).join(' + ')}.`,
  termino: 'utilizacion-del-procesador',
  partes: tareas.map((_, cual) => idDeParte(cual)),
});

/** Lo que pide una tarea, dentro de la suma. */
export const idDeParte = (tarea: number): string => `cuentas/uso/${tarea + 1}`;

const parteDe = ({ nombre, computo, periodo }: TareaViva, cual: number): PiezaViva => ({
  ...suelta,
  id: idDeParte(cual),
  padre: 'cuentas/uso',
  nombre: `Lo que pide «${nombre}»`,
  valor: porcentaje(computo / periodo),
  explicacion: `Necesita ${computo} ms de cada ${periodo}.`,
  relaciones: [{ tipo: 'describe', hacia: idDeTarea(cual), explicacion: 'Es su parte del procesador.' }],
});

const cotaDeRm = ({ tareas }: Estado): PiezaViva => ({
  ...suelta,
  id: 'cuentas/cota',
  padre: 'cuentas',
  nombre: 'Cota de Liu y Layland',
  valor: porcentaje(cota(tareas.length)),
  explicacion: `Con ${tareas.length} tareas y prioridades por frecuencia, hasta aquí caben siempre. Por encima puede que sí o puede que no.`,
  termino: 'prioridad-por-frecuencia',
});

function porQueEspera({ regla }: Estado, esta: TareaViva, otra: TareaViva): string {
  return regla === 'rm'
    ? `A «${otra.nombre}» le llega trabajo cada ${otra.periodo} ms y a esta, cada ${esta.periodo}.`
    : `El plazo de «${otra.nombre}» vence en el ${plazoDe(otra)} y el de esta, en el ${plazoDe(esta)}.`;
}

function ficha(estado: Estado, tarea: TareaViva, cual: number): PiezaViva {
  const id = idDeTarea(cual);
  const leToca = elegida(estado);
  const otra = leToca === null || leToca === cual ? undefined : estado.tareas[leToca];
  const espera = tarea.queda > 0 && leToca !== null && otra !== undefined;
  const como =
    tarea.queda === 0 ? 'ha acabado' : `${espera ? 'espera' : 'le toca'}, y ${faltan(tarea.queda)}`;
  return {
    id,
    padre: null,
    nombre: `Tarea «${tarea.nombre}»`,
    valor: como,
    explicacion: `Llega un trabajo cada ${tarea.periodo} ms y necesita ${tarea.computo} ms de procesador.`,
    termino: 'tarea-periodica',
    cifras: [
      cifra('Trabajos acabados', String(tarea.hechos)),
      cifra('Plazos incumplidos', String(tarea.incumplidos)),
      cifra('Lo más que ha tardado', tarea.hechos === 0 ? 'todavía nada' : `${tarea.peorRespuesta} ms`),
    ],
    partes: [
      `${id}/trabajo`,
      `${id}/plazo`,
      ...(estado.regla === 'rm' ? [`${id}/respuesta`] : []),
      idDeHistoria(cual),
    ],
    relaciones: espera
      ? [{ tipo: 'espera', hacia: idDeTarea(leToca), explicacion: porQueEspera(estado, tarea, otra) }]
      : [],
  };
}

const trabajo = (estado: Estado, tarea: TareaViva, cual: number, padre: string): PiezaViva => ({
  ...suelta,
  id: `${padre}/trabajo`,
  padre,
  nombre: 'Trabajo entre manos',
  valor:
    tarea.queda === 0
      ? 'acabado'
      : `${tarea.queda === 1 ? 'falta' : 'faltan'} ${tarea.queda} de ${tarea.computo} ms`,
  explicacion:
    tarea.queda === 0
      ? `Llegó en el ${tarea.llego}. El siguiente llega en el ${plazoDe(tarea)}.`
      : `Llegó en el ${tarea.llego}. Si vence el plazo antes de que acabe, lo que falte se tira.`,
  relaciones: trabajosDe(estado, cual)
    .slice(-1)
    .map(({ numero }) => ({
      tipo: 'describe',
      hacia: idDeTrabajo(cual, numero),
      explicacion: 'Es el último que le ha llegado.',
    })),
});

const plazo = (tarea: TareaViva, padre: string): PiezaViva => ({
  ...suelta,
  id: `${padre}/plazo`,
  padre,
  nombre: 'Plazo',
  valor: `el ${plazoDe(tarea)}`,
  explicacion: 'Es el momento en que le llega el trabajo siguiente. Lo que esté hecho después no vale.',
  termino: 'plazo',
});

function comoSale({ periodo }: TareaViva, pasos: readonly number[], cabe: boolean): string {
  if (pasos.length === 1) return 'Ninguna llega más a menudo que ella, así que tarda lo que necesita.';
  const final = pasos.at(-1) ?? 0;
  const acaba = cabe
    ? `Deja de crecer en ${final} ms, y su plazo son ${periodo}.`
    : `Con ${final} ya se ha pasado de su plazo, que son ${periodo} ms.`;
  return `Empieza por lo que necesita ella y suma lo que le quitan en ese rato las que llegan más a menudo. ${acaba}`;
}

function respuesta({ tareas }: Estado, tarea: TareaViva, cual: number, padre: string): PiezaViva {
  const { pasos, cabe } = tiempoDeRespuesta(tareas, cual);
  return {
    ...suelta,
    id: `${padre}/respuesta`,
    padre,
    nombre: 'Respuesta en el peor caso',
    valor: pasos.join(' → '),
    explicacion: comoSale(tarea, pasos, cabe),
    termino: 'analisis-de-tiempo-de-respuesta',
    partes: pasos.map((_, lugar) => idDeVuelta(cual, lugar)),
  };
}

/** Una vuelta de la cuenta de la respuesta. La primera es la 1. */
export const idDeVuelta = (tarea: number, lugar: number): string =>
  `${idDeTarea(tarea)}/respuesta/vuelta-${lugar + 1}`;

const enLista = new Intl.ListFormat('es', { type: 'conjunction' });
const veces = (cuantas: number): string => (cuantas === 1 ? '1 vez' : `${cuantas} veces`);

/** Lo que se añade a la última vuelta: por qué no hay otra. */
function seAcaba({ periodo }: TareaViva, sale: number, cabe: boolean): string {
  return cabe
    ? ` En ${sale} ms no llega nadie más, y aquí se para.`
    : ` Su plazo son ${periodo} ms, y ya se ha pasado.`;
}

function vuelta(estado: Estado, tarea: TareaViva, cual: number, lugar: number): PiezaViva | null {
  const { pasos, cabe } = tiempoDeRespuesta(estado.tareas, cual);
  const sale = pasos[lugar];
  if (sale === undefined) return null;
  const antes = pasos[lugar - 1];
  const quitan = antes === undefined ? [] : loQueQuitan(estado.tareas, cual, antes);
  const llegan = quitan.map((una) => `«${estado.tareas[una.tarea]?.nombre ?? ''}» llega ${veces(una.veces)}`);
  const suma = [tarea.computo, ...quitan.map(({ ms }) => ms)].join(' + ');
  return {
    ...suelta,
    id: idDeVuelta(cual, lugar),
    padre: `${idDeTarea(cual)}/respuesta`,
    nombre: `Vuelta ${lugar + 1} de la cuenta de «${tarea.nombre}»`,
    valor: `${sale} ms`,
    explicacion: `${
      antes === undefined
        ? `Se empieza por lo que necesita ella, ${sale} ms.`
        : `En ${antes} ms, ${enLista.format(llegan)}. Con lo suyo delante, ${suma} = ${sale} ms.`
    }${lugar === pasos.length - 1 ? seAcaba(tarea, sale, cabe) : ''}`,
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  switch (id) {
    case 'reloj':
      return reloj(estado);
    case 'procesador':
      return procesador(estado);
    case 'cuentas':
      return cuentas(estado);
    case 'cuentas/uso':
      return uso(estado);
    case 'cuentas/cota':
      return estado.regla === 'rm' ? cotaDeRm(estado) : null;
    default:
      return examinarParte(estado, id) ?? examinarTarea(estado, id);
  }
}

function examinarParte(estado: Estado, id: string): PiezaViva | null {
  const cual = estado.tareas.findIndex((_, i) => idDeParte(i) === id);
  const tarea = estado.tareas[cual];
  return tarea === undefined ? null : parteDe(tarea, cual);
}

function examinarTarea(estado: Estado, id: string): PiezaViva | null {
  const [, numero, parte] = /^tarea-([1-9]\d*)(?:\/(.+))?$/u.exec(id) ?? [];
  const cual = Number(numero) - 1;
  const tarea = estado.tareas[cual];
  if (tarea === undefined) return null;
  const suya = idDeTarea(cual);
  if (parte === undefined) return ficha(estado, tarea, cual);
  if (parte === 'trabajo') return trabajo(estado, tarea, cual, suya);
  if (parte === 'plazo') return plazo(tarea, suya);
  if (!parte.startsWith('respuesta')) return examinarHistoria(estado, cual, parte);
  if (estado.regla === 'edf') return null;
  if (parte === 'respuesta') return respuesta(estado, tarea, cual, suya);
  const [, lugar] = /^respuesta\/vuelta-([1-9]\d*)$/u.exec(parte) ?? [];
  return lugar === undefined ? null : vuelta(estado, tarea, cual, Number(lugar) - 1);
}
