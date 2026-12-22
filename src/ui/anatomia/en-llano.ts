import { aTextoPlano } from '#dominio/texto/marcado.ts';

/** Un título o un nombre sin sus marcas, para los sitios que solo admiten texto: `<title>` o `aria-label`. */
export const enLlano = (texto: string): string => aTextoPlano(texto, (id) => id);
