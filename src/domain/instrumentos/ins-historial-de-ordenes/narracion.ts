/** Cómo se cuenta lo que se pinta, lo que se deshace y lo que se tira. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { laSiguiente } from './historial.ts';
import type { Accion, Estado, Suceso } from './historial.ts';
import { lasBaldosas, LLENAR } from './lienzo.ts';
import { idDeOrden } from './piezas.ts';

function antesDePintar({ modo, orden }: Suceso & { readonly tipo: 'pinta' }): string {
  const { pintura, bytes } = orden;
  switch (modo) {
    case 'cambios':
      return `Antes se apunta de qué color eran los ${pintura.sitios.length} píxeles que toca y dónde están, ${bytes} bytes.`;
    case 'copia':
      return `Antes se copia el lienzo entero, ${bytes} bytes.`;
    case 'baldosas':
      return `Antes se ${lasBaldosas(pintura.sitios).size === 1 ? 'copia la baldosa que toca' : `copian las ${lasBaldosas(pintura.sitios).size} baldosas que toca`}, ${bytes} bytes.`;
  }
}

function alPintar(suceso: Suceso & { readonly tipo: 'pinta' }): string {
  const { orden, sinRehacer, viejas } = suceso;
  const seTiran =
    sinRehacer === 0
      ? ''
      : sinRehacer === 1
        ? ' La que estaba deshecha se tira, porque ya no parte del mismo dibujo.'
        : ` Las ${sinRehacer} que estaban deshechas se tiran, porque ya no parten del mismo dibujo.`;
  const alTope =
    viejas.length === 0
      ? ''
      : ` Con esta se pasa del tope, y se ${viejas.length === 1 ? 'tira la más vieja' : `tiran las ${viejas.length} más viejas`}. Hasta ahí ya no se puede volver.`;
  return `Se pinta ${orden.pintura.nombre}. ${antesDePintar(suceso)}${seTiran}${alTope}`;
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'pinta':
      return {
        texto: alPintar(suceso),
        piezas: [
          'lienzo',
          'historial',
          'memoria',
          idDeOrden(suceso.orden.numero),
          ...suceso.viejas.map(({ numero }) => idDeOrden(numero)),
          ...suceso.quedaban.map(idDeOrden),
        ],
      };
    case 'deshaz':
      return {
        texto: `Se deshace ${suceso.orden.pintura.nombre}. Vuelven los colores que había debajo${suceso.quedan === 0 ? ', y no queda ninguna hecha' : ''}.`,
        piezas: ['lienzo', 'historial', idDeOrden(suceso.orden.numero)],
      };
    case 'rehaz':
      return {
        texto: `Se vuelve a pintar ${suceso.orden.pintura.nombre}. No hay que guardar nada, porque lo de debajo es lo de antes.`,
        piezas: ['lienzo', 'historial', idDeOrden(suceso.orden.numero)],
      };
    case 'nada-que-deshacer':
      return {
        texto:
          suceso.tiradas === 0
            ? 'No queda nada que deshacer.'
            : `No se puede volver más atrás. ${suceso.tiradas === 1 ? 'La orden de antes se tiró' : `Las ${suceso.tiradas} de antes se tiraron`} por el tope.`,
      };
    case 'nada-que-rehacer':
      return { texto: 'No hay ninguna deshecha que rehacer.' };
    case 'nada-que-hacer':
      return { texto: 'No queda nada por hacer.' };
  }
}

export function describir({ tipo }: Accion, estado: Estado): string {
  const que = tipo === 'seguir' ? estado.pendientes[0]?.tipo : tipo;
  switch (que) {
    case 'pinta':
      return `Pinta ${laSiguiente(estado).nombre}`;
    case 'llena':
      return `Llena ${LLENAR.nombre}`;
    case 'deshaz':
      return 'Deshace la última';
    case 'rehaz':
      return 'Rehace una';
    case undefined:
      return 'No queda nada por hacer';
  }
}
