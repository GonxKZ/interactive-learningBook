/**
 * Los trozos con un acento grave fuera del código, tal como se leen o como los dice un lector de pantalla.
 * Lo que va en una plantilla también cuenta: es la ficha que se abrirá al tocar una palabra.
 */
export function acentosSueltos(html: string): readonly string[] {
  const sinCodigo = html
    .slice(html.indexOf('<body'))
    .replace(/<(script|style|pre|code|annotation)\b[^>]*>.*?<\/\1>|<!--.*?-->/gsu, '');
  const dichos = [...sinCodigo.matchAll(/\s(?:aria-label|title|alt)="([^"]*)"/gu)].map(
    ([, dicho = '']) => dicho,
  );
  return [...sinCodigo.replace(/<[^>]*>/gu, '\n').split('\n'), ...dichos].filter((trozo) =>
    trozo.includes('`'),
  );
}
