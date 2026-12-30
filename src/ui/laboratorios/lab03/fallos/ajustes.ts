/** Lo que se puede cambiar en la escena libre antes de empezar. */
import type { Compromiso, ConfiguracionDeFallos } from '#dominio/laboratorios/lab03/fallos/tipos.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const COMPROMISOS = [
  { valor: 'segun', rotulo: 'Si cabría ella sola' },
  { valor: 'siempre', rotulo: 'Siempre' },
  { valor: 'nunca', rotulo: 'Solo si caben todas' },
] as const satisfies readonly { readonly valor: Compromiso; readonly rotulo: string }[];

export const ajustes: readonly Ajuste<ConfiguracionDeFallos>[] = [
  {
    clase: 'numero',
    id: 'marcos',
    rotulo: 'Marcos',
    ayuda: 'Con pocos, alguien se quedará sin sitio.',
    minimo: 2,
    maximo: 12,
    leer: ({ marcos }) => marcos,
    poner: (configuracion, marcos) => ({ ...configuracion, marcos }),
  },
  {
    clase: 'elegir',
    id: 'compromiso',
    rotulo: 'Se acepta una reserva',
    opciones: COMPROMISOS,
    leer: ({ compromiso }) => compromiso,
    poner: (configuracion, valor) => ({
      ...configuracion,
      compromiso: COMPROMISOS.find((uno) => uno.valor === valor)?.valor ?? configuracion.compromiso,
    }),
  },
  {
    clase: 'elegir',
    id: 'fork',
    rotulo: 'Al crear un hijo',
    opciones: [
      { valor: 'al-escribir', rotulo: 'Cada página se copia al escribir en ella' },
      { valor: 'todo', rotulo: 'Se copia todo en el momento' },
    ],
    leer: ({ fork }) => fork,
    poner: (configuracion, valor) => ({ ...configuracion, fork: valor === 'todo' ? 'todo' : 'al-escribir' }),
  },
  {
    clase: 'activar',
    id: 'proteger',
    rotulo: 'Al crear un hijo se quita el permiso de escribir',
    ayuda: 'Sin eso, lo que escribe uno lo lee el otro.',
    disponible: ({ fork }) => fork === 'al-escribir',
    leer: ({ protegerAlCopiar }) => protegerAlCopiar,
    poner: (configuracion, protegerAlCopiar) => ({ ...configuracion, protegerAlCopiar }),
  },
  {
    clase: 'activar',
    id: 'pasos',
    rotulo: 'Cada fallo, paso a paso',
    leer: ({ detalle }) => detalle === 'pasos',
    poner: (configuracion, si) => ({ ...configuracion, detalle: si ? 'pasos' : 'ordenes' }),
  },
];
