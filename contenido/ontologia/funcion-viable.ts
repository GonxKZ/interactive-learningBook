import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'funcion-viable',
  nombre: 'función viable',
  ingles: 'viable function',
  variantes: ['funciones viables', 'candidata viable'],
  necesidad:
    'De todas las funciones que tienen el nombre buscado, muchas no se podrían llamar de ninguna manera con esos argumentos, y no tiene sentido compararlas.',
  definicion:
    'Una candidata que puede recibir los argumentos de una llamada. Acepta ese número de argumentos, cumple sus restricciones y hay una manera de convertir cada uno en el tipo de su parámetro.',
  frontera: 'Ser viable no es servir. Una función borrada también lo es, y si gana, el programa no compila.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay varias entre las que elegir.' },
    cpp: { como: 'El segundo paso de la [[resolucion-de-sobrecarga|resolución de sobrecarga]].' },
    java: { como: 'Se llama método aplicable.' },
    python: { noExiste: 'No hay varias entre las que elegir.' },
    rust: { noExiste: 'No hay varias entre las que elegir.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'resolucion-de-sobrecarga',
      vinculo: 'parte-de',
      explicacion: 'Es lo que queda tras el primer descarte.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§12.2.3' }],
});
