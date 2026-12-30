/**
 * La tarjeta de mentira: cuándo empieza y acaba cada pase, y qué hay escrito en cada página.
 *
 * Los pases le llegan en orden y empieza cada uno en cuanto puede, sin esperar a que acabe el anterior.
 * Solo espera si hay una barrera. Por eso, sin ella, un pase puede leer lo que otro está a medio escribir.
 */
import type { Barrera, Plan } from './compilar.ts';
import { FICHA } from './grafo.ts';
import type { IdRecurso, Pase } from './grafo.ts';
import type { Averia, Ejecucion, Trozo } from './estado.ts';

/** Microsegundos que pasan, como poco, entre que empieza un pase y empieza el siguiente. */
export const ENTRE_PASES = 100;

export interface Tarjeta {
  readonly empezo: number;
  readonly ejecutados: readonly Ejecucion[];
  readonly memoria: readonly Trozo[];
}

/** Escribe un recurso en sus páginas: lo que hubiera debajo deja de estar. */
export function escribir(memoria: readonly Trozo[], nuevo: Trozo): readonly Trozo[] {
  const quedan = memoria.flatMap((trozo): Trozo[] => {
    if (trozo.hasta <= nuevo.desde || trozo.desde >= nuevo.hasta) return [trozo];
    return [
      ...(trozo.desde < nuevo.desde ? [{ ...trozo, hasta: nuevo.desde }] : []),
      ...(trozo.hasta > nuevo.hasta ? [{ ...trozo, desde: nuevo.hasta }] : []),
    ];
  });
  return [...quedan, nuevo].toSorted((a, b) => a.desde - b.desde);
}

const dondeEsta = ({ estancias }: Plan, recurso: IdRecurso) => {
  const suya = estancias.find((una) => una.recurso === recurso);
  return suya === undefined ? null : { desde: suya.pagina, hasta: suya.pagina + suya.paginas };
};

/** Lo que encuentra un pase al leer un recurso: si lo ha tapado otro o si no está acabado. */
function alLeer(
  plan: Plan,
  { ejecutados, memoria }: Tarjeta,
  { id }: Pase,
  recurso: IdRecurso,
  inicio: number,
): Averia[] {
  const sitio = dondeEsta(plan, recurso);
  if (sitio !== null) {
    const ajenos = memoria.filter(
      (trozo) => trozo.recurso !== recurso && trozo.desde < sitio.hasta && trozo.hasta > sitio.desde,
    );
    if (ajenos.length > 0) {
      const encima = [...new Set(ajenos.map((trozo) => trozo.recurso))];
      const paginas = ajenos.reduce(
        (suma, { desde, hasta }) => suma + Math.min(hasta, sitio.hasta) - Math.max(desde, sitio.desde),
        0,
      );
      return [{ tipo: 'pisado', pase: id, recurso, encima, paginas }];
    }
  }
  const escritor = ejecutados.findLast(
    ({ pase }) => plan.pases.find((uno) => uno.id === pase)?.escribe.includes(recurso) === true,
  );
  if (escritor === undefined || escritor.fin <= inicio) return [];
  const escrito = (inicio - escritor.inicio) / (escritor.fin - escritor.inicio);
  return [{ tipo: 'a-medias', pase: id, recurso, de: escritor.pase, escrito }];
}

/** Los que están leyendo, justo cuando se empieza a escribir encima, algo que ocupaba ese sitio. */
function alEscribir(
  plan: Plan,
  { ejecutados, memoria }: Tarjeta,
  { id }: Pase,
  recurso: IdRecurso,
  inicio: number,
): Averia[] {
  const sitio = dondeEsta(plan, recurso);
  const debajo =
    sitio === null
      ? [recurso]
      : memoria
          .filter(({ desde, hasta }) => desde < sitio.hasta && hasta > sitio.desde)
          .map((trozo) => trozo.recurso);
  return ejecutados
    .filter(({ fin }) => fin > inicio)
    .flatMap(({ pase }) => {
      const lee = plan.pases.find((uno) => uno.id === pase)?.lee.find((uno) => debajo.includes(uno));
      return lee === undefined ? [] : [{ tipo: 'pisa' as const, pase: id, recurso, lector: pase, lee }];
    });
}

/** Pasa el siguiente pase por la tarjeta. */
export function ejecutar(
  plan: Plan,
  barreras: readonly Barrera[],
  antes: Tarjeta,
  pase: Pase,
): {
  readonly tarjeta: Tarjeta;
  readonly ejecucion: Ejecucion;
  readonly espera: Barrera | null;
  readonly averias: readonly Averia[];
} {
  const { empezo, ejecutados, memoria } = antes;
  const ultimo = ejecutados.at(-1);
  const pronto = ultimo === undefined ? empezo : ultimo.inicio + ENTRE_PASES;
  let inicio = pronto;
  let espera: Barrera | null = null;
  for (const barrera of barreras) {
    if (barrera.espera !== pase.id) continue;
    const fin = ejecutados.find((uno) => uno.pase === barrera.a)?.fin ?? 0;
    if (fin <= inicio) continue;
    inicio = fin;
    espera = barrera;
  }
  const ejecucion = { pase: pase.id, inicio, fin: inicio + pase.dura };
  const averias = [
    ...pase.lee.flatMap((recurso) => alLeer(plan, antes, pase, recurso, inicio)),
    ...pase.escribe
      .filter((recurso) => !pase.lee.includes(recurso))
      .flatMap((recurso) => alEscribir(plan, antes, pase, recurso, inicio)),
  ];
  const escrita = pase.escribe.reduce<readonly Trozo[]>((actual, recurso) => {
    const sitio = dondeEsta(plan, recurso);
    return sitio === null ? actual : escribir(actual, { ...sitio, recurso, pase: pase.id });
  }, memoria);
  return {
    tarjeta: { empezo, ejecutados: [...ejecutados, ejecucion], memoria: escrita },
    ejecucion,
    espera,
    averias,
  };
}

export const finDe = ({ empezo, ejecutados }: Pick<Tarjeta, 'empezo' | 'ejecutados'>): number =>
  Math.max(empezo, ...ejecutados.map(({ fin }) => fin));

/** Los recursos que tienen memoria suya y no la comparten con nadie. */
export const tieneLaSuya = (plan: Plan, recurso: IdRecurso): boolean =>
  FICHA[recurso].vida !== 'fotograma' && dondeEsta(plan, recurso) === null;
