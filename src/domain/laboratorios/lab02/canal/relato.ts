/** Lo que cuenta la mesa `canal`: cómo se dice cada acción y cada cosa que ocurre en el cauce. */
import type { Narracion } from '../../nucleo/motor.ts';
import { numeroEscrito } from '../../../texto/numeros.ts';
import type { CausaDeParada, Parada } from '../comun/riscv/maquina.ts';
import type { AccionDeCanal, CausaDeBurbuja, EstadoDeCanal, Etapa, Origen, SucesoDeCanal } from './tipos.ts';

export const hexadecimal = (valor: number): string => `0x${(valor >>> 0).toString(16)}`;

/** Un número con su palabra en singular o en plural: «1 ciclo», «3 ciclos». */
export const contar = (cuantos: number, singular: string, plural: string): string =>
  `${numeroEscrito(cuantos)} ${cuantos === 1 ? singular : plural}`;

export const SIGLA: Readonly<Record<Etapa, string>> = { if: 'IF', id: 'ID', ex: 'EX', mem: 'MEM', wb: 'WB' };

export const NOMBRE_DE_CAUSA: Readonly<Record<CausaDeBurbuja, string>> = {
  datos: 'Riesgo de datos',
  'carga-y-uso': 'Una carga y su uso',
  control: 'Riesgo de control',
  estructural: 'Riesgo estructural',
  'sin-segmentar': 'Cauce sin segmentar',
};

/** De dónde sale el valor de un atajo, dicho como un sitio. */
export const SITIO_DEL_ATAJO: Readonly<Record<Exclude<Origen, 'banco'>, string>> = {
  'ex-mem': 'del registro EX/MEM, a la salida de la ALU',
  'mem-wb': 'del registro MEM/WB',
  wb: 'de lo que WB estaba escribiendo en ese momento',
};

const FALLO: Readonly<Record<Exclude<CausaDeParada, 'fin'>, string>> = {
  'salto-desalineado': 'salta a una dirección que no es múltiplo de 4',
  'fuera-del-codigo': 'manda buscar donde no hay código',
  'carga-desalineada': 'lee en una dirección que no es múltiplo de su tamaño',
  'carga-fuera-de-memoria': 'lee fuera de la memoria de datos',
  'almacenamiento-desalineado': 'escribe en una dirección que no es múltiplo de su tamaño',
  'almacenamiento-fuera-de-memoria': 'escribe fuera de la memoria de datos',
};

export function contarParada({ causa, pc, direccion }: Parada): string {
  if (causa === 'fin') return 'El programa ha terminado';
  if (causa === 'fuera-del-codigo') return `El programa ${FALLO[causa]}, en ${hexadecimal(direccion)}`;
  return `La instrucción de ${hexadecimal(pc)} ${FALLO[causa]}, ${hexadecimal(direccion)}, y el programa se detiene`;
}

export function describir(accion: AccionDeCanal, { ciclo }: EstadoDeCanal): string {
  switch (accion.tipo) {
    case 'ciclo':
      return `Pasa el ciclo ${String(ciclo + 1)}`;
    case 'retirar-una':
      return 'Sigue hasta que salga una instrucción';
    case 'ejecutar-todo':
      return 'Sigue hasta el final del programa';
  }
}

function texto(suceso: SucesoDeCanal): string {
  switch (suceso.tipo) {
    case 'ciclo': {
      const cuantas = contar(suceso.dentro, 'instrucción', 'instrucciones');
      if (suceso.entra === null)
        return suceso.dentro === 0
          ? `Ciclo ${String(suceso.ciclo)}. Ya no queda ninguna instrucción dentro.`
          : `Ciclo ${String(suceso.ciclo)}. No entra ninguna nueva y ${suceso.dentro === 1 ? 'queda' : 'quedan'} ${cuantas} dentro.`;
      return suceso.dentro === 5
        ? `Ciclo ${String(suceso.ciclo)}. Entra \`${suceso.entra}\` y las cinco etapas tienen trabajo.`
        : `Ciclo ${String(suceso.ciclo)}. Entra \`${suceso.entra}\` y hay ${cuantas} dentro.`;
    }
    case 'retirada':
      return suceso.escribe === null
        ? `\`${suceso.texto}\` llega a WB sin nada que escribir y termina.`
        : `\`${suceso.texto}\` llega a WB, escribe ${String(suceso.escribe.valor)} en \`${suceso.escribe.registro}\` y termina.`;
    case 'memoria':
      return `\`${suceso.texto}\` está en MEM y ${suceso.acceso} ${String(suceso.valor)} en la dirección ${hexadecimal(suceso.direccion)}.`;
    case 'atajo': {
      const { leido, usado, origen } = suceso.entrada;
      const donde = suceso.enLasDos ? ' en sus dos entradas' : '';
      const sitio = origen === 'banco' ? 'del banco' : SITIO_DEL_ATAJO[origen];
      const viejo =
        leido === usado ? 'En el banco ya ponía lo mismo.' : `En el banco todavía ponía ${String(leido)}.`;
      return `\`${suceso.texto}\` recibe \`${suceso.registro}\` = ${String(usado)}${donde} por un atajo que sale ${sitio}. ${viejo}`;
    }
    case 'salto': {
      const sobran =
        suceso.sobran === 0
          ? 'No había entrado ninguna detrás'
          : contar(
              suceso.sobran,
              'instrucción que había entrado detrás sobra',
              'instrucciones que habían entrado detrás sobran',
            );
      return `\`${suceso.texto}\` salta a ${hexadecimal(suceso.destino)}, y no se ha sabido hasta que ha pasado por ${SIGLA[suceso.etapa]}. ${sobran}.`;
    }
    case 'burbuja':
      return suceso.motivo;
    case 'parada':
      return `${contarParada(suceso.parada)}. Ha tardado ${contar(suceso.ciclo, 'ciclo', 'ciclos')}.`;
    case 'lote': {
      const final = suceso.parada === null ? '' : ` ${contarParada(suceso.parada)}.`;
      return `Pasan ${contar(suceso.ciclos, 'ciclo', 'ciclos')}, hasta el ${String(suceso.ciclo)}, y ${suceso.retiradas === 1 ? 'sale' : 'salen'} ${contar(suceso.retiradas, 'instrucción', 'instrucciones')}.${final}`;
    }
    case 'ya-termino':
      return `El programa ya se había detenido en el ciclo ${String(suceso.ciclo)}. Cambia algo o vuelve al principio.`;
    case 'programa-con-errores':
      return `No se puede ejecutar. En la línea ${String(suceso.linea)}: ${suceso.mensaje}`;
  }
}

export const narrar = (suceso: SucesoDeCanal): Narracion => ({ texto: texto(suceso), piezas: suceso.piezas });
