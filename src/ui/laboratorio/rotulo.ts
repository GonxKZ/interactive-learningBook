/** Cuánto ocupa el rótulo de cada historia. La hoja de estilos se lo quita al dibujo, para que quepan juntos en su página. */
import type { CSSProperties } from 'react';
import { analizarMarcado } from '#dominio/texto/marcado.ts';

/** Lo que miden las letras de la prosa en negrita, en veces su cuerpo. Va por grupos, con lo que mide la más ancha. */
const GRUPOS: readonly (readonly [letras: RegExp, ancho: number])[] = [
  [/[.,:;'’|!ijlftIí]/u, 0.39],
  [/[-rs()[\]{}«»/]/u, 0.54],
  [/[aácegkvxyzéJ]/u, 0.58],
  [/[\dbdhnopquñóúüEFLPSTZ]/u, 0.61],
  [/[mwM]/u, 0.9],
  [/[W…−+=<>×]/u, 1],
];
/** La de las demás, que son las otras mayúsculas. */
const MAYUSCULA = 0.76;
const ESPACIO = 0.3;
/** Un espacio de los que no dejan partir el renglón, como el de «8 192», va con su palabra. */
const SEPARA = /[^\S\u00a0\u202f]/u;
/** Las del código miden todas lo mismo, y los signos que no son letras, como «…» o «→», el doble. */
const DE_CODIGO = 0.45;
const PRIMER_SIGNO = 0x2000;

const anchoDeLetra = (letra: string): number =>
  GRUPOS.find(([letras]) => letras.test(letra))?.[1] ?? MAYUSCULA;

const anchoEnCodigo = (letra: string): number =>
  (letra.codePointAt(0) ?? 0) < PRIMER_SIGNO ? DE_CODIGO : 2 * DE_CODIGO;

/** Lo que mide cada palabra. Una puede llevar un trozo de código pegado a otro de prosa. */
function palabrasDe(texto: string): readonly number[] {
  const palabras = [0];
  for (const uno of analizarMarcado(texto).fragmentos) {
    const escrito = uno.clase === 'termino' ? (uno.texto ?? uno.id) : uno.texto;
    for (const letra of escrito) {
      if (SEPARA.test(letra)) palabras.push(0);
      else
        palabras.push(
          (palabras.pop() ?? 0) + (uno.clase === 'codigo' ? anchoEnCodigo(letra) : anchoDeLetra(letra)),
        );
    }
  }
  return palabras.filter((mide) => mide > 0);
}

function renglonesCon(ancho: number, palabras: readonly number[]): number {
  let [renglones, van] = [1, 0];
  for (const mide of palabras) {
    const conEsta = van === 0 ? mide : van + ESPACIO + mide;
    if (conEsta <= ancho) {
      van = conEsta;
      continue;
    }
    if (van > 0) renglones += 1;
    // Una palabra más larga que el renglón se parte y sigue en el siguiente.
    const enteros = Math.max(0, Math.ceil(mide / ancho) - 1);
    renglones += enteros;
    van = mide - enteros * ancho;
  }
  return renglones;
}

const CENTESIMA = 0.01;

/** El ancho con el que el texto cabe en `renglones` o menos, en veces su cuerpo. */
export function anchoPara(texto: string, renglones: number): number {
  const palabras = palabrasDe(texto);
  let [noBasta, basta] = [0, palabras.reduce((suma, mide) => suma + ESPACIO + mide, 0)];
  while (basta - noBasta > CENTESIMA) {
    const medio = (noBasta + basta) / 2;
    if (renglonesCon(medio, palabras) <= renglones) basta = medio;
    else noBasta = medio;
  }
  return Math.ceil(basta / CENTESIMA) * CENTESIMA;
}

type SitioDelRotulo = CSSProperties & Readonly<Record<'--en-uno' | '--en-dos' | '--en-tres', string>>;

/** El ancho que hace falta para que ningún rótulo pase de uno, de dos o de tres renglones. Manda el más largo. */
export function sitioDelRotulo(rotulos: readonly string[]): SitioDelRotulo {
  const en = (renglones: number): string =>
    `${Math.max(0, ...rotulos.map((rotulo) => anchoPara(rotulo, renglones))).toFixed(2)}em`;
  return { '--en-uno': en(1), '--en-dos': en(2), '--en-tres': en(3) };
}
