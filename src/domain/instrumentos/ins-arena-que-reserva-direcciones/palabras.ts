/** Cómo se cuenta cada paso de la arena, antes de darlo y después. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Estado, Suceso } from './instrumento.ts';
import { PAGINA, PAGINAS_POR_TRAMO, TRAMO, bytes, cifra } from './medidas.ts';

export function describir(accion: Accion, { marca }: Estado): string {
  switch (accion.tipo) {
    case 'pedir':
      return `Se ${accion.bytes === 1 ? 'pide' : 'piden'} ${bytes(accion.bytes)}`;
    case 'escribir':
      return `El programa escribe en \`${accion.letra}\``;
    case 'marcar':
      return 'Se apunta el avance';
    case 'volver':
      return marca === null
        ? 'Se intenta volver a una marca'
        : `Se vuelve a la marca del byte ${cifra(marca)}`;
    case 'vaciar':
      return 'Se vacía la arena';
    case 'entregar':
      return 'Se entregan las páginas que ya no hacen falta';
  }
}

const tramosEntre = (desde: number, hasta: number): readonly string[] =>
  Array.from({ length: (hasta - desde) / TRAMO }, (_, lugar) => `tramo-${desde / TRAMO + lugar}`);

const tramosDe = (paginas: readonly number[]): readonly string[] => [
  ...new Set(paginas.map((pagina) => `tramo-${Math.floor(pagina / PAGINAS_POR_TRAMO)}`)),
];

function alPedir({ objeto, avance, antes, despues }: Suceso & { tipo: 'pide' }): Narracion {
  const { letra, inicio, mide, pedido } = objeto;
  const redondeo = mide === pedido ? '' : `, redondead${pedido === 1 ? 'o' : 'os'} a ${cifra(mide)}`;
  const mas = despues - antes;
  const permiso =
    mas === 0
      ? ''
      : ` Pasa de lo que se podía usar, y la arena compromete otros ${cifra(mas / 1024)} KiB. Todavía no hay marcos detrás.`;
  return {
    texto: `\`${letra}\` ocupa ${bytes(pedido)}${redondeo}, desde el byte ${cifra(inicio)}. El avance pasa a ${cifra(avance)}.${permiso}`,
    piezas: [
      `objeto-${letra}`,
      'objetos',
      'avance',
      ...(mas === 0 ? [] : ['comprometido', ...tramosEntre(antes, despues)]),
    ],
  };
}

function losMarcos(paginas: number, nuevos: number): string {
  if (nuevos === 0)
    return paginas === 1
      ? 'La página ya tenía marco, y no hace falta más.'
      : 'Todas tenían marco, y no hace falta más.';
  if (paginas === 1) return 'La página no tenía marco, y llega con un fallo de página.';
  if (nuevos === 1) return 'Una no tenía marco, y llega con un fallo de página.';
  return `${nuevos === paginas ? 'Ninguna tenía' : `${nuevos} no tenían`} marco, y cada una llega con un fallo de página.`;
}

function alEscribir({ objeto, paginas, nuevas }: Suceso & { tipo: 'escribe' }): Narracion {
  const donde = paginas === 1 ? 'que está en una sola página' : `que ocupa ${paginas} páginas`;
  return {
    texto: `El programa escribe \`${objeto.letra}\` entero, ${donde}. ${losMarcos(paginas, nuevas.length)}`,
    piezas: [
      `objeto-${objeto.letra}`,
      ...(nuevas.length === 0 ? [] : ['residente']),
      ...tramosDe(nuevas),
      ...nuevas.map((pagina) => `pagina-${pagina}`),
    ],
  };
}

/** Con más objetos que estos se dice cuántos son, y no cómo se llaman. */
const MUCHOS = 4;

const FILA = new Intl.ListFormat('es');
const enFila = (letras: readonly string[]): string => FILA.format(letras.map((letra) => `\`${letra}\``));

function alRetroceder({
  tipo,
  avance,
  sueltos,
  habiaMarca,
}: Suceso & { tipo: 'vuelve' | 'vacia' }): Narracion {
  const donde = tipo === 'vacia' ? 'La arena se vacía' : 'La arena vuelve a la marca';
  const quien = sueltos.length > MUCHOS ? `${sueltos.length} objetos` : enFila(sueltos);
  return {
    texto: `${donde} y el avance pasa a ${cifra(avance)}. ${sueltos.length === 1 ? 'Deja' : 'Dejan'} de contar ${quien}, y los marcos se quedan donde estaban.`,
    piezas: [
      'avance',
      'objetos',
      ...sueltos.map((letra) => `objeto-${letra}`),
      ...(habiaMarca ? ['marca'] : []),
    ],
  };
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'pide':
      return alPedir(suceso);
    case 'escribe':
      return alEscribir(suceso);
    case 'marca':
      return {
        texto: `La marca se queda en el byte ${cifra(suceso.avance)}, donde está el avance.`,
        piezas: ['marca'],
      };
    case 'vuelve':
    case 'vacia':
      return alRetroceder(suceso);
    case 'entrega': {
      const { paginas } = suceso;
      const cuantas = paginas.length === 1 ? 'la página' : `las ${paginas.length} páginas`;
      return {
        texto: `\`madvise\` entrega al sistema operativo ${cuantas} que ya no usa nadie, ${cifra((paginas.length * PAGINA) / 1024)} KiB. Las direcciones siguen comprometidas.`,
        piezas: ['residente', ...tramosDe(paginas), ...paginas.map((pagina) => `pagina-${pagina}`)],
      };
    }
    case 'no-cabe':
      return {
        texto: `No cabe. De las direcciones reservadas quedan ${bytes(suceso.quedan)} y se piden ${cifra(suceso.bytes)}.`,
      };
    case 'no-existe':
      return { texto: `No hay ningún objeto que se llame \`${suceso.letra}\`.` };
    case 'ya-escrito':
      return {
        texto: `\`${suceso.letra}\` ya estaba escrito. Sus páginas tienen marco y no pasa nada nuevo.`,
      };
    case 'nada-que-entregar':
      return {
        texto: `No hay nada que entregar. ${suceso.hayMarcos ? 'Todas las páginas con marco están antes del avance' : 'Todavía no hay ninguna página con marco'}.`,
      };
    case 'medida-imposible':
      return { texto: 'Aquí se piden bytes enteros, al menos 1.' };
    case 'en-la-marca':
      return { texto: 'El avance ya estaba en la marca, así que no se suelta nada.', piezas: ['marca'] };
    case 'sin-marca':
      return { texto: 'No hay ninguna marca apuntada a la que volver.' };
    case 'marca-repetida':
      return { texto: 'La marca ya está en ese byte.' };
    case 'ya-vacia':
      return { texto: 'La arena ya está vacía.' };
  }
}
