import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'euler-semiimplicito',
  nombre: 'Euler semiimplícito',
  ingles: 'semi-implicit Euler',
  variantes: ['symplectic Euler', 'Euler simpléctico'],
  necesidad:
    'La forma más directa de avanzar una simulación hace que un muelle gane energía en cada paso, hasta que sale despedido.',
  definicion:
    'Integrador que cambia primero la velocidad con la aceleración y mueve después la posición con la velocidad ya cambiada. Cuesta lo mismo que Euler explícito y no deja que la energía crezca, siempre que los pasos sean cortos.',
  frontera:
    'No es Euler implícito, que usa también las fuerzas del final del paso y tiene que resolver ecuaciones para conocerlas. Con un muelle, si el paso por la frecuencia en radianes por segundo pasa de 2, explota como el otro.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [],
  citas: [
    { recurso: '15_gui_2004_fiedler_integration_basics', lugar: '«Semi-implicit Euler»' },
    { recurso: '15_pap_2009_catto_numerical_integration_gdc', lugar: 'pp. 34 y 35' },
  ],
});
