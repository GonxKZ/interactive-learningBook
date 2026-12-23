/** Lo que `<Medicion>` dibuja y lo que dice. Todos los números salen de las repeticiones guardadas. */
import type { EntornoDeMedicion, Medicion } from '#dominio/evidencia/evidencia.ts';
import { resumir } from '#dominio/evidencia/medicion.ts';
import type { Resumen } from '#dominio/evidencia/medicion.ts';
import { escritor, numeroEscrito } from '#dominio/texto/numeros.ts';
import { ejeHorizontal, ejeVertical, rotulosQueCaben } from './escala.ts';
import type { EjeHorizontal } from './escala.ts';

const redondeado = escritor({ maximumSignificantDigits: 4 });
const porciento = escritor({ maximumFractionDigits: 1 });
/** Más series no se distinguen sin colores nuevos, y el libro solo tiene uno. */
const MAXIMO_DE_SERIES = 3;

export interface PuntoPreparado {
  readonly serie: number;
  readonly repeticiones: readonly number[];
  readonly resumen: Resumen;
  /** De 0, a la izquierda, a 1. */
  readonly x: number;
}
export interface ColumnaPreparada {
  readonly rotulo: string;
  readonly sitio: number;
  readonly puntos: readonly PuntoPreparado[];
  /** Si su rótulo cabe debajo del eje en un teléfono y en una página ancha. */
  readonly seEscribe: { readonly estrecha: boolean; readonly ancha: boolean };
  readonly frase: string;
}
export interface MedicionPreparada {
  readonly pregunta: string;
  readonly magnitud: string;
  readonly unidad: string;
  readonly variable: string;
  readonly series: readonly string[];
  readonly columnas: readonly ColumnaPreparada[];
  readonly eje: EjeHorizontal;
  /** Las marcas del eje vertical, desde cero. */
  readonly marcas: readonly number[];
  readonly repeticiones: number;
  readonly condiciones: string;
  readonly amenazas: readonly string[];
}

const conUnidad = (valor: number, unidad: string): string => `${redondeado(valor)} ${unidad}`;

/** «13,4 ms; las 11 medidas van de 11,9 a 16,4 ms». */
function decirPunto({ resumen, repeticiones }: PuntoPreparado, unidad: string): string {
  const { mediana, menor, mayor } = resumen;
  if (repeticiones.length === 1) return `${conUnidad(mediana, unidad)}, medido una sola vez`;
  return `${conUnidad(mediana, unidad)}; las ${numeroEscrito(repeticiones.length)} medidas van de ${redondeado(menor)} a ${conUnidad(mayor, unidad)}`;
}

function decirColumna(
  rotulo: string,
  puntos: readonly PuntoPreparado[],
  { series, unidad }: Pick<MedicionPreparada, 'series' | 'unidad'>,
): string {
  const [unico, otro] = puntos;
  if (unico === undefined) return `Con ${rotulo} no hay ninguna medida.`;
  if (otro === undefined && series.length === 1) {
    const { intervalo } = unico.resumen;
    const seguro =
      intervalo === null
        ? ''
        : ` La mediana de verdad está entre ${redondeado(intervalo.desde)} y ${conUnidad(intervalo.hasta, unidad)}, con un ${porciento(intervalo.confianza * 100)} % de confianza.`;
    return `Con ${rotulo}, la mediana es ${decirPunto(unico, unidad)}.${seguro}`;
  }
  const cada = puntos.map((punto) => `${series[punto.serie] ?? ''}, ${decirPunto(punto, unidad)}`);
  return `Con ${rotulo}, las medianas son: ${cada.join('. Y ')}.`;
}

const fecha = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeZone: 'UTC' });
const conPunto = (frase: string): string => (/[.!?]$/u.test(frase) ? frase : `${frase}.`);
const conMayuscula = (frase: string): string => frase.charAt(0).toUpperCase() + frase.slice(1);

/** Dónde y cómo se midió. Lo que no se anotó, se dice. */
export function decirCondiciones(entorno: EntornoDeMedicion): string {
  const { procesador, sistema, compilador, opciones, aislamiento, megahercios, cargaInicial } = entorno;
  const frecuencia =
    megahercios === undefined
      ? 'No se anotó a qué frecuencia iba.'
      : `Llegó como mucho a ${numeroEscrito(megahercios)} MHz.`;
  const programas = Math.round(cargaInicial);
  const carga =
    programas <= 1
      ? 'Al empezar no había otros programas esperando.'
      : `Al empezar, ${numeroEscrito(programas)} programas querían un núcleo a la vez.`;
  return [
    `Medido el ${fecha.format(new Date(entorno.fecha))} en un ${conPunto(procesador)}`,
    frecuencia,
    conPunto(sistema),
    `Compilado con ${conPunto(`${compilador}${opciones === '' ? '' : `, ${opciones}`}`)}`,
    conPunto(conMayuscula(aislamiento)),
    carga,
  ].join(' ');
}

export function prepararMedicion(medicion: Medicion): MedicionPreparada {
  const { id, pregunta, magnitud, unidad, variable, entorno, amenazas } = medicion;
  if (medicion.series.length > MAXIMO_DE_SERIES)
    throw new Error(
      `La medición «${id}» tiene ${medicion.series.length} series y en una gráfica se distinguen ${MAXIMO_DE_SERIES}: repártela en dos`,
    );
  const series = medicion.series.map(({ nombre }) => nombre);
  const valores = medicion.series.flatMap(({ puntos }) => puntos.map(({ x }) => x));
  const eje = ejeHorizontal(valores);
  const enOrden = [...eje.sitio].sort(([, uno], [, otro]) => uno - otro);
  const rotulos = enOrden.map(([valor, sitio]) => ({
    sitio,
    texto: typeof valor === 'number' ? numeroEscrito(valor) : valor,
  }));
  // Una cifra de rótulo mide unos 7 px, y la gráfica, unos 290 en un teléfono y 470 en una página.
  const [estrecha, ancha] = [rotulosQueCaben(rotulos, 7 / 290), rotulosQueCaben(rotulos, 7 / 470)];
  // Dos series en la misma columna van una al lado de la otra.
  const separa = (eje.hueco * 0.5) / series.length;
  const columnas = enOrden.map(([valor, sitio], lugar): ColumnaPreparada => {
    const puntos = medicion.series.flatMap(({ puntos: suyos }, serie) =>
      suyos
        .filter(({ x }) => x === valor)
        .map(({ repeticiones }) => ({
          serie,
          repeticiones,
          resumen: resumir(repeticiones),
          x: sitio + (serie - (series.length - 1) / 2) * separa,
        })),
    );
    const rotulo = rotulos[lugar]?.texto ?? '';
    return {
      rotulo,
      sitio,
      puntos,
      seEscribe: { estrecha: estrecha.has(lugar), ancha: ancha.has(lugar) },
      frase: decirColumna(rotulo, puntos, { series, unidad }),
    };
  });
  const todas = medicion.series.flatMap(({ puntos }) => puntos.flatMap(({ repeticiones }) => repeticiones));
  const negativa = todas.find((una) => una < 0);
  if (negativa !== undefined)
    throw new Error(`La medición «${id}» tiene un valor negativo, ${negativa}, y el eje empieza en cero`);
  return {
    pregunta,
    magnitud,
    unidad,
    variable,
    series,
    columnas,
    eje,
    marcas: ejeVertical(Math.max(...todas)),
    repeticiones: todas.length,
    condiciones: decirCondiciones(entorno),
    amenazas,
  };
}
