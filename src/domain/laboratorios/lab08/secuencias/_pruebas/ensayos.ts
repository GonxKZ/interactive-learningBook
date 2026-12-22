/** Historias que hacen lo que las escenas no llegan a hacer con el vector y con la lista. */
import type { Ensayo } from '../../comun/_pruebas/guion.ts';
import { L1D_ZEN4 } from '../../comun/geometria.ts';
import { rango } from '../../comun/numeros.ts';
import type { Forma, Operacion } from '../modelo.ts';
import type { Configuracion } from '../tipos.ts';

const con = (forma: Partial<Forma>, programa: readonly Operacion[]): Configuracion => ({
  estrategia: 'vector',
  crecimiento: 'doble',
  reserva: 0,
  barajada: false,
  principio: 0,
  inicial: rango(1, 6),
  ...forma,
  programa,
  geometria: L1D_ZEN4,
});
const anadir = (valor: number, cuantos = 1): Operacion => ({ tipo: 'anadir', valor, cuantos });
const meter = (valor: number, posicion: number): Operacion => ({ tipo: 'meter', valor, posicion });
const meterAqui = (valor: number): Operacion => ({ tipo: 'meter-aqui', valor });
const quitar = (posicion: number): Operacion => ({ tipo: 'quitar', posicion });
const apuntar = (posicion: number): Operacion => ({ tipo: 'apuntar', posicion });
const RECORRER: Operacion = { tipo: 'recorrer' };
const SEGUIR: Operacion = { tipo: 'seguir' };

const IMPOSIBLES = [
  meter(1, 7),
  meter(1, -1),
  meter(0.5, 1),
  quitar(5),
  apuntar(5),
  anadir(1, 0),
  anadir(1, 3000),
  anadir(1_000_000, 2),
  anadir(1, 2044),
  SEGUIR,
  meterAqui(1),
];

export const ensayos: readonly Ensayo<Configuracion>[] = [
  {
    nombre: 'un vector que empieza vacío',
    configuracion: con({ inicial: [] }, [
      RECORRER,
      quitar(0),
      meter(3, 1),
      anadir(7),
      anadir(8),
      anadir(9),
      meter(4, 1),
      RECORRER,
    ]),
  },
  {
    nombre: 'un vector al que se le añaden varios de una vez',
    configuracion: con({ inicial: [] }, [anadir(1, 6), apuntar(5), anadir(7, 2), anadir(9, 2), SEGUIR]),
  },
  {
    nombre: 'un vector en el que se mete y se quita por todas partes',
    configuracion: con({ reserva: 16 }, [
      meter(9, 5),
      meter(9, 5),
      meter(9, 0),
      quitar(7),
      quitar(6),
      quitar(0),
      quitar(2),
    ]),
  },
  {
    nombre: 'un puntero al que se le va el número',
    configuracion: con({ reserva: 16 }, [
      apuntar(4),
      apuntar(4),
      SEGUIR,
      quitar(4),
      SEGUIR,
      meterAqui(9),
      apuntar(2),
      meter(9, 3),
      SEGUIR,
      meter(9, 2),
      SEGUIR,
      apuntar(1),
      quitar(0),
      SEGUIR,
      apuntar(0),
      quitar(1),
      SEGUIR,
    ]),
  },
  {
    nombre: 'meter delante del apuntado en un vector con sitio y en uno lleno',
    configuracion: con({ reserva: 7 }, [apuntar(3), meterAqui(9), meterAqui(8), meterAqui(7), SEGUIR]),
  },
  {
    nombre: 'un vector que crece la mitad',
    configuracion: con({ crecimiento: 'medio', inicial: [] }, [
      anadir(1),
      anadir(2),
      anadir(3),
      anadir(4, 3),
      meter(9, 2),
    ]),
  },
  {
    nombre: 'un vector que crece de dieciséis en dieciséis',
    configuracion: con({ crecimiento: 'sumando', inicial: [] }, [anadir(1), anadir(2, 40), quitar(38)]),
  },
  {
    nombre: 'una lista que empieza vacía',
    configuracion: con({ estrategia: 'lista', inicial: [] }, [
      RECORRER,
      anadir(7),
      RECORRER,
      meter(8, 1),
      meter(9, 0),
      quitar(1),
      quitar(1),
      apuntar(0),
      quitar(0),
      SEGUIR,
      anadir(1, 3),
    ]),
  },
  {
    nombre: 'una lista en la que se mete y se quita por todas partes',
    configuracion: con({ estrategia: 'lista' }, [
      apuntar(2),
      meter(9, 5),
      meter(9, 2),
      SEGUIR,
      meterAqui(8),
      quitar(0),
      quitar(5),
      SEGUIR,
      RECORRER,
    ]),
  },
  {
    nombre: 'una lista desordenada de cuarenta',
    configuracion: con({ estrategia: 'lista', barajada: true, inicial: rango(1, 41) }, [
      RECORRER,
      meter(0, 9),
      quitar(17),
      anadir(41, 30),
    ]),
  },
  { nombre: 'lo que no se puede hacer', configuracion: con({}, IMPOSIBLES) },
  {
    nombre: 'lo que no se puede hacer sin números',
    configuracion: con({ estrategia: 'lista', inicial: [] }, [quitar(0), meter(1, 1), apuntar(0)]),
  },
];
