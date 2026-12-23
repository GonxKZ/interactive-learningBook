/** La fórmula dibujada con KaTeX, al construir. Cada símbolo sale marcado para que se pueda tocar. */
import katex from 'katex';
import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';
import { repartirRotulos } from '#dominio/explicaciones/formula/rotulos.ts';
import { cambiarSimbolos, medirAOjo } from '#dominio/explicaciones/formula/simbolos.ts';

/** El resultado se marca como un símbolo más, con este nombre. */
export const RESULTADO = 'resultado';

const dibujar = (tex: string, output: 'html' | 'htmlAndMathml'): string =>
  katex.renderToString(tex, {
    displayMode: true,
    throwOnError: true,
    output,
    trust: ({ command }) => command === '\\htmlData',
    // `\htmlData` es de KaTeX y no de LaTeX, y con ella se marcan los símbolos. Lo demás se sigue vigilando.
    strict: (aviso) => (aviso === 'htmlExtension' ? 'ignore' : 'error'),
  });

const marcasDe = ({ simbolos, resultado }: Ecuacion) => [
  ...simbolos.map(({ id, tex }) => ({ id, tex })),
  { id: RESULTADO, tex: resultado.tex },
];

export interface FormulaDibujada {
  readonly letras: string;
  /** Lo mismo con un hueco para el valor de cada símbolo. */
  readonly numeros: string;
  readonly faltan: readonly string[];
}

export function dibujarFormula(ecuacion: Ecuacion): FormulaDibujada {
  const marcas = marcasDe(ecuacion);
  const { tex, faltan } = cambiarSimbolos(
    ecuacion.tex,
    marcas,
    (id, suyo) => `\\htmlData{simbolo=${id}}{${suyo}}`,
  );
  const conHuecos = cambiarSimbolos(ecuacion.tex, marcas, (id) => `\\htmlData{vale=${id}}{\\text{0}}`, true);
  return { letras: dibujar(tex, 'htmlAndMathml'), numeros: dibujar(conHuecos.tex, 'html'), faltan };
}

/** La fórmula sin marcar, para una lista. */
export const dibujarSuelta = (tex: string): string => dibujar(tex, 'htmlAndMathml');

/** Un símbolo suelto. El de una tira no se lee en voz alta, porque ya lo dice su nombre; el de una frase, sí. */
export const dibujarSimbolo = (tex: string, output: 'html' | 'htmlAndMathml' = 'html'): string =>
  katex.renderToString(tex, { output, strict: 'error' });

/** Escribe cada valor en su hueco. El navegador hace lo mismo al mover un símbolo. */
export const conValores = (html: string, valores: Readonly<Record<string, string>>): string =>
  html.replace(
    /(data-vale="([^"]+)"[^>]*>)<span class="mord text(?: mtight)?"><span class="mord(?: mtight)?">0<\/span><\/span>/gu,
    (_, abre: string, id: string) => `${abre}<span class="ec-vale">${valores[id] ?? ''}</span>`,
  );

/** La misma línea con los números más largos, que guarda el sitio sin verse. Sin marcas: ahí no se escribe nada más. */
export const moldeDe = (html: string, valores: Readonly<Record<string, string>>): string =>
  conValores(html, valores).replace(/ data-vale="[^"]*"/gu, '');

/** Lo que miden, a ojo, una eme de la fórmula más grande y una letra de un nombre. */
const EME = 28;
const LETRA = 6.8;
/** Un teléfono estrecho y una página de libro. */
const ANCHOS = { estrecha: 290, ancha: 400 } as const;

/**
 * El sitio que se guarda antes de que haya un navegador que mida: los renglones de los nombres a cada lado de la
 * fórmula, en un teléfono y en una página, y el ancho de las dos líneas para elegir su cuerpo. `numeros` son los más
 * largos que se van a escribir, para que al mover un símbolo no cambie el cuerpo.
 */
export function medidasDe(
  ecuacion: Ecuacion,
  numeros: Readonly<Record<string, string>>,
): Record<string, string> {
  const marcas = marcasDe(ecuacion);
  const { ancho, sitios } = medirAOjo(ecuacion.tex, marcas);
  const nombres = new Map(
    [...ecuacion.simbolos, { ...ecuacion.resultado, id: RESULTADO }].map((uno) => [uno.id, uno.nombre]),
  );
  const renglones = (hoja: number) => {
    const eme = Math.min(EME, hoja / ancho);
    const candidatos = [...sitios].map(([id, { x, abajo, arriba }]) => ({
      x: (hoja - ancho * eme) / 2 + x * eme,
      ancho: Math.min(hoja, (nombres.get(id) ?? '').length * LETRA),
      abajo,
      arriba,
    }));
    return repartirRotulos(
      candidatos.filter(({ abajo, arriba }) => abajo || arriba).sort((uno, otro) => uno.x - otro.x),
      hoja,
    );
  };
  const [estrecha, ancha] = [renglones(ANCHOS.estrecha), renglones(ANCHOS.ancha)];
  const conNumeros = cambiarSimbolos(ecuacion.tex, marcas, (id) => `\\text{${numeros[id] ?? ''}}`, true);
  const medida = medirAOjo(conNumeros.tex);
  return {
    '--abajo': String(ancha?.abajo ?? 0),
    '--arriba': String(ancha?.arriba ?? 0),
    '--abajo-estrecha': String(estrecha?.abajo ?? 0),
    '--arriba-estrecha': String(estrecha?.arriba ?? 0),
    '--ancho': ancho.toFixed(1),
    '--ancho-con-numeros': medida.ancho.toFixed(1),
    '--pieza-con-numeros': medida.pieza.toFixed(1),
  };
}
