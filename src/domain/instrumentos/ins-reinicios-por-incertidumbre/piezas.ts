/** Lo que el lector puede señalar: los cinco datos, la marca de la transacción y el margen en el que duda. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { ATRASO, DATOS, lasQueHay } from './motor.ts';
import type { Dato, Estado } from './motor.ts';
import { idDe } from './relato.ts';

export const piezas = (): readonly IdPieza[] => [...DATOS.map(idDe), 'marca', 'margen'];

function deUnDato(estado: Estado, dato: Dato): PiezaViva {
  const { leidos, ahora, marca, limite, vuelve } = estado;
  const leido = leidos.find((uno) => uno.dato === dato);
  const ultima = lasQueHay(dato, ahora).at(-1)?.marca ?? 0;
  const sinLeer = marca !== null && ultima > marca && leido !== undefined;
  return {
    id: idDe(dato),
    padre: null,
    nombre: `El dato ${dato}`,
    valor: leido === undefined ? 'sin leer' : `leída la de ${String(leido.version)}`,
    explicacion: sinLeer
      ? `Ha cambiado en la ${String(ultima)}. ${
          ultima > limite
            ? 'Como está más allá del margen, no la mira.'
            : 'La transacción tenía la de antes, así que no puede subir su marca hasta ahí.'
        }`
      : `Su última versión es la de ${String(ultima)}.${vuelve === null ? '' : ' Habrá que leerlo otra vez.'}`,
    partes: [],
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { marca, limite, configuracion, intentos } = estado;
  if (id === 'marca')
    return {
      id,
      padre: null,
      nombre: 'La marca de la transacción',
      valor: marca === null ? 'sin empezar' : String(marca),
      explicacion:
        'De cada dato ve la última versión que haya hasta aquí. Solo puede subir, y nada de lo leído puede haber cambiado por el camino.',
      cifras: [{ nombre: 'Veces que ha empezado', valor: String(intentos), categoria: 'implementacion' }],
      partes: [],
      relaciones: [],
    };
  if (id === 'margen')
    return {
      id,
      padre: null,
      nombre: 'El margen de los relojes',
      valor: `hasta ${String(limite)}`,
      explicacion:
        configuracion.margen === 0
          ? `No se ha supuesto ninguno, así que todo lo que tenga una marca mayor que la suya se toma por posterior. De verdad los relojes se separan hasta ${String(2 * ATRASO)} ms.`
          : `Lo que tenga una marca entre la suya y ${String(limite)} puede ser de antes o de después. Se han supuesto ${String(configuracion.margen)} ms, y de verdad los relojes se separan ${String(2 * ATRASO)} como mucho.`,
      partes: [],
      relaciones: [],
    };
  const dato = DATOS.find((uno) => idDe(uno) === id);
  return dato === undefined ? null : deUnDato(estado, dato);
}
