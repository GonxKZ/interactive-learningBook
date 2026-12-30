/** Lo que se cuenta de cada suceso, para quien no está mirando el dibujo. */
import type { Narracion } from '../../nucleo/motor.ts';
import { contar } from '../comun/frases.ts';
import { enGeneral } from './nombres.ts';
import type { Resultado, Suceso } from './sucesos.ts';

function narrarResultado(resultado: Resultado): string {
  const { en } = resultado;
  switch (resultado.hace) {
    case 'copia':
      return `${en} escribe una copia nueva de ${contar(resultado.bytes, 'byte', 'bytes')}, \`${resultado.simbolo}\`.`;
    case 'reutiliza':
      return `${en} ya tenía esa copia, y la llamada va a ella.`;
    case 'convierte':
      return resultado.cajas === 0
        ? `${en} llama al método de siempre y, al volver, comprueba que le han dado un \`${resultado.clase}\`.`
        : `${en} llama al método de siempre: antes mete los dos números en cajas y, al volver, comprueba que le han dado un \`${resultado.clase}\` y saca el número.`;
  }
}

function narrarEnlace({ programas }: Extract<Suceso, { tipo: 'enlaza' }>): string {
  const frases = programas.map(({ compilador, en, habia, quedan, bytesTirados }) => {
    if (compilador === 'java') {
      return `${en} no junta nada ahora: la máquina virtual busca la clase de \`maximo\` la primera vez que la necesita.`;
    }
    if (bytesTirados === 0) {
      if (quedan === 0) return `En ${en} no había ninguna copia.`;
      return quedan === 1
        ? `En ${en}, la copia pasa al programa tal como estaba.`
        : `En ${en}, las ${quedan} copias pasan al programa tal como estaban.`;
    }
    return `En ${en} había ${contar(habia, 'copia', 'copias')} y ${quedan === 1 ? 'queda' : 'quedan'} ${quedan}: las que tienen el mismo símbolo son la misma función, y se tiran ${contar(bytesTirados, 'byte', 'bytes')}.`;
  });
  return `Se juntan los archivos. ${frases.join(' ')}`;
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'compila':
      return {
        texto: `En el archivo ${suceso.archivo} se llama a \`maximo\` con ${enGeneral(suceso.con)}. ${suceso.resultados.map(narrarResultado).join(' ')}`,
        piezas: suceso.resultados.flatMap(({ piezas }) => piezas),
      };
    case 'enlaza': {
      const piezas = suceso.programas.flatMap((programa) => programa.piezas);
      return { texto: narrarEnlace(suceso), ...(piezas.length === 0 ? {} : { piezas }) };
    }
    case 'escribe':
      return {
        texto: `Hay una llamada más en el archivo ${suceso.archivo}, con ${enGeneral(suceso.con)}. ${suceso.desenlaza ? 'El programa de antes ya no vale: hay que compilarla y volver a juntarlo todo.' : 'Falta compilarla.'}`,
      };
    case 'faltan-usos':
      return {
        texto: `Todavía no se puede hacer el programa: ${suceso.cuantos === 1 ? 'queda 1 llamada' : `quedan ${suceso.cuantos} llamadas`} por compilar.`,
      };
    case 'no-se-puede':
      return { texto: 'Los archivos van del 1 al 12.' };
    case 'lleno':
      return { texto: `Ya hay ${suceso.maximo} llamadas, y no caben más en la mesa.` };
    case 'acabado':
      return { texto: 'El programa ya está hecho.' };
  }
}
