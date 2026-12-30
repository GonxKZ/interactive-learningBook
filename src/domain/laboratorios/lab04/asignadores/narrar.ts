/** Cada movimiento de un asignador, contado en una o dos frases. */
import { cantidad, numero, tamano } from '../comun/textos.ts';
import type { Hecho } from './terreno.ts';

const enBytes = (cuantos: number): string => cantidad(cuantos, 'byte', 'bytes');
const elByte = (posicion: number): string => `el byte ${numero(posicion)}`;

function contarBusqueda(hecho: Extract<Hecho, { tipo: 'mira' }>): string {
  const { desde, bytes, necesita, veredicto } = hecho;
  const hueco = `El hueco d${elByte(desde)} mide ${numero(bytes)} y hacen falta ${numero(necesita)}.`;
  switch (veredicto) {
    case 'pequeno':
      return `${hueco} No cabe.`;
    case 'sirve':
      return `${hueco} Sirve.`;
    case 'apuntado':
      return `${hueco} Cabe, y de momento es el elegido.`;
    case 'descartado':
      return `${hueco} Cabe, pero el que ya tenía elegido le va mejor.`;
  }
}

function contarRedondeo({ id, pedidos, bytes, porque }: Extract<Hecho, { tipo: 'redondea' }>): string {
  const pide = `\`${id}\` pide ${enBytes(pedidos)}`;
  if (porque === 'potencia') {
    if (bytes === pedidos) return `${pide}, que ya es una potencia de dos.`;
    return `${pide}. Aquí los bloques miden potencias de dos, así que se lleva uno de ${numero(bytes)}.`;
  }
  return pedidos <= 24
    ? `${pide}. Ningún trozo mide menos de ${numero(bytes)}, así que necesita uno de ese tamaño.`
    : `${pide}. Con los 8 de la cabecera, y redondeando a un múltiplo de 16, necesita un trozo de ${numero(bytes)}.`;
}

function contarEntrega(hecho: Extract<Hecho, { tipo: 'entrega' }>): string {
  const { id, desde, bytes, pedidos, yaConstruido } = hecho;
  const donde = `\`${id}\` se queda con ${enBytes(bytes)} desde ${elByte(desde)}`;
  if (yaConstruido === true) return `${donde}. El objeto ya estaba construido.`;
  return bytes === pedidos
    ? `${donde}, justo lo que había pedido.`
    : `${donde}. Había pedido ${numero(pedidos)}.`;
}

function contarQueNoCabe(hecho: Extract<Hecho, { tipo: 'no-cabe' }>): string {
  const { id, pedidos, libres, mayor, porque } = hecho;
  if (porque === 'talla') {
    return `\`${id}\` pide ${enBytes(pedidos)}, y aquí ningún bloque puede ser tan grande.`;
  }
  if (libres === 0) return `No queda ni un byte libre para \`${id}\`.`;
  return mayor > 0 && mayor < pedidos
    ? `\`${id}\` pide ${enBytes(pedidos)} y no cabe. Hay ${enBytes(libres)} libres, pero lo más grande que se puede pedir ahora son ${numero(mayor)}.`
    : `\`${id}\` pide ${enBytes(pedidos)} y no cabe: hay ${enBytes(libres)} libres, pero ninguno para bloques de su tamaño.`;
}

function contarQueNoFunde({ lado, porque }: Extract<Hecho, { tipo: 'no-funde' }>): string {
  const donde = lado === 'detras' ? 'Detrás' : 'Delante';
  switch (porque) {
    case 'ocupado':
      return `${donde} hay un bloque en uso, así que por ese lado no se junta con nada.`;
    case 'borde':
      return `${donde} no hay nada: ahí ${lado === 'detras' ? 'acaba' : 'empieza'} el terreno.`;
    case 'sin-fusion':
      return `${donde} hay otro hueco, pero este asignador no los junta.`;
  }
}

function contarPareja(hecho: Extract<Hecho, { tipo: 'pareja-ocupada' }>): string {
  const { desde, bytes, pareja, vecinoLibre } = hecho;
  const alOtroLado = pareja > desde ? desde - bytes : desde + bytes;
  const aviso = vecinoLibre
    ? ` Justo al otro lado, en ${elByte(alOtroLado)}, hay un hueco igual de grande, pero no salieron del mismo corte y no se pueden juntar.`
    : '';
  return `Su pareja es el bloque de ${numero(bytes)} d${elByte(pareja)}, y no está libre entera.${aviso}`;
}

function contarEnSuSitio(hecho: Extract<Hecho, { tipo: 'en-su-sitio' }>): string {
  const { id, desde, antes, bytes, gracias } = hecho;
  const quieto = `\`${id}\` sigue en ${elByte(desde)}`;
  if (bytes === antes) return `${quieto}: lo que pide ahora ya le cabía en su trozo de ${numero(bytes)}.`;
  const cambio = `${quieto} y pasa de ${numero(antes)} a ${enBytes(bytes)}`;
  switch (gracias) {
    case 'cabia':
      return `${cambio}. Lo que le sobra queda libre.`;
    case 'cima':
      return `${cambio}. Detrás no había ningún bloque, solo el final libre del montón, y ha crecido por ahí.`;
    case 'hueco':
      return `${cambio}. Detrás había un hueco y se lo ha quedado.`;
  }
}

function contarSlabNuevo(hecho: Extract<Hecho, { tipo: 'trae-slab' }>): string {
  const { cache, desde, objetos, color, construye } = hecho;
  const aparte =
    color === 0
      ? ''
      : ` Deja ${enBytes(color)} sin usar al principio, para que sus objetos no caigan en las mismas líneas de caché que los del slab anterior.`;
  const pagina = `Se queda con la página d${elByte(desde)}`;
  if (!construye) {
    return `La caché ${cache} no tiene ningún trozo libre. ${pagina} y la corta en ${cantidad(objetos, 'trozo', 'trozos')}.${aparte}`;
  }
  const todos = objetos === 1 ? 'lo construye' : 'los construye todos';
  return `La caché ${cache} no tiene ningún objeto libre. ${pagina}, la corta en ${cantidad(objetos, 'objeto', 'objetos')} y ${todos}.${aparte}`;
}

/** Lo que cuenta un movimiento, sin decir de qué asignador es. */
export function contarHecho(hecho: Hecho): string {
  switch (hecho.tipo) {
    case 'redondea':
      return contarRedondeo(hecho);
    case 'mira':
      return contarBusqueda(hecho);
    case 'parte':
      return hecho.en === 'mitades'
        ? `Es demasiado grande. Lo corta por la mitad: dos bloques de ${enBytes(hecho.bytes)}.`
        : `Le sobra sitio. Se queda con los primeros ${enBytes(hecho.bytes)} y deja libres los otros ${numero(hecho.resto)}.`;
    case 'entrega':
      return contarEntrega(hecho);
    case 'no-cabe':
      return contarQueNoCabe(hecho);
    case 'suelta':
      return `Los ${enBytes(hecho.bytes)} de \`${hecho.id}\`, desde ${elByte(hecho.desde)}, quedan libres.`;
    case 'funde':
      return `${hecho.lado === 'detras' ? 'Detrás' : 'Delante'} había otro hueco. Los junta y queda uno de ${enBytes(hecho.bytes)}.`;
    case 'no-funde':
      return contarQueNoFunde(hecho);
    case 'junta':
      return `Su pareja también está libre: vuelven a ser un solo bloque de ${enBytes(hecho.bytes)}.`;
    case 'pareja-ocupada':
      return contarPareja(hecho);
    case 'sin-orden':
      return `No hay ningún hueco de ${numero(hecho.bytes)}. Busca uno del doble.`;
    case 'muere':
      return `Aquí no se puede liberar un bloque suelto. Los ${enBytes(hecho.bytes)} de \`${hecho.id}\` ya no los usa nadie y siguen ocupados hasta que se vacíe la arena.`;
    case 'rebobina':
      return `El puntero vuelve al principio y quedan libres ${enBytes(hecho.bytes)} de golpe. Cuesta lo mismo con ${cantidad(hecho.bloques, 'bloque', 'bloques')} que con un millón.`;
    case 'elige-cache':
      return `\`${hecho.id}\` pide ${enBytes(hecho.pedidos)} y le toca la caché ${hecho.cache}.`;
    case 'trae-slab':
      return contarSlabNuevo(hecho);
    case 'cosecha':
      return `No quedan páginas sin dueño. Le quita a la caché ${hecho.cache} la d${elByte(hecho.desde)}, que no estaba usando nadie.`;
    case 'no-lo-tiene':
      return hecho.porque === 'no-cupo'
        ? `\`${hecho.id}\` no llegó a caber, así que no hay nada que liberar.`
        : `\`${hecho.id}\` no está entre los bloques entregados, así que no hay nada que hacer.`;
    case 'sin-realloc':
      return `Este asignador no sabe cambiar el tamaño de \`${hecho.id}\`. El programa tendría que pedir otro bloque, copiar los datos y liberar el viejo.`;
    case 'prepara-cache':
      return `Este hilo todavía no tiene caché. Antes de nada, \`malloc\` se pide a sí mismo ${enBytes(hecho.bytes)} para llevar sus cuentas.`;
    case 'de-la-cache':
      return `En la caché del hilo hay un trozo de ${enBytes(hecho.bytes)}, el d${elByte(hecho.desde)}. Lo saca sin mirar nada más.`;
    case 'a-la-cache':
      return hecho.porque === 'recien-liberado'
        ? `El trozo de ${enBytes(hecho.bytes)} d${elByte(hecho.desde)} va a la caché del hilo. No se junta con sus vecinos: será el primero en salir cuando alguien pida ese tamaño.`
        : `De paso, se lleva a la caché del hilo el trozo d${elByte(hecho.desde)}, que mide lo mismo.`;
    case 'clasifica':
      return `El hueco de ${enBytes(hecho.bytes)} d${elByte(hecho.desde)} no es del tamaño justo. Lo guarda en la lista ${numero(hecho.lista)}.`;
    case 'a-una-lista':
      return hecho.lista === null
        ? `El hueco de ${enBytes(hecho.bytes)} d${elByte(hecho.desde)} espera en la lista de los que están sin ordenar.`
        : `El hueco de ${enBytes(hecho.bytes)} d${elByte(hecho.desde)} va a la lista ${numero(hecho.lista)}, la de su tamaño.`;
    case 'corta-la-cima':
      return `No hay ningún hueco que sirva. Corta ${enBytes(hecho.bytes)} de la cima, la parte libre del final del montón, y quedan ${numero(hecho.resto)}.`;
    case 'funde-con-la-cima':
      return `Detrás solo está la cima, así que se junta con ella. Ahora la cima mide ${enBytes(hecho.bytes)}.`;
    case 'crece':
      return hecho.bytes === hecho.monton
        ? `El montón todavía no existe. Llama dos veces a \`brk\`: una para saber dónde puede empezar y otra para pedir ${tamano(hecho.bytes)}, mucho más de lo que hace falta ahora.`
        : `No cabe en la cima. Le pide ${tamano(hecho.bytes)} más al sistema con \`brk\`, y el montón llega a ${tamano(hecho.monton)}.`;
    case 'encoge':
      return `${hecho.porque === 'umbral' ? 'La cima ha crecido demasiado' : 'También sobra cima'}. Le entrega ${tamano(hecho.bytes)} al sistema con \`brk\`, y el montón se queda en ${tamano(hecho.monton)}.`;
    case 'crece-por-error':
      return `La cima ya está en su mínimo, 32 bytes. Aquí glibc 2.43 echa mal una cuenta y \`malloc_trim\`, en vez de encoger el montón, lo agranda en ${tamano(hecho.bytes)}.`;
    case 'proyecta':
      return `\`${hecho.id}\` pide ${tamano(hecho.pedidos)}. No cabe en nada de lo que hay libre y pasa del umbral, que está en ${tamano(hecho.umbral)}. En vez de agrandar el montón, pide al sistema una zona aparte con \`mmap\`, de ${tamano(hecho.bytes)}.`;
    case 'quita-proyeccion':
      return `\`${hecho.id}\` tenía su propia zona. \`munmap\` la quita y sus ${tamano(hecho.bytes)} vuelven al sistema en el acto.${hecho.sube ? ` De paso, el umbral sube a ${tamano(hecho.umbral)}: el próximo bloque como este saldrá del montón.` : ''}`;
    case 'remapea':
      return hecho.antes === hecho.bytes
        ? `La zona de \`${hecho.id}\` tiene sitio de sobra y no cambia.`
        : `\`mremap\` cambia la zona de \`${hecho.id}\` de ${tamano(hecho.antes)} a ${tamano(hecho.bytes)} sin copiar los datos.`;
    case 'en-su-sitio':
      return contarEnSuSitio(hecho);
    case 'copia':
      return `Copia los ${enBytes(hecho.bytes)} que había en ${elByte(hecho.desde)} y libera ese sitio. Los punteros que apuntaban allí ya no valen.`;
    case 'olvida-paginas':
      return `El hueco d${elByte(hecho.desde)} tiene dentro ${tamano(hecho.bytes)} en páginas enteras. Con \`madvise\` el sistema recupera esa memoria física, aunque las direcciones sigan siendo del montón.`;
    case 'nada-que-devolver':
      return 'No hay ninguna página entera libre que entregar al sistema.';
  }
}
