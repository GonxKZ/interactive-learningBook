import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'indice-estructural',
  nombre: 'índice estructural',
  ingles: 'structural index',
  variantes: ['índice de caracteres estructurales', 'structural index', 'structural indexes'],
  necesidad:
    'Quien lee un JSON letra a letra decide en cada una qué hacer, y el procesador adivina mal muchas de esas decisiones.',
  definicion:
    'La lista de las posiciones de un texto en las que empieza o acaba algo. En un JSON son las llaves, los corchetes, las comas, los dos puntos y las comillas que cuentan.',
  frontera:
    'Dice dónde está cada cosa y no si el texto está bien escrito. De eso se encarga una segunda pasada, que va de posición en posición.',
  falsosAmigos: [
    {
      palabra: 'índice',
      idioma: 'es',
      aclaracion:
        'El de una base de datos sirve para buscar por un valor. Este solo guarda posiciones, en el orden del texto.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'mascara-de-bits',
      vinculo: 'se-implementa-con',
      explicacion: 'Se hace con palabras de 64 bits, uno por cada byte del texto.',
    },
    {
      termino: 'cuenta-de-bits',
      vinculo: 'se-distingue-de',
      explicacion: 'Dice cuántas posiciones salen de cada palabra, antes de sacarlas.',
    },
  ],
  citas: [{ recurso: 'langdale-lemire-2019-simdjson', lugar: '§3.1, pág. 5' }],
});
