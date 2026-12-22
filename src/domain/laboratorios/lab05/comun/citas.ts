/** Cómo se escriben dentro de una frase un apartado de la norma y un trozo de código. */

/** Un apartado de la norma como se cita en un texto: «`[dcl.fct]` ¶5». Sin el código, `[` abriría un término. */
export const citar = (regla: string): string =>
  regla.replace(/\[[a-z0-9.]+\]/gu, (apartado) => `\`${apartado}\``);

export const codigo = (texto: string): string =>
  `\`${texto.replace(/`/gu, "'").replace(/\s+/gu, ' ').trim()}\``;
