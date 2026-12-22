/** Lo que un titular puede llevar también en el índice. Un enlace no: allí el titular entero ya es uno. */
const PASAN = /^<\/?(?:code|em|strong|sub|sup)>$|^<span class="entero">$|^<\/span>$/u;

/**
 * Cada apartado del capítulo, por su dirección, con su titular tal como sale en el texto: el índice conserva
 * así la letra de código. Uno con fórmulas se queda fuera, y en el índice va su texto a secas.
 */
export function titularesDe(html: string): ReadonlyMap<string, string> {
  const titulares = [...html.matchAll(/<h([23])\b[^>]*?\bid="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/gu)];
  return new Map(
    titulares.flatMap(([, , direccion = '', dentro = '']) => {
      const etiquetas = dentro.match(/<[^>]+>/gu) ?? [];
      const limpio = etiquetas.every((una) => PASAN.test(una) || /^<\/?a\b/u.test(una));
      return limpio ? [[direccion, dentro.replace(/<\/?a\b[^>]*>/gu, '')] as const] : [];
    }),
  );
}
