/**
 * Mediciones: si las que hay guardadas se pueden enseñar y qué se puede decir de unas repeticiones.
 *
 * Los números salen de `medidas.json` y las palabras, del manifiesto: así corregir la pregunta no obliga a medir
 * otra vez.
 */
import { delatoresEn } from './defectos.ts';
import type { CarpetaDeEjemplo, Guardado } from './defectos.ts';
import type { ManifiestoDeEjemplo, Medicion } from './evidencia.ts';
import { cambiosEntre } from './huella.ts';

export interface CarpetaDeMedicion extends Pick<CarpetaDeEjemplo, 'id' | 'resultado' | 'nombresDeLaMaquina'> {
  readonly manifiesto: ManifiestoDeEjemplo;
  readonly medidas: Guardado<Medicion>;
  /** La huella de lo que se mide hoy. `null` si falta algún archivo o el ejemplo no mide nada. */
  readonly huella: CarpetaDeEjemplo['huella'];
}

/** La medición con las palabras que tiene hoy su manifiesto. */
export function conPalabrasDeHoy(medicion: Medicion, { medicion: palabras }: ManifiestoDeEjemplo): Medicion {
  if (palabras === undefined) return medicion;
  const { pregunta, magnitud, unidad, variable, amenazas } = palabras;
  return { ...medicion, pregunta, magnitud, unidad, variable, amenazas };
}

/** Los números que ha escrito un programa, contados: el mismo puede salir varias veces. */
function numerosDe(salida: string): Map<number, number> {
  const cuenta = new Map<number, number>();
  for (const [texto] of salida.matchAll(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gu)) {
    const numero = Number(texto);
    cuenta.set(numero, (cuenta.get(numero) ?? 0) + 1);
  }
  return cuenta;
}

/** Repeticiones que no ha escrito el programa que mide. */
function inventadas(medidas: Medicion, salida: string): readonly number[] {
  const quedan = numerosDe(salida);
  return medidas.series
    .flatMap(({ puntos }) => puntos.flatMap(({ repeticiones }) => repeticiones))
    .filter((repeticion) => {
      const hay = quedan.get(repeticion) ?? 0;
      quedan.set(repeticion, hay - 1);
      return hay <= 0;
    });
}

export function defectosDeMedicion(carpeta: CarpetaDeMedicion): readonly string[] {
  const { id, manifiesto, medidas, huella, resultado } = carpeta;
  const { medicion } = manifiesto;
  if (medicion === undefined) {
    return medidas.estado === 'falta'
      ? []
      : ['hay un medidas.json, pero el manifiesto no mide nada: bórralo o escribe la clave «medicion»'];
  }
  if (!manifiesto.pasos.some((paso) => paso.id === medicion.paso))
    return [`mide el paso «${medicion.paso}», que no existe`];
  const deDonde = `las repeticiones que escribe el paso «${medicion.paso}»`;
  if (medidas.estado === 'falta') return [`falta medidas.json, con ${deDonde}`];
  if (medidas.estado === 'ilegible') return [`medidas.json no se puede leer (${medidas.motivo})`];
  const guardada = medidas.valor;
  if (guardada.id !== id) return [`medidas.json es de «${guardada.id}»`];
  if (huella !== null && guardada.huella !== huella.valor) {
    const cambios = guardada.huellas === undefined ? [] : cambiosEntre(guardada.huellas, huella.fuentes);
    const motivo =
      cambios.length === 0 ? 'ha cambiado el manifiesto o alguno de sus archivos' : cambios.join(', ');
    return [`medidas.json es de una versión anterior del ejemplo (${motivo}): vuelve a guardar ${deDonde}`];
  }

  const defectos: string[] = [];
  const paso =
    resultado.estado === 'leido' ? resultado.valor.pasos.find((uno) => uno.id === medicion.paso) : undefined;
  if (paso !== undefined) {
    const [primera, ...otras] = inventadas(guardada, paso.salida);
    if (primera !== undefined)
      defectos.push(
        `medidas.json tiene ${otras.length === 0 ? 'una repetición' : `${String(otras.length + 1)} repeticiones`} que el paso «${paso.id}» no escribió, como ${String(primera)}: vuelve a guardar ${deDonde}`,
      );
  }
  for (const { nombre, puntos } of guardada.series) {
    const vistos = new Set(puntos.map(({ x }) => x));
    if (vistos.size < puntos.length) defectos.push(`la serie «${nombre}» tiene dos puntos en el mismo sitio`);
  }
  const textos = [
    ...Object.values(guardada.entorno).map(String),
    ...guardada.series.map(({ nombre }) => nombre),
  ];
  for (const delator of new Set(delatoresEn(textos, carpeta.nombresDeLaMaquina))) {
    defectos.push(`medidas.json guarda ${delator}`);
  }
  return defectos;
}

// — Qué se puede decir de unas repeticiones ——————————————————————————————————————————

export interface Resumen {
  readonly mediana: number;
  readonly menor: number;
  readonly mayor: number;
  /** Entre qué dos repeticiones está la mediana de verdad, y con cuánta confianza. `null` si hay pocas. */
  readonly intervalo: { readonly desde: number; readonly hasta: number; readonly confianza: number } | null;
}

const CONFIANZA = 0.95;

/**
 * La mediana y su intervalo, sin suponer qué forma tienen los datos.
 *
 * Cada repetición cae por debajo de la mediana de verdad con probabilidad 1/2, así que cuántas caen por debajo sigue
 * una binomial. El intervalo va de la repetición k a la k-ésima por el final, con la k mayor que da el 95 %. Con
 * menos de seis no hay ninguna.
 */
export function resumir(repeticiones: readonly [number, ...number[]]): Resumen {
  const enOrden = repeticiones.toSorted((uno, otro) => uno - otro);
  const cuantas = enOrden.length;
  const en = (lugar: number): number => enOrden[lugar] ?? repeticiones[0];
  let [k, fuera, confianza] = [0, 0, 0];
  // Probabilidad de que caigan exactamente k por debajo, de k en k.
  let exacta = 0.5 ** cuantas;
  while (k < Math.floor(cuantas / 2)) {
    fuera += exacta;
    if (1 - 2 * fuera < CONFIANZA) break;
    confianza = 1 - 2 * fuera;
    exacta = (exacta * (cuantas - k)) / (k + 1);
    k += 1;
  }
  return {
    mediana: (en(Math.floor((cuantas - 1) / 2)) + en(Math.ceil((cuantas - 1) / 2))) / 2,
    menor: en(0),
    mayor: en(cuantas - 1),
    intervalo: k === 0 ? null : { desde: en(k - 1), hasta: en(cuantas - k), confianza },
  };
}
