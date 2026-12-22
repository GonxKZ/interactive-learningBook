/**
 * Lo que sale al medir miles de círculos con servidores de nombre cualquiera, para compararlo con lo que
 * demuestran Karger y otros (1997, teorema 4.1) y Stoica y otros (2001, teorema 1).
 */
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import {
  VUELTA,
  anchoDelTramo,
  circuloDe,
  posicionDe,
  servidoresPorResto,
  sucesor,
} from '#dominio/laboratorios/lab11/anillo/reparto.ts';

export interface Resumen {
  readonly media: number;
  /** Error típico de la media. */
  readonly error: number;
  readonly desviacion: number;
}

export function resumir(valores: readonly number[]): Resumen {
  const media = valores.reduce((suma, valor) => suma + valor, 0) / valores.length;
  const varianza = valores.reduce((suma, valor) => suma + (valor - media) ** 2, 0) / (valores.length - 1);
  return { media, error: Math.sqrt(varianza / valores.length), desviacion: Math.sqrt(varianza) };
}

export interface Medida {
  readonly servidores: number;
  readonly puntos: number;
  readonly circulos: number;
  /** Lo que mide el tramo de un servidor, en partes de lo justo. Su media es 1. */
  readonly parte: Resumen;
  /** Lo que le toca al más cargado, en partes de lo justo. */
  readonly mayor: Resumen;
  /** Fracción de fotos que se mueven al llegar uno más, con el círculo y con el resto. */
  readonly muevenCirculo: Resumen;
  readonly muevenResto: Resumen;
  /** Fotos que con el círculo han acabado en un servidor que ya estaba. */
  readonly deViejoAViejo: number;
}

const FOTOS = 200;

export function medir(servidores: number, puntos: number, circulos: number, semilla: number): Medida {
  let azar = crearAzar(semilla);
  const partes: number[] = [];
  const mayores: number[] = [];
  const muevenCirculo: number[] = [];
  const muevenResto: number[] = [];
  let deViejoAViejo = 0;
  for (let vuelta = 0; vuelta < circulos; vuelta += 1) {
    const tirada = tirarEntero(azar, 0, 2 ** 31);
    ({ azar } = tirada);
    const nombres = Array.from({ length: servidores + 1 }, (_, orden) => `${tirada.valor}-${orden}`);
    const viejos = nombres.slice(0, -1);
    const nuevo = nombres.at(-1) ?? '';
    const antes = circuloDe(viejos.map((id) => ({ id, colocados: puntos })));
    const despues = circuloDe(nombres.map((id) => ({ id, colocados: puntos })));

    const suyas = new Map<string, number>();
    antes.forEach(({ servidor }, indice) => {
      suyas.set(servidor, (suyas.get(servidor) ?? 0) + anchoDelTramo(antes, indice));
    });
    const relativas = [...suyas.values()].map((ancho) => (ancho * servidores) / VUELTA);
    // El primero de la lista, no el primero del círculo: el que contiene la posición 0 suele tener el tramo ancho.
    partes.push(((suyas.get(viejos[0] ?? '') ?? 0) * servidores) / VUELTA);
    mayores.push(Math.max(...relativas));

    let conCirculo = 0;
    let conResto = 0;
    for (let foto = 0; foto < FOTOS; foto += 1) {
      const posicion = posicionDe(`foto-${foto + 1}`);
      const deAntes = antes[sucesor(antes, posicion)]?.servidor;
      const deAhora = despues[sucesor(despues, posicion)]?.servidor;
      if (deAntes !== deAhora) {
        conCirculo += 1;
        if (deAhora !== nuevo) deViejoAViejo += 1;
      }
      // El resto no depende de los nombres: para que cada vuelta sea otro sorteo, se cambian las posiciones.
      const suya = tirarEntero(azar, 0, VUELTA - 1);
      ({ azar } = suya);
      if (servidoresPorResto(viejos, suya.valor, 1)[0] !== servidoresPorResto(nombres, suya.valor, 1)[0]) {
        conResto += 1;
      }
    }
    muevenCirculo.push(conCirculo / FOTOS);
    muevenResto.push(conResto / FOTOS);
  }
  return {
    servidores,
    puntos,
    circulos,
    parte: resumir(partes),
    mayor: resumir(mayores),
    muevenCirculo: resumir(muevenCirculo),
    muevenResto: resumir(muevenResto),
    deViejoAViejo,
  };
}

/**
 * Las fotos que guarda el primer servidor de la lista, en círculos con los puntos echados al azar y las fotos
 * también. Se cuentan sin usar el motor: se miran todos los puntos y se ordenan por lo que hay que avanzar.
 */
export function medirCarga(
  pesos: readonly number[],
  copias: number,
  fotos: number,
  circulos: number,
  semilla: number,
): Resumen {
  let azar = crearAzar(semilla);
  const posicion = (): number => {
    const tirada = tirarEntero(azar, 0, VUELTA - 1);
    ({ azar } = tirada);
    return tirada.valor;
  };
  const cargas = Array.from({ length: circulos }, () => {
    const puntos = pesos.flatMap((cuantos, quien) =>
      Array.from({ length: cuantos }, () => ({ quien, donde: posicion() })),
    );
    let suyas = 0;
    for (let foto = 0; foto < fotos; foto += 1) {
      const desde = posicion();
      const avance = pesos.map((_, quien) =>
        Math.min(
          ...puntos
            .filter((punto) => punto.quien === quien)
            .map(({ donde }) => (donde - desde + VUELTA) % VUELTA),
        ),
      );
      if (avance.filter((otro) => otro < (avance[0] ?? VUELTA)).length < copias) suyas += 1;
    }
    return suyas;
  });
  return resumir(cargas);
}
