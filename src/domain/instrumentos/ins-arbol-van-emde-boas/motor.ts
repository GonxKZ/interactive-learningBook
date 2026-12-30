/** Buscar el número siguiente en un árbol de van Emde Boas, y contar por cuántos árboles se pasa. */
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { acabada, partida } from './estado.ts';
import type { Accion, Configuracion, Estado } from './estado.ts';
import { narrar } from './narracion.ts';
import type { Suceso } from './narracion.ts';
import { examinar, piezas } from './piezas.ts';

export type { Accion, Configuracion, Estado } from './estado.ts';
export type { Suceso } from './narracion.ts';

type Paso = Transicion<Estado, Suceso>;

function seguir(estado: Estado): Paso {
  const { forma, x, sale, miradas } = estado;
  const fin: Suceso = { tipo: 'acabada', forma, x, sale, miradas: miradas.length };
  const mirada = miradas[estado.hechas];
  if (mirada === undefined) return { estado, sucesos: [fin] };
  const nuevo = { ...estado, hechas: estado.hechas + 1 };
  return { estado: nuevo, sucesos: [{ tipo: 'mirada', mirada }, ...(acabada(nuevo) ? [fin] : [])] };
}

function cambiar(estado: Estado, x: number, entra: boolean): Paso {
  if (estado.numeros.includes(x) === entra)
    return { estado, sucesos: [{ tipo: 'cambio', x, entra, cambia: false, cambian: [] }] };
  const numeros = entra ? [...estado.numeros, x] : estado.numeros.filter((otro) => otro !== x);
  const nuevo = partida({ ...estado, numeros });
  const cambian = piezas(estado).filter((id) => examinar(estado, id)?.valor !== examinar(nuevo, id)?.valor);
  return { estado: nuevo, sucesos: [{ tipo: 'cambio', x, entra, cambia: true, cambian }] };
}

function reducir(estado: Estado, accion: Accion): Paso {
  switch (accion.tipo) {
    case 'seguir':
      return seguir(estado);
    case 'buscar':
      return {
        estado: partida({ ...estado, x: accion.x }),
        sucesos: [{ tipo: 'otra-busqueda', x: accion.x }],
      };
    case 'meter':
      return cambiar(estado, accion.x, true);
    case 'sacar':
      return cambiar(estado, accion.x, false);
  }
}

function describir(accion: Accion): string {
  switch (accion.tipo) {
    case 'seguir':
      return 'Mirar el sitio que toca';
    case 'buscar':
      return `Buscar el que va detrás del ${accion.x}`;
    case 'meter':
      return `Meter el ${accion.x}`;
    case 'sacar':
      return `Sacar el ${accion.x}`;
  }
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-arbol-van-emde-boas',
  iniciar: partida,
  reducir,
  siguiente: (estado) => (acabada(estado) ? null : { tipo: 'seguir' }),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'Lo que sale es el menor de los que van detrás',
      seCumple: ({ numeros, x, sale }) => sale === (numeros.find((numero) => numero > x) ?? null),
    },
    {
      nombre: 'Con cuatro bits no se pasa por más de tres árboles',
      seCumple: ({ forma, miradas }) => forma === 'array' || miradas.length <= 3,
    },
  ],
};
