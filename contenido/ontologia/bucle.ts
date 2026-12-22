import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bucle',
  nombre: 'bucle',
  ingles: 'loop',
  variantes: ['bucles', 'loop'],
  necesidad:
    'Mover cuatro partículas durante diez pasos son cuarenta movimientos iguales. Escribirlos uno a uno es imposible en cuanto el número crece, o cuando no se sabe hasta que el programa corre.',
  definicion:
    'Trozo de programa que se repite mientras se cumple una condición. Cada repetición es una vuelta, o iteración.',
  frontera:
    'Nada obliga a un bucle a acabarse. Si la condición no llega nunca a ser falsa, el programa se queda dando vueltas, y a veces es lo que se quiere, como en un servidor que espera peticiones.',
  falsosAmigos: [
    {
      palabra: 'recursión',
      idioma: 'es',
      aclaracion:
        'Una función que se llama a sí misma también repite trabajo, pero cada repetición es una llamada nueva con sus propias variables.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Hay tres, `while`, `for` y `do … while`, que hace el bloque antes de preguntar.',
    },
    cpp: {
      como: 'Los de C, y un `for` que recorre un contenedor sin índices.',
      codigo: 'for (int x : posiciones) { … }',
    },
    java: {
      como: 'Los de C, y el mismo `for` sin índices para arrays y colecciones.',
    },
    python: {
      como: 'El `for` recorre una secuencia. Para contar se le da una.',
      codigo: 'for i in range(10):',
    },
    rust: {
      como: 'Hay `while`, `for … in` y `loop`, que no tiene condición y se deja con `break`.',
    },
    cuda: {
      como: 'Los de C++. Muchos bucles de la CPU desaparecen en la GPU, donde cada vuelta la hace un hilo distinto.',
    },
  },
  vecinos: [
    {
      termino: 'sentencia',
      vinculo: 'es-un',
      explicacion: 'El bucle entero, con su bloque, es una sentencia.',
    },
    {
      termino: 'expresion',
      vinculo: 'presupone',
      explicacion: 'La condición es una expresión, que se calcula otra vez en cada vuelta.',
    },
  ],
  citas: [
    {
      recurso: '04-especificacion-2024-wg14-c23-n3220',
      lugar: '§6.8.6',
    },
    {
      recurso: '07-spec-2023-wg21-cpp23-n4950',
      lugar: '§8.6',
    },
  ],
});
