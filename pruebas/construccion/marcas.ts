/**
 * Las marcas que se quedan sin dibujar: un acento grave, un `[[termino]]`, una `**negrita**` o una `*cursiva*`.
 * El asterisco de «S* y R*» y los corchetes de «[K65]» son de la obra que se cita, y no cuentan. Tampoco los dos de la
 * función log**, que van detrás de su nombre y no abren nada.
 */
const MARCA = /`|\[\[|(?<![\w*])\*\*|\*\*(?=\w)|(?<![\w*])\*(?=\S)[^*\n]{1,80}(?<=\S)\*(?![\w*])/u;

/** Los atributos de C++, que se escriben entre los mismos corchetes que un término. */
const ATRIBUTO =
  /\[\[(?:nodiscard|noreturn|deprecated|fallthrough|maybe_unused|likely|unlikely|no_unique_address|assume|indeterminate)\b[^\]<]*\]\]/gu;

/**
 * Una negrita entera, que se abre y se cierra en el mismo texto, o dos asteriscos que no lo son: un puntero a un puntero en
 * C, elevar a una potencia en FORTRAN y en Python.
 */
const NEGRITA_O_ASTERISCOS = /(?<!\w)\*\*(?=\S)[^*<>"\n]{1,200}(?<=\S)\*\*|\*\*/gu;

/** Uno que no toca ninguna palabra, como el de una multiplicación o los de una cabecera que lo acepta todo. */
const ASTERISCO = /\*(?![\p{L}*])(?<![\p{L}*]\*)/gu;

/**
 * Los trozos con una marca fuera del código, tal como se leen, como los dice un lector de pantalla o como los
 * copia después la página en una ficha. Lo que va en una plantilla también cuenta: es la ficha que se abrirá al
 * tocar una palabra.
 */
export function marcasSueltas(html: string): readonly string[] {
  const titulo = /<title>(.*?)<\/title>/su.exec(html.slice(0, html.indexOf('<body')))?.[1] ?? '';
  const sinCodigo = html
    .slice(html.indexOf('<body'))
    // El texto de un programa o de su salida, tal como se copia.
    .replace(/<template id="[^"]*-texto"[^>]*>.*?<\/template>/gsu, '')
    .replace(/<(script|style|pre|code|textarea|annotation)\b[^>]*>.*?<\/\1>|<!--.*?-->/gsu, '')
    // En un dibujo, en los nombres que lo rodean y en un simulador se escribe código sin decir que lo es. Los momentos de un
    // simulador que se imprimen van aparte, en un `<noscript>`.
    .replace(
      /<(estratos-banco|noscript|svg)\b.*?<\/\1>|<a\b[^>]*\sclass="nombre"[^>]*>[^<]*<\/a>/gsu,
      (dibujo) =>
        dibujo
          .replace(NEGRITA_O_ASTERISCOS, (trozo) => (trozo === '**' ? '' : trozo))
          .replace(ATRIBUTO, '')
          .replace(ASTERISCO, ''),
    );
  const dichos = [...sinCodigo.matchAll(/\s(?:aria-label|title|alt|data-lugar)="([^"]*)"/gu)].map(
    ([, dicho = '']) => dicho,
  );
  return [titulo, ...sinCodigo.replace(/<[^>]*>/gu, '\n').split('\n'), ...dichos].filter((trozo) =>
    MARCA.test(trozo),
  );
}
