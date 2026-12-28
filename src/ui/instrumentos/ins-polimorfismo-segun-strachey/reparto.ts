/** Por dónde va cada cosa que se le da a una operación, y en qué trozo de programa acaba. */
import type { Estado } from '#dominio/instrumentos/ins-polimorfismo-segun-strachey/motor.ts';
import { DATOS, OPERACIONES } from '#dominio/instrumentos/ins-polimorfismo-segun-strachey/operaciones.ts';
import type {
  Clase,
  Dato,
  IdOperacion,
} from '#dominio/instrumentos/ins-polimorfismo-segun-strachey/operaciones.ts';

/** Todos los trozos que tiene escritos una operación. Cada uno ocupa siempre el mismo sitio, se haya usado ya o no. */
export const trozosDe = (operacion: IdOperacion): readonly string[] => [
  ...new Set(
    DATOS.flatMap((dato) => {
      const respuesta = OPERACIONES[operacion].responder(dato);
      return respuesta.vale ? [respuesta.cuerpo] : [];
    }),
  ),
];

export interface Camino {
  readonly dato: Dato;
  readonly como: 'sin-dar' | 'pasa' | 'no-compila';
  /** Qué llamada fue, contando desde uno. */
  readonly llamada: number | null;
  readonly ultima: boolean;
  /** En qué sitio de los trozos acaba. */
  readonly trozo: number | null;
  /** Se le cambia el tipo antes de llegar. */
  readonly convertido: boolean;
  /** La operación que hay que darle al trozo con este tipo. */
  readonly trae: string | null;
}

export function caminosDe({ operacion, hechas }: Estado): readonly Camino[] {
  const trozos = trozosDe(operacion);
  return DATOS.map((dato): Camino => {
    const cual = hechas.lastIndexOf(dato);
    const comun = { dato, ultima: cual !== -1 && cual === hechas.length - 1 };
    const sinPasar = { ...comun, trozo: null, convertido: false, trae: null };
    if (cual === -1) return { ...sinPasar, como: 'sin-dar', llamada: null };
    const respuesta = OPERACIONES[operacion].responder(dato);
    if (!respuesta.vale) return { ...sinPasar, como: 'no-compila', llamada: cual + 1 };
    return {
      ...comun,
      como: 'pasa',
      llamada: cual + 1,
      trozo: trozos.indexOf(respuesta.cuerpo),
      convertido: respuesta.conversion !== null,
      trae: respuesta.deLaTabla,
    };
  });
}

/** La curva de un hilo, de su cosa a su trozo, en un cuadro de uno por uno. */
export const curvaDe = (desde: number, hasta: number): string =>
  `M${desde} 0C${desde} 0.55 ${hasta} 0.45 ${hasta} 1`;
/** El punto del hilo en el que se pone lo que lleva encima, a tres décimas de su recorrido. */
export function enElHilo(desde: number, hasta: number): { readonly x: number; readonly y: number } {
  const [t, s] = [0.3, 0.7];
  const llega = 3 * t * t - 2 * t * t * t;
  return {
    x: desde + llega * (hasta - desde),
    y: 3 * s * s * t * 0.55 + 3 * s * t * t * 0.45 + t * t * t,
  };
}

/** Lo que cabe en un sello y en dos renglones. La ficha lo dice entero. */
export const EN_CORTO: Readonly<
  Record<Clase, { readonly sello: string; readonly strachey: string; readonly cardelli: string }>
> = {
  parametrico: { sello: 'paramétrico', strachey: 'paramétrico', cardelli: 'universal' },
  inclusion: { sello: 'de inclusión', strachey: 'no la tenía', cardelli: 'universal' },
  sobrecarga: { sello: 'sobrecarga', strachey: 'ad hoc', cardelli: 'ad hoc' },
  coercion: { sello: 'coerción', strachey: 'ad hoc', cardelli: 'ad hoc' },
  'clase-de-tipos': { sello: 'clase de tipos', strachey: 'las dos cosas', cardelli: 'no está' },
};
