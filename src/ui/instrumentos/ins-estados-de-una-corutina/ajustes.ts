/** Lo que se decide al escribir la promesa y el esperable. Los datos llegan desde el dibujo. */
import type { Configuracion, Devuelve } from '#dominio/instrumentos/ins-estados-de-una-corutina/motor.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const DEVUELVEN: readonly { readonly valor: Devuelve; readonly rotulo: string }[] = [
  { valor: 'void', rotulo: 'Nada' },
  { valor: 'bool', rotulo: 'Un bool' },
  { valor: 'mango', rotulo: 'El mango de otra' },
];

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    id: 'devuelve',
    rotulo: 'Lo que devuelve await_suspend',
    ayuda: 'Si devuelve un bool, antes vuelve a mirar si el dato ha llegado.',
    clase: 'elegir',
    opciones: DEVUELVEN,
    leer: ({ devuelve }) => devuelve,
    poner: (configuracion, valor) => ({
      ...configuracion,
      devuelve: DEVUELVEN.find((una) => una.valor === valor)?.valor ?? configuracion.devuelve,
    }),
  },
  {
    id: 'al-empezar',
    rotulo: 'Lo que devuelve initial_suspend',
    clase: 'elegir',
    opciones: [
      { valor: 'always', rotulo: 'suspend_always' },
      { valor: 'never', rotulo: 'suspend_never' },
    ],
    leer: ({ seParaAlEmpezar }) => (seParaAlEmpezar ? 'always' : 'never'),
    poner: (configuracion, valor) => ({ ...configuracion, seParaAlEmpezar: valor === 'always' }),
  },
];
