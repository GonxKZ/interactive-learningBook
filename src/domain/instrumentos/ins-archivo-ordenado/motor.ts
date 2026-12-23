/** Mantener ordenado un array dejando huecos, y contar cuántos elementos hay que mover. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { clavesDe, meter, partida } from './estado.ts';
import type { Accion, Configuracion, Estado } from './estado.ts';
import { narrar } from './narracion.ts';
import type { Suceso } from './narracion.ts';
import { examinar, piezas } from './piezas.ts';

export type { Accion, Configuracion, Estado } from './estado.ts';
export type { Suceso } from './narracion.ts';

type Paso = Transicion<Estado, Suceso>;

const todas = (estado: Estado): readonly IdPieza[] =>
  piezas().flatMap((id) => [id, ...(examinar(estado, id)?.partes ?? [])]);

const loQueCambia = (antes: Estado, despues: Estado): readonly string[] =>
  todas(antes).filter((id) => examinar(antes, id)?.valor !== examinar(despues, id)?.valor);

function meterUna(estado: Estado, clave: number): Paso {
  const pendientes = estado.pendientes.filter((otra) => otra !== clave);
  const tras = meter(estado, clave);
  if (!tras.entra)
    return {
      estado: { ...estado, pendientes },
      sucesos: [
        tras.motivo === 'lleno'
          ? { tipo: 'lleno', clave, hay: clavesDe(estado.casillas).length }
          : { tipo: 'ya-esta', clave },
      ],
    };
  const { casillas, ventana, movidas } = tras;
  const nuevo: Estado = {
    ...estado,
    casillas,
    pendientes,
    metidas: estado.metidas + 1,
    movidas: estado.movidas + movidas,
    ultima: ventana,
  };
  return {
    estado: nuevo,
    sucesos: [
      {
        tipo: 'metida',
        clave,
        huecos: estado.huecos,
        ventana,
        movidas,
        cambian: loQueCambia(estado, nuevo),
      },
    ],
  };
}

function reducir(estado: Estado, accion: Accion): Paso {
  switch (accion.tipo) {
    case 'seguir': {
      const [clave] = estado.pendientes;
      return clave === undefined
        ? { estado, sucesos: [{ tipo: 'sin-pendientes' }] }
        : meterUna(estado, clave);
    }
    case 'meter':
      return meterUna(estado, accion.clave);
    case 'vaciar': {
      const nuevo = partida({ huecos: estado.huecos, claves: [] });
      return { estado: nuevo, sucesos: [{ tipo: 'vaciado', cambian: loQueCambia(estado, nuevo) }] };
    }
  }
}

function describir(accion: Accion): string {
  switch (accion.tipo) {
    case 'seguir':
      return 'Meter la siguiente';
    case 'meter':
      return `Meter el ${accion.clave}`;
    case 'vaciar':
      return 'Vaciar el array';
  }
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-archivo-ordenado',
  iniciar: partida,
  reducir,
  siguiente: ({ pendientes }) => (pendientes.length > 0 ? { tipo: 'seguir' } : null),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'Las claves están en orden y no falta ninguna',
      seCumple: ({ casillas, metidas }) => {
        const claves = clavesDe(casillas);
        return (
          claves.length === metidas && claves.every((clave, i) => i === 0 || clave > (claves[i - 1] ?? clave))
        );
      },
    },
    {
      nombre: 'Cada clave se ha escrito por lo menos una vez',
      seCumple: ({ metidas, movidas }) => movidas >= metidas,
    },
  ],
};
