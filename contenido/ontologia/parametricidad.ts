import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'parametricidad',
  nombre: 'parametricidad',
  ingles: 'parametricity',
  variantes: ['paramétrico de verdad'],
  necesidad:
    'Alguien enseña solo la firma de una función genérica, que recibe una lista de lo que sea y devuelve otra. Sin leer el cuerpo ya se puede decir que no se va a inventar ningún elemento.',
  definicion:
    'La propiedad de las funciones que tratan todos los tipos de la misma manera, porque no pueden averiguar cuál les ha tocado. Con ella, el tipo de una función demuestra cosas sobre lo que hace.',
  frontera:
    'La pierde cualquier lenguaje en el que una función genérica pueda preguntar por su tipo. En C++ basta una especialización, un `if constexpr` o un `sizeof(T)`, y en Rust, `size_of::<T>()`.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'polimorfismo-parametrico',
      vinculo: 'presupone',
      explicacion: 'Es lo que cumple el polimorfismo paramétrico cuando nadie hace trampas.',
    },
  ],
  citas: [
    { recurso: '08-paper-1989-wadler-theorems-for-free', lugar: 'págs. 1 y 2' },
    { recurso: '05-1983-reynolds-types-abstraction-parametric-polymorphism', lugar: 'pág. 513' },
  ],
});
