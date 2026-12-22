/** Lo que se lee en cada paso. */
import { enHexadecimal } from '#dominio/cortex-m/mapa.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Colocable, Estado, Fallo, Pisado, Rechazo, Suceso } from './estado.ts';
import { PARTICULAS } from './programa.ts';

const NOMBRES: Readonly<Record<Colocable, string>> = {
  caja: 'la caja',
  quietas: '`quietas`',
  pila: 'el principio de la pila',
};

export function describir(accion: Accion, { fase, fallo }: Estado): string {
  switch (accion.tipo) {
    case 'colocar':
      return `Poner ${NOMBRES[accion.que]} en ${enHexadecimal(accion.en)} y empezar de nuevo`;
    case 'poner-region':
      return `Poner una región sin permisos de ${accion.tamano} bytes en ${enHexadecimal(accion.base)} y empezar de nuevo`;
    case 'quitar-region':
      return 'Apagar la MPU y empezar de nuevo';
    case 'avanzar':
      break;
  }
  if (fallo !== null) return 'El programa está parado en un fallo';
  switch (fase.tipo) {
    case 'llenar':
      return '`main` llena la caja';
    case 'guardar':
      return '`dibujar` guarda dos registros en la pila';
    case 'borrar':
      return `\`dibujar\` pone a cero puntos desde ${enHexadecimal(fase.desde)}`;
    case 'dibujar':
      return `\`dibujar\` pinta desde la partícula ${fase.desde}`;
    case 'contar':
      return '`main` cuenta las partículas quietas';
    case 'fin':
      return 'El programa ha acabado';
  }
}

const RECHAZOS: Readonly<Record<Rechazo, string>> = {
  'mal-alineado':
    'Ahí no puede empezar. La caja y `quietas` van en direcciones múltiplos de 4, y la pila, en múltiplos de 8.',
  fuera: 'Ahí no cabe. La SRAM de este chip va de 0x20000000 a 0x20001FFF.',
  'se-pisan': 'La caja y `quietas` compartirían bytes, y el enlazador no lo permite.',
  'pila-encima':
    'Los dos registros que guarda `dibujar` caerían encima de una variable, y este modelo no sabe qué valen.',
  tamano: 'Una región mide una potencia de dos, y como poco 32 bytes.',
  alineacion: 'Una región tiene que empezar en una dirección múltiplo de su tamaño.',
  'tapa-el-programa':
    'Esa región taparía también la flash, y el procesador no podría leer ni la primera instrucción.',
  'no-hay-region': 'La MPU ya está apagada.',
};

const QUE_PISA: Readonly<Record<Exclude<Pisado, null>, string>> = {
  caja: 'Esos bytes son también de la caja.',
  quietas: 'Esos bytes son también de `quietas`. Todavía no se ha usado, así que no se nota.',
  registros: 'Esos bytes son también de los registros que `dibujar` guardó al entrar.',
};

const cuantasParticulas = (cuantas: number): string =>
  cuantas === 0
    ? 'Hasta aquí no se ha estropeado ninguna partícula.'
    : cuantas === 1
      ? 'Antes se ha estropeado 1 partícula, y eso no lo deshace nadie.'
      : `Antes se han estropeado ${cuantas} partículas, y eso no lo deshace nadie.`;

function contarFallo({ clase, direccion, estropeadas }: Fallo): string {
  const donde = enHexadecimal(direccion);
  switch (clase) {
    case 'mpu':
      return `Fallo. La región 0 de la MPU no deja escribir en ${donde}. ${cuantasParticulas(estropeadas)}`;
    case 'nadie':
      return `Fallo. En ${donde} no hay memoria que conteste. ${cuantasParticulas(estropeadas)}`;
    case 'vuelta':
      return `La dirección de vuelta que \`dibujar\` guardó en ${donde} ya no es la que era. Al volver, el procesador irá a otro sitio, y el modelo se para aquí.`;
  }
}

export function narrar(suceso: Suceso): Narracion {
  const { piezas } = suceso;
  switch (suceso.tipo) {
    case 'llena':
      return {
        texto:
          suceso.particulas === PARTICULAS
            ? '`main` escribe las 256 partículas. Las pares van hacia la derecha y las impares, hacia la izquierda.'
            : `\`main\` ha escrito ${suceso.particulas} partículas.`,
        piezas,
      };
    case 'guarda':
      return {
        texto: `\`dibujar\` guarda dos registros en la pila, desde ${enHexadecimal(suceso.en)}. Uno es la dirección de vuelta.`,
        categoria: 'abi',
        piezas,
      };
    case 'borra':
      return {
        texto: `\`dibujar\` pone a cero ${suceso.cuantos} bytes desde ${enHexadecimal(suceso.desde)}.${
          suceso.pisa === null ? ' Son solo de la pantalla.' : ` ${QUE_PISA[suceso.pisa]}`
        }`,
        piezas,
      };
    case 'dibuja':
      return {
        texto:
          suceso.pisa === null
            ? `Pinta los puntos de las partículas ${suceso.desde} a ${suceso.hasta}, y todos caen dentro de la pantalla.`
            : suceso.desde === suceso.hasta
              ? `El punto de la partícula ${suceso.hasta} cae en ${enHexadecimal(suceso.direccion)}. ${QUE_PISA[suceso.pisa]}`
              : `Los puntos de las partículas ${suceso.desde} a ${suceso.hasta} caen encima de otra cosa. El último, en ${enHexadecimal(suceso.direccion)}. ${QUE_PISA[suceso.pisa]}`,
        piezas,
      };
    case 'cuenta':
      return {
        texto:
          suceso.quietas === 0
            ? '`main` cuenta las partículas con sentido 0 y no hay ninguna, como tiene que ser.'
            : `\`main\` cuenta ${suceso.quietas === 1 ? '1 partícula' : `${suceso.quietas} partículas`} con sentido 0. No tendría que haber ninguna.`,
        piezas,
      };
    case 'falla':
      return { texto: contarFallo(suceso.fallo), categoria: 'implementacion', piezas };
    case 'coloca':
      return {
        texto: `Ahora ${NOMBRES[suceso.que]} está en ${enHexadecimal(suceso.en)}. El programa se graba otra vez y empieza desde el principio.`,
        piezas,
      };
    case 'pone-region':
      return {
        texto: `La MPU no dejará tocar los ${suceso.region.tamano} bytes que empiezan en ${enHexadecimal(suceso.region.base)}. El programa empieza desde el principio.`,
        piezas,
      };
    case 'quita-region':
      return { texto: 'La MPU está apagada. El programa empieza desde el principio.', piezas };
    case 'rechaza':
      return { texto: RECHAZOS[suceso.por], piezas };
    case 'acabado':
      return { texto: 'El programa ya ha acabado. Cambia algo de sitio para volver a empezar.', piezas };
  }
}
