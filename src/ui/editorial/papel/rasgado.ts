/**
 * Por dónde se rasga una tira de papel que lleva una frase escrita. El rasgón baja de derecha a izquierda,
 * siempre entre dos palabras: cada una se queda entera en su pedazo y la frase se sigue leyendo.
 *
 * Es una función pura de dónde ha puesto el navegador cada palabra. La irregularidad del borde sale de una
 * semilla, así que la misma tira se rasga igual todas las veces.
 */
import { crearAzar, tirarReal } from '#dominio/azar/azar.ts';

export interface Caja {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}
export interface Tira {
  readonly ancho: number;
  readonly alto: number;
}
export interface Punto {
  readonly x: number;
  readonly y: number;
}
export type Lado = 'izquierda' | 'derecha';

export interface Rasgon {
  /** El borde roto, de arriba abajo. */
  readonly borde: readonly Punto[];
  /** En qué pedazo se queda cada palabra, en el orden en que se dieron. */
  readonly lados: readonly Lado[];
}

/** Dónde empieza y dónde acaba el rasgón ideal, en partes del ancho de la tira. */
const ARRIBA = 0.68;
const ABAJO = 0.3;
/** Cada cuántos píxeles cambia de rumbo el borde, y cuánto se desvía: ondas anchas con dientes encima. */
const PASO = 3;
const ONDA = { cada: 6, desvio: 2.4 };
const DIENTE = 0.9;

interface Tramo {
  readonly arriba: number;
  readonly abajo: number;
  /** El hueco por el que pasa: a su izquierda y a su derecha hay palabras, o el final de la tira. */
  readonly desde: number;
  readonly hasta: number;
  readonly corte: number;
  /** Lo que se aparta de por donde pasaría si no hubiera palabras. */
  readonly desvio: number;
}

const acotar = (valor: number, minimo: number, maximo: number): number =>
  Math.min(Math.max(valor, minimo), maximo);

/** Las palabras que comparten línea, de arriba abajo. */
function porLineas(palabras: readonly Caja[]): readonly (readonly Caja[])[] {
  const lineas: Caja[][] = [];
  for (const palabra of [...palabras].sort((a, b) => a.y + a.alto / 2 - (b.y + b.alto / 2))) {
    const ultima = lineas.at(-1);
    const [vecina] = ultima ?? [];
    const comparten =
      vecina !== undefined &&
      Math.abs(vecina.y + vecina.alto / 2 - (palabra.y + palabra.alto / 2)) <
        Math.min(vecina.alto, palabra.alto) / 2;
    if (comparten) ultima?.push(palabra);
    else lineas.push([palabra]);
  }
  return lineas.map((linea) => linea.toSorted((a, b) => a.x - b.x));
}

/** Los sitios por los que el rasgón puede atravesar una línea: en cada hueco, los dos lados y el ideal. */
function cortesDe(linea: readonly Caja[], tira: Tira): readonly Tramo[] {
  const arriba = Math.min(...linea.map(({ y }) => y));
  const abajo = Math.max(...linea.map(({ y, alto }) => y + alto));
  const ideal = tira.ancho * (ARRIBA + ((ABAJO - ARRIBA) * (arriba + abajo)) / 2 / tira.alto);
  return [0, ...linea.map(({ x, ancho }) => x + ancho)].flatMap((desde, i) => {
    const hasta = linea[i]?.x ?? tira.ancho;
    // Pegado a una palabra parecería que la corta: al menos un tercio del hueco a cada lado.
    const margen = Math.min(6, (hasta - desde) / 3);
    const [minimo, maximo] = [i === 0 ? 0 : desde + margen, hasta - margen];
    return [acotar(ideal, minimo, maximo), minimo, maximo].map((corte) => {
      return { arriba, abajo, desde, hasta, corte, desvio: Math.abs(corte - ideal) };
    });
  });
}

/**
 * El corte de cada línea, lo más cerca posible del ideal entre todos los que nunca bajan hacia la derecha.
 * Así, al abrirse, el pedazo de la derecha se aparta del otro sin montarse sobre ninguna palabra.
 */
function trazar(lineas: readonly (readonly Caja[])[], tira: Tira): readonly Tramo[] {
  interface Camino {
    readonly tramos: readonly Tramo[];
    readonly corte: number;
    readonly desvio: number;
  }
  const mejorDe = (caminos: readonly Camino[]): Camino =>
    caminos.reduce((mejor, camino) => (camino.desvio < mejor.desvio ? camino : mejor));
  const inicio: readonly Camino[] = [{ tramos: [], corte: tira.ancho, desvio: 0 }];
  const caminos = lineas.reduce(
    (hasta, linea) =>
      cortesDe(linea, tira).flatMap((tramo) => {
        const previos = hasta.filter(({ corte }) => corte >= tramo.corte);
        if (previos.length === 0) return [];
        const previo = mejorDe(previos);
        const desvio = previo.desvio + tramo.desvio;
        return [{ tramos: [...previo.tramos, tramo], corte: tramo.corte, desvio }];
      }),
    inicio,
  );
  return mejorDe(caminos).tramos;
}

/** Un vaivén irregular alrededor de cero, siempre el mismo para la misma semilla. */
function crearTemblor(semilla: number): () => number {
  let azar = crearAzar(semilla);
  const tirar = (): number => {
    const tirada = tirarReal(azar);
    azar = tirada.azar;
    return tirada.valor * 2 - 1;
  };
  let [pasos, desde, hasta] = [0, tirar(), tirar()];
  return () => {
    const parte = (pasos % ONDA.cada) / ONDA.cada;
    if (pasos > 0 && parte === 0) [desde, hasta] = [hasta, tirar()];
    pasos += 1;
    // Entre dos picos sube y baja como un coseno, sin esquinas; los dientes se las ponen.
    const mezcla = (1 - Math.cos(parte * Math.PI)) / 2;
    return (desde + (hasta - desde) * mezcla) * ONDA.desvio + tirar() * DIENTE;
  };
}

const redondo = (valor: number): number => Math.round(valor * 10) / 10;

export function rasgar(palabras: readonly Caja[], tira: Tira, semilla: number): Rasgon {
  const tramos = trazar(porLineas(palabras), tira);
  const temblar = crearTemblor(semilla);
  const borde: Punto[] = [{ x: redondo(Math.max(tira.ancho * ARRIBA, tramos[0]?.corte ?? 0)), y: 0 }];

  /** Avanza en pasos cortos hasta un punto, temblando sin salirse de la zona en la que puede estar. */
  const avanzar = (
    hasta: Punto,
    zona: { readonly x: readonly [number, number]; readonly y: readonly [number, number] },
  ): void => {
    const salida = borde.at(-1) ?? hasta;
    const [dx, dy] = [hasta.x - salida.x, hasta.y - salida.y];
    const largo = Math.hypot(dx, dy);
    const pasos = Math.max(1, Math.ceil(largo / PASO));
    for (let paso = 1; paso <= pasos; paso += 1) {
      const parte = paso / pasos;
      const desvio = temblar();
      // Se desvía de lado respecto a la dirección en la que va.
      borde.push({
        x: redondo(acotar(salida.x + dx * parte + (desvio * dy) / largo, ...zona.x)),
        y: redondo(acotar(salida.y + dy * parte - (desvio * dx) / largo, ...zona.y)),
      });
    }
  };

  let [salida, suelo] = [tira.ancho, 0];
  for (const [i, { arriba, abajo, desde, hasta, corte }] of tramos.entries()) {
    const margen = (hasta - desde) / 12;
    const hueco = [desde + margen, hasta - margen] as const;
    // Atraviesa la línea inclinado, sin adelantar a la de arriba ni quedarse por detrás de la de abajo.
    const inclinado = (abajo - arriba) * 0.35;
    const entrada = Math.min(acotar(corte + inclinado, ...hueco), Math.max(salida, corte));
    salida = Math.max(acotar(corte - inclinado, ...hueco), tramos[i + 1]?.corte ?? 0);
    // Entre dos líneas no hay letras y puede ir de un lado a otro; a la altura de una línea, no.
    avanzar({ x: entrada, y: arriba }, { x: [0, tira.ancho], y: [suelo, arriba] });
    borde.push({ x: redondo(entrada), y: redondo(arriba) });
    avanzar({ x: salida, y: abajo }, { x: hueco, y: [arriba, abajo] });
    suelo = abajo;
  }
  const fin = Math.min(tira.ancho * ABAJO, salida);
  avanzar({ x: fin, y: tira.alto }, { x: [0, tira.ancho], y: [suelo, tira.alto] });
  borde.push({ x: borde.at(-1)?.x ?? 0, y: tira.alto });

  const lados = palabras.map((palabra): Lado => {
    const centro = palabra.y + palabra.alto / 2;
    const suyo = tramos.find(({ arriba, abajo }) => centro >= arriba && centro <= abajo);
    return suyo !== undefined && palabra.x >= suyo.corte ? 'derecha' : 'izquierda';
  });
  return { borde, lados };
}

/** El contorno de un pedazo, para un `<path>` en las coordenadas de la tira. */
export function contorno(lado: Lado, borde: readonly Punto[], { ancho, alto }: Tira): string {
  const roto = borde.map(({ x, y }) => `L${x} ${y}`).join('');
  const esquina = lado === 'izquierda' ? 0 : ancho;
  return `M${esquina} 0${roto}L${esquina} ${alto}Z`;
}
