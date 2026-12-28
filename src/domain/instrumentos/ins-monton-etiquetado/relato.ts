/** Lo que se cuenta de cada vez que se piden bloques y de cada etiqueta que se libera. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { tocaLiberar } from './motor.ts';
import type { Accion, Estado, Suceso } from './motor.ts';

export const idDe = (bloque: number): IdPieza => `bloque/${String(bloque)}`;

type Piden = Extract<Suceso, { tipo: 'piden' }>;

function delPrimero(ronda: number): string {
  switch (ronda) {
    case 1:
      return 'Los seis hilos piden su primer bloque para el fotograma 1. Cada vez hay que coger el cerrojo.';
    case 2:
      return 'A los seis se les acaba y piden otro. Entre medias, cada uno ha sacado más de dos mil objetos sin tocar el cerrojo.';
    default:
      return 'Piden el tercero, y ya no les hace falta más. A cada uno le sobran unas cuatro quintas partes.';
  }
}

function piden({ fotograma, ronda, enVuelo, despiste, pisa }: Piden): string {
  if (ronda !== null) return delPrimero(ronda);
  const cual = String(fotograma);
  const frases = [
    fotograma === 2 && enVuelo > 1
      ? 'Empieza el fotograma 2, y los hilos piden bloques con su etiqueta. Los del 1 siguen ocupados, porque la GPU no ha terminado con él.'
      : fotograma <= enVuelo
        ? `Los hilos piden los del fotograma ${cual}. Ya hay ${cual} en vuelo.`
        : `Los hilos piden los del fotograma ${cual}, y reciben bloques que ya se habían liberado.`,
    ...(despiste === null
      ? []
      : [
          `Uno se equivoca, y a un bloque le pone la etiqueta del ${String(despiste.etiqueta)}. De momento no se nota.`,
        ]),
    ...(pisa === null
      ? []
      : [
          `Pero el bloque ${String(pisa.bloque)} era del ${String(pisa.era)}, que todavía no ha terminado con él. Cuando vaya a leerlo se encontrará con datos de otro.`,
        ]),
  ];
  return frases.join(' ');
}

function libera({ etiqueta, bloques, deOtro, leido }: Extract<Suceso, { tipo: 'libera' }>): string {
  const { ajeno } = leido;
  return [
    `La GPU ha terminado con el ${String(etiqueta)}.`,
    ...(ajeno === null
      ? []
      : [
          `En el bloque ${String(ajeno.bloque)} ya no estaba lo suyo. Ha leído lo del ${String(ajeno.de)}, y lo ha dibujado.`,
        ]),
    `Se libera su etiqueta, y quedan libres de una vez ${String(bloques.length)} bloques.`,
    ...(deOtro === null ? [] : [`Uno de ellos era del ${String(deOtro)}.`]),
  ].join(' ');
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'piden':
      return {
        texto: piden(suceso),
        piezas: [...suceso.bloques.map(idDe), 'ocupados', 'cerrojo', 'vuelo'],
      };
    case 'libera':
      return {
        texto: libera(suceso),
        piezas: [
          ...suceso.bloques.map(idDe),
          ...(suceso.leido.ajeno === null ? [] : [idDe(suceso.leido.ajeno.bloque)]),
          'ocupados',
          'cerrojo',
          'vuelo',
          'gpu',
        ],
      };
    case 'no-procede':
      return { texto: 'Ya han pasado los seis fotogramas.', piezas: ['vuelo'] };
  }
}

export function describir(_: Accion, estado: Estado): string {
  const { pedidos, rondas, liberado } = estado;
  if (tocaLiberar(estado)) return `Esperar a que la GPU acabe con el ${String(liberado + 1)}`;
  return rondas > 0 || pedidos === 0
    ? 'Que los hilos pidan memoria'
    : `Seguir con el fotograma ${String(pedidos + 1)}`;
}
