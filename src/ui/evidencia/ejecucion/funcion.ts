/**
 * Dónde empieza la función que hay en una línea, para que el listado no arranque a mitad del cuerpo. Vale para C y
 * para los lenguajes que abren sus funciones con una llave; en los demás se queda la línea que se le da.
 */

/** Sin comentarios ni textos, que pueden llevar llaves. Las líneas siguen siendo las mismas. */
function soloCodigo(texto: string): readonly string[] {
  return texto
    .replaceAll(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/gu, (trozo) =>
      trozo.replaceAll(/[^\n]/gu, ' '),
    )
    .split(/\r?\n/u);
}

/** Las llaves que están abiertas al empezar una línea: en qué línea se abrió cada una. */
function abiertasEn(codigo: readonly string[], numero: number): readonly number[] {
  const abiertas: number[] = [];
  for (const [i, linea] of codigo.slice(0, numero - 1).entries()) {
    for (const [llave] of linea.matchAll(/[{}]/gu)) {
      if (llave === '{') abiertas.push(i + 1);
      else abiertas.pop();
    }
  }
  return abiertas;
}

/** La cabecera puede ir en varias líneas: empieza detrás de lo último que quedó cerrado. */
function cabeceraDe(codigo: readonly string[], llave: number): number {
  let primera = llave;
  while (primera > 1) {
    const anterior = codigo[primera - 2]?.trim() ?? '';
    if (anterior === '' || anterior.startsWith('#') || /[;{}:]$/u.test(anterior)) break;
    primera--;
  }
  return primera;
}

/** La primera línea de la función que contiene la línea `numero`. */
export function principioDeFuncion(texto: string, numero: number): number {
  const codigo = soloCodigo(texto);
  for (const llave of abiertasEn(codigo, numero)) {
    const primera = cabeceraDe(codigo, llave);
    const cabecera = codigo.slice(primera - 1, llave).join(' ');
    const hastaLaLlave = cabecera.slice(0, cabecera.lastIndexOf('{'));
    if (/\)[^()=]*$/u.test(hastaLaLlave) && !/^\s*(?:if|for|while|switch)\b/u.test(cabecera)) return primera;
  }
  return numero;
}
