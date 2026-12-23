/** Medir lo que tarda un servidor que se para, con un cliente que espera la respuesta y con otro que no. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { empiezaA, momento, PARADA_DEL_LECTOR, partida, siguienteSalida } from './estado.ts';
import type { Accion, Configuracion, Estado, Peticion } from './estado.ts';
import { narrar } from './narracion.ts';
import type { Suceso } from './narracion.ts';
import { examinar, piezas } from './piezas.ts';

export type { Accion, Configuracion, Estado } from './estado.ts';
export type { Suceso } from './narracion.ts';

type Paso = Transicion<Estado, Suceso>;

const loQueCambia = (antes: Estado, despues: Estado): readonly IdPieza[] => [
  ...piezas().filter((id) => examinar(antes, id)?.valor !== examinar(despues, id)?.valor),
  ...despues.peticiones
    .slice(antes.peticiones.length)
    .map((_, i): IdPieza => `peticiones/peticion-${antes.peticiones.length + i + 1}`),
];

function pedir(estado: Estado): Paso {
  const salida = siguienteSalida(estado);
  if (salida === null) return { estado, sucesos: [{ tipo: 'se-acabo' }] };
  const { configuracion, paradas, peticiones } = estado;
  const { sale } = salida;
  const empieza = empiezaA(estado, sale);
  const peticion: Peticion = { ...salida, empieza, vuelve: empieza + configuracion.servicio };
  const nuevo: Estado = { ...estado, peticiones: [...peticiones, peticion] };
  const anterior = peticiones.at(-1);
  return {
    estado: nuevo,
    sucesos: [
      {
        tipo: 'respondida',
        numero: nuevo.peticiones.length,
        peticion,
        cliente: configuracion.cliente,
        delante: peticiones.filter(({ vuelve }) => vuelve > sale).length,
        saltadas:
          configuracion.cliente === 'espera' && anterior !== undefined
            ? Math.ceil((sale - anterior.sale) / configuracion.cada) - 1
            : 0,
        parada: paradas.find(({ desde, hasta }) => sale >= desde && sale < hasta) ?? null,
        cambian: loQueCambia(estado, nuevo),
      },
    ],
  };
}

function parar(estado: Estado): Paso {
  const salida = siguienteSalida(estado);
  if (salida === null) return { estado, sucesos: [{ tipo: 'se-acabo' }] };
  // Acaba lo que ya tiene y entonces se para.
  const desde = empiezaA(estado, salida.sale);
  const parada = { desde, hasta: desde + PARADA_DEL_LECTOR };
  const nuevo: Estado = {
    ...estado,
    paradas: [...estado.paradas, parada].toSorted((una, otra) => una.desde - otra.desde),
  };
  return { estado: nuevo, sucesos: [{ tipo: 'parado', parada, cambian: loQueCambia(estado, nuevo) }] };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-omision-coordinada',
  iniciar: partida,
  reducir: (estado, accion) => (accion.tipo === 'seguir' ? pedir(estado) : parar(estado)),
  siguiente: (estado) => (siguienteSalida(estado) === null ? null : { tipo: 'seguir' }),
  describir: ({ tipo }) =>
    tipo === 'seguir' ? 'Hacer la petición siguiente' : `Parar el servidor ${PARADA_DEL_LECTOR} ms`,
  reloj: { momento, describir: (ms) => `ms ${ms}` },
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'El servidor atiende de una en una',
      seCumple: ({ peticiones }) =>
        peticiones.every(({ empieza }, i) => empieza >= (peticiones[i - 1]?.vuelve ?? 0)),
    },
    {
      nombre: 'Mientras está parado no empieza con ninguna',
      seCumple: ({ paradas, peticiones }) =>
        peticiones.every(({ empieza }) =>
          paradas.every(({ desde, hasta }) => empieza < desde || empieza >= hasta),
        ),
    },
    {
      nombre: 'El que espera no tiene dos peticiones a la vez',
      exigible: ({ configuracion }) => configuracion.cliente !== 'a-su-hora',
      seCumple: ({ peticiones }) =>
        peticiones.every(({ sale }, i) => sale >= (peticiones[i - 1]?.vuelve ?? 0)),
    },
  ],
};
