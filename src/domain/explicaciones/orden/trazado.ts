/**
 * El dibujo de una secuencia: una línea por participante, el tiempo hacia abajo y una flecha por mensaje.
 *
 * Se corta en bandas, una por cada momento en el que pasa algo. Arriba lleva escrito lo que empieza en ella y debajo
 * queda un hueco hasta el momento siguiente. Cada una de las dos partes sabe qué trozo de las flechas y de las barras
 * la cruza, en tantos por ciento de su ancho y de su alto. Así el dibujo se ajusta a cualquier ancho y a cualquier
 * letra sin que nadie mida nada, y se puede partir entre dos páginas.
 */
import type { Actividad, Intercambio, Secuencia } from '../secuencia.ts';

/** Lo que ocupa un paso escrito y lo que se deja hasta el momento siguiente. En la unidad que quiera el dibujo. */
export interface Medidas {
  readonly fila: number;
  readonly hueco: number;
  /** Lo más alto que puede ser un tramo. */
  readonly pagina: number;
}

export type Paso =
  | { readonly clase: 'intercambio'; readonly numero: number; readonly dato: Intercambio }
  | { readonly clase: 'actividad'; readonly numero: number; readonly dato: Actividad };

/** Un trozo de flecha, de barra o de espera. `desde` y `hasta` dicen qué parte es del total, de 0 a 1. */
export interface Trozo {
  readonly paso: string;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly desde: number;
  readonly hasta: number;
  /** Si quien habla, o quien escucha, está haciendo algo en ese momento: la flecha toca su barra y no su línea. */
  readonly saleDeBarra: boolean;
  readonly llegaABarra: boolean;
}

export interface Banda {
  readonly tiempo: number;
  readonly alto: number;
  /** Los que llevan aquí su rótulo: lo que empieza y quien se quedó esperando al mandar algo en la anterior. */
  readonly pasos: readonly Paso[];
  /** Lo que cruza la parte de arriba, donde van los rótulos. */
  readonly escrito: readonly Trozo[];
  /** Lo que cruza el hueco. Las flechas de lo que tarda en llegar empiezan aquí. */
  readonly hueco: readonly Trozo[];
}

/** Hasta dónde llega un mensaje que se pierde, en partes del camino. */
export const DONDE_SE_PIERDE = 0.6;

type Pasa = Pick<Secuencia, 'intercambios' | 'actividades'>;

const porOrden = (uno: number, otro: number): number => uno - otro;

const esALaVez = ({ sale, llega }: Intercambio): boolean => llega === sale;

/** Los momentos en los que empieza o acaba algo. */
const tiemposDe = ({ intercambios, actividades }: Pasa): readonly number[] =>
  [
    ...new Set([
      ...intercambios.flatMap(({ sale, llega }) => (llega === null ? [sale] : [sale, llega])),
      ...actividades.flatMap(({ desde, hasta }) => [desde, hasta]),
    ]),
  ].sort(porOrden);

/**
 * El turno de lo que empieza a la vez, para que nada se cuente antes que su causa: quien pide algo y se queda
 * esperando, primero pide. Lo que no tiene que ver con ningún mensaje de ese momento va delante.
 */
const TURNOS = ['aparte', 'al instante', 'tras el instante', 'tarda', 'tras salir'] as const;
type Turno = (typeof TURNOS)[number];

function turnoDe(actividad: Actividad, { intercambios, actividades }: Pasa): Turno {
  const { de: quien, desde, hasta } = actividad;
  const suyos = intercambios.filter(
    (uno) => uno.sale === desde && (uno.de === quien || (uno.a === quien && esALaVez(uno))),
  );
  // Se escribe junto a su barra y debajo de la flecha, si dura lo bastante para llegar hasta ahí.
  const siguiente = tiemposDe({ intercambios, actividades }).find((tiempo) => tiempo > desde) ?? desde;
  if (hasta > siguiente && !suyos.every(esALaVez)) return 'tras salir';
  return suyos.some(esALaVez) ? 'tras el instante' : 'aparte';
}

interface EnTurno {
  readonly paso: Paso;
  readonly turno: Turno;
}

function enTurnos(pasa: Pasa): readonly EnTurno[] {
  interface SinNumero {
    readonly cuando: number;
    readonly turno: Turno;
    readonly con: (numero: number) => Paso;
  }
  const todos: SinNumero[] = [
    ...pasa.actividades.map((dato) => ({
      cuando: dato.desde,
      turno: turnoDe(dato, pasa),
      con: (numero: number): Paso => ({ clase: 'actividad', numero, dato }),
    })),
    ...pasa.intercambios.map((dato) => ({
      cuando: dato.sale,
      turno: esALaVez(dato) ? ('al instante' as const) : ('tarda' as const),
      con: (numero: number): Paso => ({ clase: 'intercambio', numero, dato }),
    })),
  ];
  return todos
    .sort((uno, otro) => uno.cuando - otro.cuando || TURNOS.indexOf(uno.turno) - TURNOS.indexOf(otro.turno))
    .map(({ turno, con }, lugar) => ({ turno, paso: con(lugar + 1) }));
}

/** Todo lo que pasa, por orden, con su número. */
export const pasosDe = (pasa: Pasa): readonly Paso[] => enTurnos(pasa).map(({ paso }) => paso);

const cuandoEmpieza = (paso: Paso): number => (paso.clase === 'actividad' ? paso.dato.desde : paso.dato.sale);

/** Dónde cae la línea de cada participante, en tanto por ciento del ancho. */
export function columnasDe({ participantes }: Pick<Secuencia, 'participantes'>): ReadonlyMap<string, number> {
  return new Map(participantes.map(({ id }, lugar) => [id, (100 * (lugar + 0.5)) / participantes.length]));
}

export function bandasDe(secuencia: Secuencia, { fila, hueco }: Medidas): readonly Banda[] {
  const pasos = enTurnos(secuencia);
  const columnas = columnasDe(secuencia);

  let arriba = 0;
  let aplazados: readonly EnTurno[] = [];
  const sitios = tiemposDe(secuencia).map((tiempo) => {
    const empiezan = pasos.filter(({ paso }) => cuandoEmpieza(paso) === tiempo);
    const escritos = [...aplazados, ...empiezan.filter(({ turno }) => turno !== 'tras salir')];
    aplazados = empiezan.filter(({ turno }) => turno === 'tras salir');
    const linea = arriba + fila * escritos.length;
    /** Debajo de cada rótulo. La flecha de un mensaje instantáneo va justo ahí, y así no se pisan dos. */
    const pies = new Map(
      escritos.map(({ paso }, lugar) => [paso.dato.id, arriba + fila * (lugar + 1)] as const),
    );
    const instantes = empiezan.filter(({ turno }) => turno === 'al instante');
    const trasElInstante = pies.get(instantes.at(-1)?.paso.dato.id ?? '') ?? arriba;
    const sitio = { tiempo, escritos, arriba, pies, trasElInstante, linea, abajo: linea + hueco };
    arriba = sitio.abajo;
    return sitio;
  });
  const sitioDe = new Map(sitios.map((sitio) => [sitio.tiempo, sitio]));

  /** De dónde a dónde va cada paso en el dibujo entero. Lo que llega, llega antes de que empiece lo siguiente. */
  const caminos = pasos.map(({ paso, turno }) => {
    const x1 = columnas.get(paso.dato.de) ?? 0;
    const salida = sitioDe.get(cuandoEmpieza(paso));
    if (paso.clase === 'actividad') {
      const fin = sitioDe.get(paso.dato.hasta);
      let y1 = salida?.arriba ?? 0;
      if (turno === 'tras salir') y1 = salida?.linea ?? y1;
      if (turno === 'tras el instante') y1 = salida?.trasElInstante ?? y1;
      const y2 = paso.dato.hasta === paso.dato.desde ? salida?.abajo : fin?.arriba;
      return { paso: paso.dato.id, x1, y1, x2: x1, y2: y2 ?? y1 };
    }
    const { a, sale, llega } = paso.dato;
    const destino = columnas.get(a) ?? 0;
    const y1 = (llega === sale ? salida?.pies.get(paso.dato.id) : salida?.linea) ?? 0;
    if (llega === null)
      return {
        paso: paso.dato.id,
        x1,
        y1,
        x2: x1 + (destino - x1) * DONDE_SE_PIERDE,
        y2: salida?.abajo ?? y1,
      };
    return {
      paso: paso.dato.id,
      x1,
      y1,
      x2: destino,
      y2: llega === sale ? y1 : (sitioDe.get(llega)?.arriba ?? y1),
    };
  });

  const barras = caminos.filter((_, lugar) => pasos[lugar]?.paso.clase === 'actividad');
  const hayBarra = (x: number, y: number): boolean =>
    barras.some((barra) => barra.x1 === x && barra.y1 <= y && y <= barra.y2);
  const entre = (techo: number, suelo: number): readonly Trozo[] =>
    caminos.flatMap(({ paso, x1, y1, x2, y2 }) => {
      const plano = y1 === y2;
      // Lo que acaba justo donde empieza una parte es de la anterior, y lo plano, de la suya.
      if (plano ? y1 < techo || y1 >= suelo : y2 <= techo || y1 >= suelo) return [];
      const desde = plano ? 0 : Math.max(0, (techo - y1) / (y2 - y1));
      const hasta = plano ? 1 : Math.min(1, (suelo - y1) / (y2 - y1));
      const en = (parte: number) => ({
        x: x1 + (x2 - x1) * parte,
        y: (100 * (y1 + (y2 - y1) * parte - techo)) / (suelo - techo),
      });
      const [uno, otro] = [en(desde), en(hasta)];
      const pegado = { saleDeBarra: hayBarra(x1, y1), llegaABarra: hayBarra(x2, y2) };
      return [{ paso, x1: uno.x, y1: uno.y, x2: otro.x, y2: otro.y, desde, hasta, ...pegado }];
    });
  return sitios.map(({ tiempo, escritos, arriba: techo, linea, abajo: suelo }) => ({
    tiempo,
    alto: suelo - techo,
    pasos: escritos.map(({ paso }) => paso),
    escrito: linea === techo ? [] : entre(techo, linea),
    hueco: entre(linea, suelo),
  }));
}

/**
 * Las bandas repartidas en tramos que caben en una página. Salen los menos posibles y, entre los que empatan, los que
 * cortan menos flechas y barras por la mitad y se parecen más en el alto.
 */
export function tramosDe(bandas: readonly Banda[], pagina: number): readonly (readonly Banda[])[] {
  interface Reparto {
    readonly coste: number;
    readonly cortes: readonly number[];
  }
  /** Lo que sigue a medias al empezar la banda `lugar`. */
  const partidas = (lugar: number): number => {
    const banda = bandas[lugar];
    const alEmpezar = banda === undefined ? [] : banda.escrito.length > 0 ? banda.escrito : banda.hueco;
    return alEmpezar.filter(({ desde }) => desde > 0).length;
  };
  const mejores: Reparto[] = [{ coste: 0, cortes: [] }];
  for (let fin = 1; fin <= bandas.length; fin += 1) {
    let mejor: Reparto | null = null;
    let alto = 0;
    for (let inicio = fin - 1; inicio >= 0; inicio -= 1) {
      alto += bandas[inicio]?.alto ?? 0;
      if (alto > pagina && inicio < fin - 1) break;
      const previo = mejores[inicio];
      if (previo === undefined) break;
      // Un tramo más cuesta más que cortar todo lo que haya. Los cuadrados suman menos cuanto más iguales son.
      const desigual = 10 * (alto / pagina) ** 2;
      const coste = previo.coste + 1000 + desigual + (inicio === 0 ? 0 : partidas(inicio));
      if (mejor === null || coste < mejor.coste) mejor = { coste, cortes: [...previo.cortes, inicio] };
    }
    if (mejor !== null) mejores.push(mejor);
  }
  const cortes = mejores.at(-1)?.cortes ?? [];
  return cortes.map((inicio, lugar) => bandas.slice(inicio, cortes[lugar + 1]));
}
