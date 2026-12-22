/** Las medidas del dibujo de una secuencia, y lo que se comprueba de sus datos al construir. */
import type { Medidas, Trozo } from '#dominio/explicaciones/orden/trazado.ts';
import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

/**
 * En `rem`. Un tramo de 26 deja sitio en una página de libro para el título, los nombres y la explicación. La fila y
 * el hueco son múltiplos de medio `rem`, que es lo que tarda en repetirse el rayado de una espera: así no se corta.
 */
export const MEDIDAS: Medidas = { fila: 1.5, hueco: 1, pagina: 26 };

/** Lo que hay del centro de una barra a su borde, en píxeles. */
const MEDIA_BARRA = 6;

/**
 * El recuadro de un trozo de flecha: porcentajes para el sitio y unos píxeles para que empiece y acabe en el borde de
 * las barras. Entre los dos extremos se reparten, y así los trozos de una flecha larga siguen encajando.
 */
export function recuadroDe({ x1, y1, x2, y2, desde, hasta, saleDeBarra, llegaABarra }: Trozo): string {
  const sentido = Math.sign(x2 - x1);
  const [sale, llega] = [saleDeBarra ? MEDIA_BARRA : 0, llegaABarra ? MEDIA_BARRA : 0];
  const corrido = (parte: number): number => sentido * (sale - (sale + llega) * parte);
  const [uno, otro] = [
    { x: x1, px: corrido(desde) },
    { x: x2, px: corrido(hasta) },
  ];
  const [izquierda, derecha] = sentido < 0 ? [otro, uno] : [uno, otro];
  const px = (cuanto: number): string => `${Number(cuanto.toFixed(3))}px`;
  return [
    `left:calc(${izquierda.x}% + ${px(izquierda.px)})`,
    `width:calc(${derecha.x - izquierda.x}% + ${px(derecha.px - izquierda.px)})`,
    `top:${y1}%`,
    `height:${y2 - y1}%`,
  ].join(';');
}

/** La cruz de lo que se pierde, en un cuadro de ese lado. */
export const cruzDe = (lado: number): string => `M1 1L${lado - 1} ${lado - 1}M${lado - 1} 1L1 ${lado - 1}`;

export interface Defecto {
  readonly problema: string;
  readonly que: string;
}

/** Lo que no se podría dibujar: alguien que no está, un final antes del principio o dos cosas con un nombre. */
export function defectosDe({ participantes, intercambios, actividades }: Secuencia): readonly Defecto[] {
  const estan = new Set(participantes.map(({ id }) => id));
  const vistos = new Set<string>();
  const defectos: Defecto[] = [];
  const todos = [
    ...intercambios.map(({ id, de, a, sale, llega }) => ({
      id,
      quienes: [de, a],
      desde: sale,
      hasta: llega ?? sale,
    })),
    ...actividades.map(({ id, de, desde, hasta }) => ({ id, quienes: [de], desde, hasta })),
  ];
  for (const { id, quienes, desde, hasta } of todos) {
    for (const quien of quienes)
      if (!estan.has(quien))
        defectos.push({
          problema: `«${id}» habla de «${quien}», que no participa`,
          que: `Se esperaba uno de estos: ${[...estan].join(', ')}.`,
        });
    if (quienes.length === 2 && quienes[0] === quienes[1])
      defectos.push({
        problema: `en «${id}», «${quienes[0] ?? ''}» se habla a sí mismo`,
        que: 'Se esperaba una actividad, que es lo que alguien hace por su cuenta.',
      });
    if (hasta < desde)
      defectos.push({
        problema: `«${id}» acaba antes de empezar`,
        que: 'Se esperaba un final igual o posterior al principio.',
      });
    if (vistos.has(id))
      defectos.push({
        problema: `hay dos pasos que se llaman «${id}»`,
        que: 'Se esperaba un id distinto para cada uno.',
      });
    vistos.add(id);
  }
  return defectos;
}

/** Un trozo que se queda como está (código, un enlace a un término o algo ya escapado) o un corchete suelto. */
const CORCHETES = /`[^`]*`|\[\[[^[\]]*\]\]|\\.|[[\]]/gu;

/** En un rótulo, el corchete de «palabra[0]» es un corchete y no una marca a medio escribir. */
export const conCorchetes = (texto: string): string =>
  texto.replace(CORCHETES, (trozo) => (trozo === '[' || trozo === ']' ? `\\${trozo}` : trozo));
