/** Cómo se cuenta lo que le ocurre a la reserva. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { aQuienSenala, casillas, conEspacios, fotogramas, lasCasillas } from './palabras.ts';
import { CUENTAS, idDeCasilla } from './piezas.ts';
import type { Accion, Estado, Orden, Suceso } from './simulacion.ts';

const LAS_CUENTAS = CUENTAS.map(({ id }) => id);

function alNacer(suceso: Suceso & { tipo: 'nace' }): Narracion {
  const { casilla, chispa, encimaDe, cortada, buscando, libre, caben } = suceso;
  const primero =
    cortada === null
      ? ''
      : `No queda ninguna apagada. Se miran las ${caben} y se corta la chispa ${cortada.chispa}, a la que le ${
          cortada.quedaba === 1 ? 'quedaba' : 'quedaban'
        } ${fotogramas(cortada.quedaba)}. `;
  const nace =
    encimaDe === null
      ? `Nace la chispa ${chispa} en la casilla ${casilla}, que era la primera de la lista.`
      : `La chispa ${chispa} nace también en la casilla ${casilla}, encima de la ${encimaDe}, que seguía encendida.`;
  const sigue =
    libre > caben
      ? ` Donde ponía cuál era la siguiente hay ya una posición, y \`libre\` se queda con ${conEspacios(libre)}.`
      : ` Ahora la primera es ${aQuienSenala(libre, caben)}.`;
  const sinLista =
    cortada === null && encimaDe === null ? ` Buscándola se habrían mirado ${casillas(buscando)}.` : '';
  return {
    texto: `${primero}${nace}${sigue}${sinLista}`,
    piezas: [idDeCasilla(casilla), 'libre', 'reserva', 'cuentas', ...LAS_CUENTAS],
  };
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'nace':
      return alNacer(suceso);
    case 'no-cabe':
      return {
        texto: `Las ${suceso.caben} están encendidas. La chispa no nace, y a nadie le hace falta saberlo.`,
        piezas: ['cuentas'],
      };
    case 'fuera':
      return {
        texto: `La lista dice que la siguiente es la ${conEspacios(suceso.libre)}, y solo hay ${suceso.caben}. En el juego de verdad se escribiría donde cayera.`,
        piezas: ['libre'],
      };
    case 'se-apaga':
      return {
        texto: `Se apaga la chispa ${suceso.chispa}. La casilla ${suceso.casilla} guarda quién era la primera, ${aQuienSenala(suceso.siguiente, suceso.caben)}, y se pone ella.`,
        piezas: [idDeCasilla(suceso.casilla), 'libre', 'reserva'],
      };
    case 'otra-vez':
      return {
        texto: `La casilla ${suceso.casilla} ya estaba apagada y nadie lo mira. Se mete otra vez en la lista${
          suceso.siguiente === suceso.casilla ? ', y como la primera era ella, se señala a sí misma' : ''
        }.`,
        piezas: [idDeCasilla(suceso.casilla), 'libre', 'reserva'],
      };
    case 'ya-lo-estaba':
      return { texto: `La casilla ${suceso.casilla} ya estaba apagada. \`apaga\` lo ve y no hace nada.` };
    case 'avanza': {
      const { fotograma, apagadas, encendidas } = suceso;
      const seApagan =
        apagadas.length === 0
          ? 'No se apaga ninguna.'
          : `Se ${apagadas.length === 1 ? 'apaga' : 'apagan'} ${lasCasillas(apagadas)}, y ${
              apagadas.length === 1
                ? 'pasa a ser la primera'
                : `la primera es ahora la ${apagadas.at(-1) ?? 0}`
            }.`;
      return {
        texto: `Empieza el fotograma ${fotograma}. ${seApagan}`,
        piezas: [...[...apagadas, ...encendidas].map(idDeCasilla), 'reserva', 'libre'],
      };
    }
    case 'no-existe':
      return { texto: `En esta reserva no hay ninguna casilla ${suceso.casilla}.` };
    case 'nada-que-hacer':
      return { texto: 'No ocurre nada más. Las chispas se quedan como están hasta que toques algo.' };
  }
}

function deLaOrden(orden: Orden): string {
  switch (orden.tipo) {
    case 'encender':
      return 'Nace una chispa';
    case 'apagar':
      return `Se apaga la de la casilla ${orden.casilla}`;
    case 'avanzar':
      return 'Pasa un fotograma';
  }
}

export function describir(accion: Accion, { pendientes: [orden] }: Estado): string {
  if (accion.tipo !== 'seguir') return deLaOrden(accion);
  return orden === undefined ? 'No queda nada por ocurrir' : deLaOrden(orden);
}
