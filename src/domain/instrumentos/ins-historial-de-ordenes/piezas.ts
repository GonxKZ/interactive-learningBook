/** Lo que se puede tocar: el lienzo, el historial con sus órdenes y la memoria que ocupa. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { BYTES, ocupanTodas } from './historial.ts';
import type { Estado, Hecha, Modo } from './historial.ts';
import { ALTO, ANCHO, PIXELES } from './lienzo.ts';

export const idDeOrden = (numero: number): IdPieza => `historial/orden-${numero}`;
export const piezas = (): readonly IdPieza[] => ['lienzo', 'historial', 'memoria'];

const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });
export const cuantos = (cuenta: number, uno: string, varios: string): string =>
  `${cuenta} ${cuenta === 1 ? uno : varios}`;

export const NOMBRE: Readonly<Record<Modo, string>> = {
  cambios: 'Lo que cambia',
  copia: 'Una copia entera',
  baldosas: 'Las baldosas que toca',
};
const COMO: Readonly<Record<Modo, string>> = {
  cambios: 'Guarda el color que había en cada píxel que ha tocado, y dónde estaba.',
  copia: 'Guarda el lienzo entero, tal como estaba antes de pintar. No hace falta apuntar ningún sitio.',
  baldosas: 'Guarda enteros los cuadrados de 4 por 4 que ha tocado, tal como estaban.',
};

function deLaOrden({ ordenes, hechas, modo }: Estado, orden: Hecha): PiezaViva {
  const sitio = ordenes.indexOf(orden);
  const { pintura, guardado, bytes, numero } = orden;
  return {
    id: idDeOrden(numero),
    padre: 'historial',
    nombre: `La orden ${numero}, ${pintura.nombre}`,
    valor: `${sitio < hechas ? 'hecha' : 'deshecha'}, ${bytes} bytes`,
    explicacion: COMO[modo],
    cifras: [
      cifra('Píxeles que toca', String(pintura.sitios.length)),
      cifra('Píxeles que guarda', String(guardado.sitios.length)),
    ],
    partes: [],
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { ordenes, hechas, lienzo, tope, tiradas } = estado;
  if (id === 'lienzo')
    return {
      id,
      padre: null,
      nombre: 'El lienzo',
      valor: `${cuantos(lienzo.filter((color) => color !== 0).length, 'píxel pintado', 'píxeles pintados')}`,
      explicacion: `Mide ${ANCHO} por ${ALTO}. Son ${PIXELES} píxeles de ${BYTES} bytes, ${PIXELES * BYTES} en total.`,
      partes: [],
      relaciones: [],
    };
  if (id === 'historial')
    return {
      id,
      padre: null,
      nombre: 'El historial',
      valor: `${cuantos(hechas, 'hecha', 'hechas')} de ${ordenes.length}`,
      explicacion:
        'Es una lista y un número. Deshacer baja el número y rehacer lo sube. Las órdenes no se mueven de su sitio.',
      cifras: [
        cifra('Se pueden rehacer', String(ordenes.length - hechas)),
        cifra('Tiradas por el tope', String(tiradas)),
      ],
      partes: ordenes.map(({ numero }) => idDeOrden(numero)),
      relaciones: [],
    };
  if (id === 'memoria')
    return {
      id,
      padre: null,
      nombre: 'La memoria del historial',
      valor: `${ocupanTodas(ordenes)} bytes`,
      explicacion:
        tope === null
          ? 'Cuentan también las deshechas, porque se pueden rehacer. Sin un tope crece con cada orden.'
          : `Cuentan también las deshechas. Si se pasa de ${tope} bytes, se tiran las más viejas.`,
      partes: [],
      relaciones: [],
    };
  const orden = ordenes.find(({ numero }) => idDeOrden(numero) === id);
  return orden === undefined ? null : deLaOrden(estado, orden);
}
