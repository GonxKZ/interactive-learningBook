/** Lo que se cuenta de cada escritura del programa y de cada vez que el núcleo se lleva una entrada. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { cuantasHay, huecoDe, peticion, siguienteA } from './motor.ts';
import type { Accion, Estado, Hueco, Suceso } from './motor.ts';

const enHueco = (contador: number): string => `el hueco ${String(huecoDe(contador))}`;

/** Lo que dice un hueco, sea de la petición que sea: «leer con el descriptor 3». */
export function contenido({ operacion, descriptor }: Hueco): string {
  const que = operacion === null ? 'nada' : peticion(operacion).operacion;
  return descriptor === null ? que : `${que} con el descriptor ${String(peticion(descriptor).descriptor)}`;
}

function recoge(suceso: Extract<Suceso, { tipo: 'recoge' }>): string {
  const { numero, operacion, descriptor } = suceso;
  const donde = enHueco(numero);
  const pasa = `la cabeza pasa a ${numeroEscrito(siguienteA(numero))}`;
  if (operacion === numero && descriptor === numero)
    return `El núcleo se lleva lo ${donde.replace(/^el/u, 'del')}, ${contenido(suceso)}, y ${pasa}.`;
  if (operacion === null && descriptor === null)
    return `El núcleo mira ${donde} y no hay nada escrito. Se lleva ceros, y ${pasa}.`;
  if (operacion !== numero && descriptor !== numero)
    return `El núcleo se lleva de ${donde} lo que quedó de la vuelta anterior, ${contenido(suceso)}, y ${pasa}.`;
  if (operacion === numero) {
    const viejo = descriptor === null ? 'un 0' : `el descriptor ${String(peticion(descriptor).descriptor)}`;
    return `El núcleo se lleva de ${donde} la operación de ahora, ${peticion(numero).operacion}, con ${viejo}, que ${descriptor === null ? 'es lo que había' : 'es el de la vuelta anterior'}. ${pasa.replace(/^l/u, 'L')}.`;
  }
  const vieja =
    operacion === null
      ? 'ninguna operación'
      : `«${peticion(operacion).operacion}», la operación de la vuelta anterior`;
  return `El núcleo se lleva de ${donde} el descriptor de ahora, ${String(peticion(numero).descriptor)}, con ${vieja}. ${pasa.replace(/^l/u, 'L')}.`;
}

const NO_PROCEDE = {
  lleno: 'Los ocho huecos están ocupados. Hasta que el núcleo mueva la cabeza no cabe otra.',
  vacio: 'La cabeza y la cola son iguales, así que no hay nada que recoger.',
  barrera: 'La barrera no deja. Primero se tiene que ver la entrada entera.',
  'ya-esta': 'Eso ya está escrito.',
} as const;

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'escribe': {
      const { operacion, descriptor } = peticion(suceso.numero);
      const donde = enHueco(suceso.numero);
      return {
        texto:
          suceso.que === 'operacion'
            ? `El programa escribe en ${donde} qué quiere: ${operacion}.`
            : `Escribe en ${donde} con qué descriptor, el ${String(descriptor)}.`,
        piezas: [`hueco/${String(huecoDe(suceso.numero))}`, 'programa'],
      };
    }
    case 'mueve-la-cola': {
      const pasa = `La cola pasa a ${numeroEscrito(siguienteA(suceso.numero))}`;
      const aMedias = suceso.faltan.length === 2 ? 'no está escrita' : 'está a medio escribir';
      return {
        texto:
          suceso.faltan.length === 0
            ? `${pasa}. Es la que avisa de que la entrada está lista.`
            : `${pasa}, y la entrada ${aMedias}. El núcleo ya se la puede llevar.`,
        piezas: ['cola', 'dentro', 'programa'],
      };
    }
    case 'recoge':
      return {
        texto: recoge(suceso),
        piezas: ['cabeza', 'dentro', 'nucleo', `hueco/${String(huecoDe(suceso.numero))}`],
      };
    case 'no-procede':
      return { texto: NO_PROCEDE[suceso.motivo], piezas: ['dentro', 'programa'] };
  }
}

export function describir(accion: Accion, estado: Estado): string {
  if (accion.tipo === 'recoger')
    return cuantasHay(estado) === 0
      ? 'El núcleo no tiene nada que recoger'
      : `El núcleo recoge ${enHueco(estado.cabeza)}`;
  const { operacion, descriptor } = peticion(estado.numero);
  switch (accion.que) {
    case 'operacion':
      return `Se ve la operación, ${operacion}`;
    case 'descriptor':
      return `Se ve el descriptor, ${String(descriptor)}`;
    case 'cola':
      return `Se ve la cola, ${numeroEscrito(siguienteA(estado.cola))}`;
  }
}
