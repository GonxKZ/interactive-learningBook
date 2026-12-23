// Lo que tienen en común todos los análisis de flujo de datos.
import { de, predecesores, sucesores } from './grafo.ts';
import { escribirFinal, escribirInstruccion, type Bloque } from './ir.ts';
import type { Final, Funcion } from './ir.ts';

/** Una instrucción, o el salto con el que acaba un bloque. */
export type Linea = {
  numero: number;
  texto: string;
  destino: string | null;
  operacion: string;
  operandos: string[];
};

// region: analisis
export type Analisis<Hecho> = {
  hacia: 'delante' | 'atras';
  /** Lo que se supone de cada bloque antes de mirar nada. */
  alEmpezar: Hecho;
  /** Lo que se sabe por donde se entra: el principio, o cada `devuelve`. */
  enElBorde: Hecho;
  junta: (uno: Hecho, otro: Hecho) => Hecho;
  cruza: (linea: Linea, hecho: Hecho) => Hecho;
  iguales: (uno: Hecho, otro: Hecho) => boolean;
  escribe: (hecho: Hecho) => string;
};
// endregion

const loQueLee = (final: Final): string[] => {
  if (final.clase === 'salta') return [];
  return [final.clase === 'si' ? final.condicion : final.valor];
};

/** Las líneas de cada bloque, contadas desde la cabecera. */
export function lineasDe({ bloques }: Funcion): Map<string, Linea[]> {
  const lineas = new Map<string, Linea[]>();
  let numero = 1;
  for (const { nombre, instrucciones, final } of bloques) {
    numero += 1; // la etiqueta
    const suyas = instrucciones.map((i) => ({
      numero: (numero += 1),
      texto: escribirInstruccion(i),
      destino: i.destino,
      operacion: i.operacion,
      operandos: i.operandos,
    }));
    const ultima = {
      numero: (numero += 1),
      texto: escribirFinal(final),
      destino: null,
      operacion: final.clase,
      operandos: loQueLee(final),
    };
    lineas.set(nombre, [...suyas, ultima]);
  }
  return lineas;
}

/** De qué bloques depende cada uno, según hacia dónde vaya el análisis. */
export function anterioresDe(
  bloques: Bloque[],
  hacia: 'delante' | 'atras',
): Map<string, string[]> {
  if (hacia === 'delante') return predecesores(bloques);
  return new Map(bloques.map((b) => [b.nombre, sucesores(b.final)]));
}

export type Solucion<Hecho> = {
  /** Lo que le llega a cada bloque y lo que deja, en el sentido del análisis. */
  llega: Map<string, Hecho>;
  deja: Map<string, Hecho>;
  evaluados: string[];
};

/** Prepara la evaluación de un bloque. Dice si lo que deja ha cambiado. */
export function evaluador<Hecho>(
  funcion: Funcion,
  analisis: Analisis<Hecho>,
): { evalua: (bloque: string) => boolean; hasta: Solucion<Hecho> } {
  const { bloques } = funcion;
  const lineas = lineasDe(funcion);
  const antes = anterioresDe(bloques, analisis.hacia);
  const borde = (nombre: string): boolean =>
    analisis.hacia === 'delante'
      ? nombre === bloques[0]?.nombre
      : de(antes, nombre).length === 0;
  const llega = new Map<string, Hecho>();
  const deja = new Map(bloques.map((b) => [b.nombre, analisis.alEmpezar]));
  const evaluados: string[] = [];

  // region: evalua
  function evalua(bloque: string): boolean {
    const vienen = de(antes, bloque).map((otro) => de(deja, otro));
    if (borde(bloque)) vienen.push(analisis.enElBorde);
    let hecho = vienen.reduce(analisis.junta);
    llega.set(bloque, hecho);
    const suyas = de(lineas, bloque);
    for (const linea of analisis.hacia === 'atras'
      ? suyas.toReversed()
      : suyas)
      hecho = analisis.cruza(linea, hecho);
    const cambia = !analisis.iguales(hecho, de(deja, bloque));
    deja.set(bloque, hecho);
    evaluados.push(bloque);
    return cambia;
  }
  // endregion
  return { evalua, hasta: { llega, deja, evaluados } };
}

/** Lo que se sabe justo antes de cada línea, por su número. */
export function antesDeCada<Hecho>(
  funcion: Funcion,
  analisis: Analisis<Hecho>,
  { llega }: Solucion<Hecho>,
): Map<number, Hecho> {
  const antes = new Map<number, Hecho>();
  const atras = analisis.hacia === 'atras';
  for (const [bloque, lineas] of lineasDe(funcion)) {
    let hecho = de(llega, bloque);
    for (const linea of atras ? lineas.toReversed() : lineas) {
      const cruzado = analisis.cruza(linea, hecho);
      antes.set(linea.numero, atras ? cruzado : hecho);
      hecho = cruzado;
    }
  }
  return antes;
}
