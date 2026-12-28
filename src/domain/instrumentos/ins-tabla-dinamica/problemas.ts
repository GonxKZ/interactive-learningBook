/** Los tres problemas y la tabla que sale de cada uno: qué pregunta cada casilla y desde cuáles se llega a ella. */
import { enumerar } from './texto.ts';

export interface Cosa {
  readonly pesa: number;
  readonly vale: number;
}

export interface Edicion {
  readonly tipo: 'edicion';
  readonly de: string;
  readonly a: string;
}

export interface Mochila {
  readonly tipo: 'mochila';
  readonly cabe: number;
  readonly cosas: readonly Cosa[];
}

export interface Creciente {
  readonly tipo: 'creciente';
  readonly numeros: readonly number[];
}

export type Problema = Edicion | Mochila | Creciente;

/** Una de las maneras de llegar a una casilla: desde otra, sumando algo. */
export interface Llegada {
  /** El lugar de la otra en `casillas`. */
  readonly desde: number;
  readonly suma: number;
  /** Qué se hace al venir de ahí: «quitando la c». */
  readonly como: string;
}

export interface Casilla {
  readonly fila: number;
  readonly columna: number;
  /** Qué pregunta: «de «mac» a «car»». */
  readonly pregunta: string;
  readonly valor: number;
  /** Se sabe sin calcular nada, y está escrita desde el principio. */
  readonly dada: boolean;
  /** Lo que vale sin venir de ninguna otra. `null` si siempre viene de alguna. */
  readonly sola: number | null;
  readonly llegadas: readonly Llegada[];
  /** La llegada que gana. `null` si no viene de ninguna. */
  readonly gana: number | null;
}

export interface Tabla {
  readonly filas: readonly string[];
  readonly columnas: readonly string[];
  readonly casillas: readonly Casilla[];
  /** Las casillas entre las que está la respuesta. */
  readonly finales: readonly number[];
  readonly respuesta: number;
}

type SinValor = Omit<Casilla, 'valor' | 'gana'>;

const nada = 'nada';
const entreComillas = (letras: string): string => (letras === '' ? nada : `«${letras}»`);

/** Pone los valores. Cada casilla viene detrás de las que necesita. */
function resolver(
  casillas: readonly SinValor[],
  mejor: (a: number, b: number) => boolean,
): readonly Casilla[] {
  const hechas: Casilla[] = [];
  for (const casilla of casillas) {
    let valor = casilla.sola;
    let gana: number | null = null;
    for (const [cual, { desde, suma }] of casilla.llegadas.entries()) {
      const suyo = (hechas[desde]?.valor ?? 0) + suma;
      if (valor === null || mejor(suyo, valor)) {
        valor = suyo;
        gana = cual;
      }
    }
    hechas.push({ ...casilla, valor: valor ?? 0, gana });
  }
  return hechas;
}

const menor = (a: number, b: number): boolean => a < b;
const mayor = (a: number, b: number): boolean => a > b;

function edicion(de: string, a: string): Tabla {
  const quita = Array.from(de);
  const pone = Array.from(a);
  const ancho = pone.length + 1;
  const casillas = ['', ...quita].flatMap((letra, fila) =>
    ['', ...pone].map((otra, columna): SinValor => {
      const aqui = fila * ancho + columna;
      const dada = fila === 0 || columna === 0;
      return {
        fila,
        columna,
        pregunta: `de ${entreComillas(quita.slice(0, fila).join(''))} a ${entreComillas(pone.slice(0, columna).join(''))}`,
        dada,
        sola: dada ? fila + columna : null,
        llegadas: dada
          ? []
          : [
              letra === otra
                ? { desde: aqui - ancho - 1, suma: 0, como: `dejando la ${letra}` }
                : { desde: aqui - ancho - 1, suma: 1, como: `cambiando la ${letra} por la ${otra}` },
              { desde: aqui - ancho, suma: 1, como: `quitando la ${letra}` },
              { desde: aqui - 1, suma: 1, como: `poniendo la ${otra}` },
            ],
      };
    }),
  );
  const hechas = resolver(casillas, menor);
  return {
    filas: [nada, ...quita],
    columnas: [nada, ...pone],
    casillas: hechas,
    finales: [hechas.length - 1],
    respuesta: hechas.length - 1,
  };
}

function mochila(cabe: number, cosas: readonly Cosa[]): Tabla {
  const ancho = cabe + 1;
  const casillas = [null, ...cosas].flatMap((cosa, fila) =>
    Array.from({ length: ancho }, (_, columna): SinValor => {
      const encima = (fila - 1) * ancho + columna;
      const dada = cosa === null || columna === 0;
      const conQue =
        fila === 0
          ? 'sin ninguna cosa'
          : `con ${fila === 1 ? 'la primera cosa' : `las ${fila} primeras cosas`}`;
      return {
        fila,
        columna,
        pregunta: `${conQue} y ${columna} kg`,
        dada,
        sola: dada ? 0 : null,
        llegadas: dada
          ? []
          : [
              { desde: encima, suma: 0, como: 'sin meter la última' },
              ...(cosa.pesa <= columna
                ? [{ desde: encima - cosa.pesa, suma: cosa.vale, como: `metiendo la de ${cosa.pesa} kg` }]
                : []),
            ],
      };
    }),
  );
  const hechas = resolver(casillas, mayor);
  return {
    filas: [nada, ...cosas.map(({ pesa, vale }) => `${pesa} kg\n${vale} €`)],
    columnas: Array.from({ length: ancho }, (_, kilos) => String(kilos)),
    casillas: hechas,
    finales: [hechas.length - 1],
    respuesta: hechas.length - 1,
  };
}

function creciente(numeros: readonly number[]): Tabla {
  const hechas = resolver(
    numeros.map((numero, columna) => ({
      fila: 0,
      columna,
      pregunta: `la más larga que acaba en el ${numero}`,
      dada: false,
      sola: 1,
      llegadas: numeros
        .slice(0, columna)
        .flatMap((otro, desde) => (otro < numero ? [{ desde, suma: 1, como: `detrás del ${otro}` }] : [])),
    })),
    mayor,
  );
  const mejor = Math.max(...hechas.map(({ valor }) => valor));
  return {
    filas: [''],
    columnas: numeros.map(String),
    casillas: hechas,
    finales: hechas.map((_, lugar) => lugar),
    respuesta: hechas.findIndex(({ valor }) => valor === mejor),
  };
}

export function tablaDe(problema: Problema): Tabla {
  switch (problema.tipo) {
    case 'edicion':
      return edicion(problema.de, problema.a);
    case 'mochila':
      return mochila(problema.cabe, problema.cosas);
    case 'creciente':
      return creciente(problema.numeros);
  }
}

const ganadora = ({ gana, llegadas }: Casilla): Llegada | undefined =>
  gana === null ? undefined : llegadas[gana];

/** De la respuesta hacia atrás, por la llegada que ganó en cada casilla. En el orden en que se anda. */
export function caminoDe({ casillas, respuesta }: Tabla): readonly number[] {
  const camino: number[] = [];
  let aqui: number | undefined = respuesta;
  while (aqui !== undefined) {
    camino.unshift(aqui);
    const casilla: Casilla | undefined = casillas[aqui];
    aqui = casilla === undefined ? undefined : ganadora(casilla)?.desde;
  }
  return camino;
}

/** Qué quiere decir la respuesta, en una frase. */
export function solucionDe(problema: Problema, tabla: Tabla): string {
  const camino = caminoDe(tabla);
  const vale = tabla.casillas[tabla.respuesta]?.valor ?? 0;
  const pasos = camino.flatMap((lugar) => {
    const casilla = tabla.casillas[lugar];
    const llegada = casilla === undefined ? undefined : ganadora(casilla);
    return llegada !== undefined && llegada.suma > 0 ? [llegada.como] : [];
  });
  switch (problema.tipo) {
    case 'edicion':
      return pasos.length === 0 ? 'Las dos palabras son la misma.' : `Se llega ${enumerar(pasos)}.`;
    case 'mochila':
      return pasos.length === 0 ? 'No cabe nada.' : `Se consiguen ${vale} € ${enumerar(pasos)}.`;
    case 'creciente':
      return `Es ${camino.map((lugar) => tabla.columnas[lugar] ?? '').join(', ')}.`;
  }
}
