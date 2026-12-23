import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-existencial',
  nombre: 'tipo existencial',
  ingles: 'existential type',
  variantes: ['tipos existenciales', 'tipo abstracto con existencial'],
  necesidad:
    'Se quiere tener en la misma lista dos contadores hechos de maneras distintas, y usarlos sin saber cuál es cuál.',
  definicion:
    'El tipo de un valor que lleva dentro algo de un tipo que no se dice, junto con las operaciones para manejarlo. Se lee «existe un tipo `T` con estas operaciones».',
  frontera:
    'En una función genérica, `T` lo elige quien la llama. Aquí lo eligió quien creó el valor, y a quien lo usa no se le dice.',
  falsosAmigos: [],
  lenguajes: {
    c: {
      como: 'Un puntero a un tipo incompleto con sus funciones en la cabecera, o un `void*` acompañado de punteros a función.',
    },
    cpp: {
      como: '`std::function`, `std::any` y las clases que borran el tipo a mano.',
      codigo: 'std::function<int(int)> f;',
    },
    java: { como: 'Un comodín, o una variable de un tipo interfaz.', codigo: 'List<?> xs' },
    python: { como: 'Todas las variables funcionan así.' },
    rust: {
      como: 'Un objeto de rasgo. Con `impl Trait` en lo que devuelve una función, el tipo es fijo y no se dice.',
      codigo: 'Box<dyn Contador>',
    },
    cuda: {
      como: 'Como en C++, si el valor se crea en la GPU. Uno creado en la CPU lleva dentro direcciones de funciones que allí no sirven.',
    },
  },
  vecinos: [
    {
      termino: 'polimorfismo-parametrico',
      vinculo: 'se-distingue-de',
      explicacion: 'Allí se promete algo para todo tipo. Aquí, que hay uno.',
    },
  ],
  citas: [{ recurso: '08-paper-1988-mitchell-plotkin-existential-types', lugar: 'págs. 470 a 474' }],
});
