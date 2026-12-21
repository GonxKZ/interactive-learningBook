/** Lo que se lee en cada paso. */
import { bitDelAlias, enHexadecimal, MAPA, STM32F429 } from '#dominio/cortex-m/mapa.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Pedido, Resultado, Suceso } from './estado.ts';

export const idDePalabra = (direccion: number): IdPieza =>
  `palabra-${direccion.toString(16).padStart(8, '0')}`;

export const idDeBit = (direccion: number, bit: number): IdPieza => `${idDePalabra(direccion)}/bit-${bit}`;

/** «SRAM», «Bus privado del procesador»: el nombre de la región, sin artículo. */
const nombreDeRegion = (id: IdPieza): string => MAPA.find((region) => region.id === id)?.nombre ?? id;

/** Quién contesta, con su artículo. */
export const conArticulo = (id: IdPieza): string => {
  const nombre = STM32F429.find((ocupante) => ocupante.id === id)?.nombre ?? id;
  return id === 'flash' || id === 'memoria-sram'
    ? `la ${nombre.replace('Flash', 'flash')}`
    : `el ${nombre.charAt(0).toLowerCase()}${nombre.slice(1)}`;
};

export function describirPedido({ clase, direccion, valor }: Pedido): string {
  const donde = enHexadecimal(direccion);
  if (clase === 'leer') return `leer en ${donde}`;
  if (clase === 'ejecutar') return `ejecutar lo que haya en ${donde}`;
  return `escribir ${valor} en ${donde}`;
}

const enMayuscula = (texto: string): string => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`;

const cuantosCambian = (cuantos: number): string =>
  cuantos === 0 ? 'no cambia ningún bit' : cuantos === 1 ? 'cambia 1 bit' : `cambian ${cuantos} bits`;

function loQueContesta(resultado: Resultado): string {
  const { pedido, contesta, palabra, bit, leido, antes, despues, cambian } = resultado;
  if (contesta === null) return '';
  const quien = conArticulo(contesta);
  if (pedido.clase === 'ejecutar') {
    return `Contesta ${quien}, y desde esa región se pueden ejecutar instrucciones.`;
  }
  if (contesta === 'flash') {
    return pedido.clase === 'leer'
      ? `Contesta ${quien} con lo que haya grabado el programador del chip.`
      : `Contesta ${quien}, y no cambia nada. Para grabar en ella hay que borrar antes un trozo entero siguiendo los pasos que diga el fabricante.`;
  }
  if (contesta === 'bloque-de-control') {
    return `Contesta ${quien}, que está dentro del procesador. Lo que pase allí depende de cada registro.`;
  }
  const sitio =
    bit === null ? `la palabra ${enHexadecimal(palabra)}` : `el bit ${bit} de ${enHexadecimal(palabra)}`;
  if (pedido.clase === 'leer') {
    return leido === null
      ? `Contesta ${quien}, pero nadie ha escrito todavía en ${sitio} y no se puede saber qué hay.`
      : `Contesta ${quien}: en ${sitio} hay ${bit === null ? enHexadecimal(leido) : leido}.`;
  }
  const cambio =
    antes === null || despues === null
      ? ''
      : ` La palabra pasa de ${enHexadecimal(antes)} a ${enHexadecimal(despues)}, así que ${cuantosCambian(cambian.length)}.`;
  const sobra =
    bit !== null && pedido.valor > 1 ? ' De lo que se escribe en un alias solo cuenta el bit 0.' : '';
  return `${enMayuscula(quien)} guarda ${bit === null ? pedido.valor : pedido.valor % 2} en ${sitio}.${cambio}${sobra}`;
}

/** Quién contesta y, si ha escrito en una palabra, esa palabra y los bits que son otros. */
function piezasQueContestan({ contesta, palabra, cambian }: Resultado): readonly IdPieza[] {
  if (contesta === null) return [];
  if (cambian.length === 0) return [contesta];
  return [contesta, idDePalabra(palabra), ...cambian.map((bit) => idDeBit(palabra, bit))];
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'cae': {
      const { pedido, region } = suceso;
      return {
        texto: `${enHexadecimal(pedido.direccion)} cae en la región «${nombreDeRegion(region)}».`,
        categoria: 'implementacion',
        piezas: ['acceso', region],
      };
    }
    case 'es-un-alias':
      return {
        texto: `Es un alias. Corresponde al bit ${suceso.bit} de la palabra ${enHexadecimal(suceso.direccion)}.`,
        categoria: 'implementacion',
        piezas: ['acceso'],
      };
    case 'acaba': {
      const { fallo, pedido, palabra, region } = suceso.resultado;
      if (fallo === 'no-ejecutable') {
        return {
          texto: `Fallo. Desde la región «${nombreDeRegion(region)}» no se pueden ejecutar instrucciones, haya lo que haya en ${enHexadecimal(pedido.direccion)}.`,
          categoria: 'implementacion',
          piezas: ['acceso', region],
        };
      }
      if (fallo === 'nadie-contesta') {
        const traducida = pedido.clase !== 'ejecutar' && bitDelAlias(pedido.direccion) !== null;
        return {
          texto: `Fallo. En ${enHexadecimal(traducida ? palabra : pedido.direccion)} no hay nada que este modelo conozca, así que nadie contesta.`,
          categoria: 'ilustracion',
          piezas: ['acceso', region],
        };
      }
      return {
        texto: loQueContesta(suceso.resultado),
        piezas: ['acceso', region, ...piezasQueContestan(suceso.resultado)],
      };
    }
    case 'pedido':
      return {
        texto: `Queda pendiente ${describirPedido(suceso.pedido)}.`,
        piezas: ['acceso'],
      };
    case 'no-queda-nada':
      return { texto: 'No queda ningún acceso pendiente. Escribe otra dirección para seguir.' };
    case 'no-es-una-direccion':
      return { texto: 'Eso no es una dirección. Tiene que ser un número entero entre 0 y 0xFFFFFFFF.' };
    case 'no-cabe':
      return { texto: 'Ese valor no cabe en una palabra de 32 bits.' };
  }
}
