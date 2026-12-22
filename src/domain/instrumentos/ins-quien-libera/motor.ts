import type { Invariante, Motor } from '../../laboratorios/nucleo/motor.ts';
import { aplicar, empezar } from './maquina.ts';
import type { Accion, Configuracion, Estado, Suceso } from './maquina.ts';
import { examinar, piezas } from './piezas.ts';
import { describir, narrar } from './textos.ts';

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'cada variable guarda la dirección de un trozo que se ha pedido',
    seCumple: ({ variables, trozos }) =>
      variables.every(({ trozo }) => trozos.some(({ nombre }) => nombre === trozo)),
  },
  {
    nombre: 'si el programa llega al final, lo que se pierde es justo lo que no se ha liberado',
    seCumple: ({ fin, trozos }) => {
      const sinLiberar = trozos.filter(({ liberado }) => !liberado).map(({ nombre }) => nombre);
      if (fin?.como === 'limpio') return sinLiberar.length === 0;
      return fin?.como !== 'fuga' || fin.trozos.join() === sinLiberar.join();
    },
  },
];

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-quien-libera',
  iniciar: empezar,
  reducir: aplicar,
  siguiente: ({ fin }) => (fin === null ? { tipo: 'seguir' } : null),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes,
};
