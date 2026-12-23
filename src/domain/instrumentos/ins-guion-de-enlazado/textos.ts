/** Lo que se lee en cada paso. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Fallo, Final } from './arranque.ts';
import type { Queja, SeccionColocada } from './enlace.ts';
import type { Accion, Estado, Hecho, Suceso } from './estado.ts';
import { bytes, enHexadecimal } from './rotulos.ts';
import type { IdDePrograma } from './programas.ts';

const PROGRAMAS: Readonly<Record<IdDePrograma, string>> = {
  caja: 'el programa del capítulo',
  'con-paredes': 'el programa con la tabla `paredes`',
  recorrido: 'el programa que guarda el recorrido',
};

export function describir(accion: Accion, { fase }: Estado): string {
  if (accion.tipo === 'cambiar-guion') return 'Cambiar el guion y empezar de nuevo';
  if (accion.tipo === 'cambiar-programa') return `Enlazar ${PROGRAMAS[accion.programa]}`;
  switch (fase.tipo) {
    case 'escrito':
      return 'El enlazador lee el guion y coloca la primera sección';
    case 'colocando':
      return 'El enlazador coloca la sección siguiente';
    case 'enlazado':
      return 'Se graba la flash, se apaga el chip y se vuelve a encender';
    case 'grabado':
      return 'El procesador sale del reinicio y lee dos palabras';
    case 'leida':
      return '`arrancar` copia las variables con valor';
    case 'copiada':
      return '`arrancar` pone a cero las demás';
    case 'borrada':
      return '`arrancar` llama a `main`';
    case 'no-enlaza':
      return 'No hay programa que grabar';
    case 'en-marcha':
    case 'perdido':
      return 'No pasa nada más hasta el siguiente reinicio';
  }
}

/** Un acento grave cerraría el código en el que va lo demás. El guion lo escribe el lector y puede llevarlo. */
const loEscrito = (que: string): string => (que === '`' ? '«\\`»' : `\`${que}\``);

function contarQueja(queja: Queja): string {
  switch (queja.clase) {
    case 'no-se-entiende':
      return `En la línea ${queja.linea} hay algo que este enlazador no entiende: ${loEscrito(queja.que)}.`;
    case 'sin-region':
      return `La línea ${queja.linea} habla de la memoria \`${queja.region}\`, que no está en \`MEMORY\`.`;
    case 'fuera-de-las-regiones':
      return `A la sección \`${queja.seccion}\`, de la línea ${queja.linea}, le falta decir en qué memoria va, con \`>\`.`;
    case 'sin-valor':
      return `En la línea ${queja.linea}, el enlazador todavía no sabe cuánto vale \`${queja.nombre}\`.`;
    case 'punto-atras':
      return `La línea ${queja.linea} manda el punto hacia atrás dentro de \`${queja.seccion}\`, y ahí ya hay algo.`;
    case 'no-cabe':
      return `La sección \`${queja.seccion}\` no cabe en \`${queja.region}\`: sobran ${bytes(queja.sobran)}.`;
    case 'se-pisan':
      return `\`${queja.una}\` y \`${queja.otra}\` comparten direcciones${queja.cual === 'lma' ? ' al cargarse' : ''}.`;
    case 'sin-recoger':
      return `Ninguna línea recoge la sección \`${queja.seccion}\` de \`${queja.archivo}\`.`;
    case 'sin-definir':
      return `El programa usa \`${queja.nombre}\` y nadie lo ha definido.`;
  }
}

function contarSeccion({ nombre, vma, lma, tamano, region, conBytes }: SeccionColocada): string {
  const donde = `\`${nombre}\` va en ${enHexadecimal(vma)}, en \`${region}\`, y mide ${bytes(tamano)}.`;
  if (vma !== lma)
    return `${donde} Se carga en ${enHexadecimal(lma)}. Son dos direcciones para los mismos bytes.`;
  return conBytes ? donde : `${donde} No tiene bytes en el archivo, solo el tamaño.`;
}

function contarFallo(fallo: Fallo): string {
  switch (fallo.clase) {
    case 'sin-tabla':
      return fallo.hay === null
        ? 'En la dirección 0x08000000 no hay nada grabado. El procesador lee dos palabras cualesquiera, salta a un sitio cualquiera y acaba en un fallo.'
        : `En la dirección 0x08000000 no está la tabla, sino \`${fallo.hay}\`. El procesador lee esos bytes como si fueran dos direcciones, salta a la segunda y acaba en un fallo.`;
    case 'sin-instrucciones':
      return `Las instrucciones tendrían que estar en la dirección en la que se ejecutan, y \`${fallo.seccion}\` está en otra. El procesador salta a un sitio donde hay ruido.`;
    case 'copia':
      return `Al copiar las variables, \`arrancar\` escribe en ${enHexadecimal(fallo.direccion)}, donde no hay SRAM. Es un fallo, y \`main\` no llega a empezar.`;
    case 'ceros':
      return `Al poner a cero, \`arrancar\` escribe en ${enHexadecimal(fallo.direccion)}, donde no hay SRAM. Es un fallo, y \`main\` no llega a empezar.`;
    case 'pila':
      return `La pila empieza donde no hay memoria. La primera función que guarda algo en ella, \`paso\`, escribe en ${enHexadecimal(fallo.direccion)} y es un fallo.`;
  }
}

function contarFinal({ caja, pasos, huella }: Final): string {
  if (pasos === null)
    return '`pasos` no empieza en 0. No se puede saber cuántos pasos dará `main` ni qué huella dejará.';
  if (huella !== null) {
    return `\`main\` llega a ${pasos} pasos, deja en \`huella\` 0x${huella.toString(16)} y se queda dando vueltas.`;
  }
  const mal = caja.filter(({ x, v }) => x === null || v === null).length;
  return `\`main\` llega a ${pasos} pasos, pero ${mal === caja.length ? 'la caja' : 'parte de la caja'} era ruido, así que la huella también lo es.`;
}

function contar(hecho: Hecho): string {
  switch (hecho.tipo) {
    case 'coloca':
      return contarSeccion(hecho.seccion);
    case 'enlaza':
      return `El programa enlaza sin quejas. Lo que se graba son ${bytes(hecho.bytes)}.`;
    case 'se-queja':
      return hecho.quejas.map(contarQueja).join(' ');
    case 'graba':
      return `Se graban ${bytes(hecho.bytes)} en la flash. El chip se apaga y se enciende, y en la SRAM hay ruido.`;
    case 'lee-la-tabla':
      return `El procesador lee ${enHexadecimal(hecho.pila)} y pone ahí la pila. Lee ${enHexadecimal(hecho.entra)} y salta a \`arrancar\`.`;
    case 'copia': {
      const { desde, hasta, origen } = hecho.tramo;
      if (hasta === desde)
        return 'No hay nada que copiar: `datos_inicio` y `datos_fin` son la misma dirección.';
      return `\`arrancar\` copia ${bytes(hasta - desde)} desde ${enHexadecimal(origen)} hasta ${enHexadecimal(desde)}. ${
        hecho.esLaCaja
          ? 'La caja ya tiene sus cuatro partículas.'
          : 'La caja no ha quedado como la espera `main`.'
      }`;
    }
    case 'borra': {
      const { desde, hasta } = hecho.tramo;
      if (hasta === desde)
        return 'No hay nada que borrar: `ceros_inicio` y `ceros_fin` son la misma dirección.';
      return `\`arrancar\` pone a cero ${bytes(hasta - desde)} desde ${enHexadecimal(desde)}.${
        hecho.faltaAlgo ? ' `pasos` no estaba entre ellos, y sigue con lo que tuviera.' : ''
      }`;
    }
    case 'corre':
      return contarFinal(hecho.final);
    case 'falla':
      return contarFallo(hecho.fallo);
    case 'guion-nuevo':
      return 'El guion ha cambiado, y hay que volver a enlazar.';
    case 'programa-nuevo':
      return `Ahora se enlaza ${PROGRAMAS[hecho.programa]}.`;
    case 'no-queda-nada':
      return 'No queda nada por hacer.';
  }
}

export const narrar = ({ hecho, piezas }: Suceso): Narracion => ({
  texto: contar(hecho),
  categoria: 'observacion',
  piezas,
});
