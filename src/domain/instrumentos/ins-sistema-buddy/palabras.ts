/** Cómo se cuenta cada paso del sistema buddy, antes de darlo y después. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { KIB_POR_PAGINA, kibDe, paginasDe, pareja } from './buddy.ts';
import type { Bloque } from './buddy.ts';
import type { Accion, Estado, Suceso, Tarea } from './instrumento.ts';

/** El terreno entero es un bloque de este orden: 16 páginas, 64 KiB. */
export const ORDEN_MAXIMO = 4;

export const idDeBloque = ({ inicio, orden }: Pick<Bloque, 'inicio' | 'orden'>): string =>
  `bloque-${inicio}-${orden}`;

export const empiezaEn = (inicio: number): number => inicio * KIB_POR_PAGINA;

const loQueFalta = (tarea: Tarea): string =>
  tarea.tipo === 'repartir' ? `buscarle sitio a \`${tarea.dueno.letra}\`` : 'juntar las dos parejas libres';

export function describir(accion: Accion, { tarea, bloques }: Estado): string {
  if (accion.tipo === 'pedir') return `Se piden ${accion.kib} KiB`;
  if (accion.tipo === 'liberar') return `Se libera \`${accion.letra}\``;
  const bloque = tarea && bloques.find(({ inicio }) => inicio === tarea.inicio);
  if (!bloque) return 'No queda nada a medias';
  if (tarea.tipo === 'juntar')
    return `Se juntan los dos bloques de ${kibDe(bloque.orden)} KiB que forman pareja`;
  return bloque.orden > tarea.orden
    ? `El bloque de ${kibDe(bloque.orden)} KiB se parte por la mitad`
    : `\`${tarea.dueno.letra}\` recibe el bloque de ${kibDe(bloque.orden)} KiB`;
}

function alPartir(bloque: Bloque): Narracion {
  const { inicio } = bloque;
  const orden = bloque.orden - 1;
  const segunda = inicio + paginasDe(orden);
  return {
    texto: `El bloque de ${kibDe(bloque.orden)} KiB se parte en dos de ${kibDe(orden)}. El que empieza en el KiB ${empiezaEn(segunda)} se queda libre.`,
    piezas: [
      idDeBloque(bloque),
      idDeBloque({ inicio, orden }),
      idDeBloque({ inicio: segunda, orden }),
      `orden-${bloque.orden}`,
      `orden-${orden}`,
      'listas',
      'terreno',
    ],
  };
}

function alJuntar(bloque: Bloque, sigue: boolean): Narracion {
  const orden = bloque.orden - 1;
  const ultimo = bloque.orden === ORDEN_MAXIMO;
  const despues = sigue
    ? 'también tiene libre a su pareja'
    : 'no puede juntarse, porque su pareja no está libre';
  return {
    texto: `Los dos bloques de ${kibDe(orden)} KiB se juntan en uno de ${kibDe(bloque.orden)}${ultimo ? ', que es el terreno entero' : `, que ${despues}`}.`,
    piezas: [
      idDeBloque({ inicio: bloque.inicio, orden }),
      idDeBloque({ inicio: pareja(bloque.inicio, orden), orden }),
      idDeBloque(bloque),
      `orden-${orden}`,
      `orden-${bloque.orden}`,
      'listas',
      'terreno',
    ],
  };
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'elige': {
      const { bloque, dueno, orden } = suceso;
      const cortes = bloque.orden - orden;
      const plan =
        cortes === 0 ? 'y es justo de ese tamaño' : `y hay que partirlo hasta llegar a ${kibDe(orden)}`;
      return {
        texto: `\`${dueno.letra}\` pide ${dueno.kib} KiB, que van en un bloque de ${kibDe(orden)}. El hueco más pequeño que sirve mide ${kibDe(bloque.orden)} KiB, ${plan}.`,
        piezas: [idDeBloque(bloque)],
      };
    }
    case 'parte':
      return alPartir(suceso.bloque);
    case 'entrega': {
      const { bloque, dueno } = suceso;
      const sobra = kibDe(bloque.orden) - dueno.kib;
      const cuenta =
        sobra === 0
          ? 'Es justo lo que había pedido.'
          : `Había pedido ${dueno.kib}, y ${sobra} se pierde${sobra === 1 ? '' : 'n'} dentro.`;
      return {
        texto: `\`${dueno.letra}\` se lleva los ${kibDe(bloque.orden)} KiB que empiezan en el KiB ${empiezaEn(bloque.inicio)}. ${cuenta}`,
        piezas: [idDeBloque(bloque), `orden-${bloque.orden}`, 'listas', 'terreno'],
      };
    }
    case 'libera': {
      const { bloque, dueno, seJunta } = suceso;
      const despues = seJunta
        ? 'Su pareja también está libre, así que van a juntarse.'
        : bloque.orden === ORDEN_MAXIMO
          ? 'Era el terreno entero.'
          : `Su pareja es la que empieza en el KiB ${empiezaEn(pareja(bloque.inicio, bloque.orden))}, y no está libre entera.`;
      return {
        texto: `\`${dueno.letra}\` libera los ${kibDe(bloque.orden)} KiB que empiezan en el KiB ${empiezaEn(bloque.inicio)}. ${despues}`,
        piezas: [idDeBloque(bloque), `orden-${bloque.orden}`, 'listas', 'terreno'],
      };
    }
    case 'junta':
      return alJuntar(suceso.bloque, suceso.sigue);
    case 'no-cabe': {
      const { kib, orden, libres } = suceso;
      const medida =
        kib === kibDe(orden) ? `${kib} KiB` : `${kib} KiB, que necesitan un bloque de ${kibDe(orden)}`;
      return {
        texto: `No hay sitio para ${medida}. Quedan libres ${libres} KiB, y ningún bloque es bastante grande.`,
        piezas: ['sin-servir'],
      };
    }
    case 'a-medias':
      return { texto: `Antes hay que terminar lo que está a medias: ${loQueFalta(suceso.tarea)}.` };
    case 'medida-imposible':
      return { texto: `Aquí se piden KiB enteros, de 1 a ${kibDe(ORDEN_MAXIMO)}.` };
    case 'no-existe':
      return { texto: `No hay ningún bloque que se llame \`${suceso.letra}\`.` };
    case 'nada-a-medias':
      return { texto: 'No hay nada a medias.' };
  }
}
