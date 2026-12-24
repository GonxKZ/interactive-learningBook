import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'lectura-en-varias-pasadas',
  nombre: 'lectura en varias pasadas',
  ingles: 'multi-pass reading',
  variantes: ['en varias pasadas', 'leer en varias pasadas', 'varias pasadas'],
  necesidad:
    'Una declaración con una plantilla, un requisito y tres tipos no cabe de una vez en la cabeza, y al leerla de izquierda a derecha se llega al final sin saber de qué trataba.',
  definicion:
    'Leer una declaración varias veces y buscar en cada una una sola cosa. Primero qué se declara, después qué recibe la plantilla, qué le pide, qué recibe la función, qué devuelve y, al final, qué hace.',
  frontera:
    'La última pasada suele acabar en «no lo sé», porque la declaración no dice lo que hace el cuerpo.',
  falsosAmigos: [
    {
      palabra: 'pasada',
      idioma: 'es',
      aclaracion:
        'Las de un compilador recorren el programa entero y lo cambian. Aquí quien pasa es el lector.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'declarador',
      vinculo: 'presupone',
      explicacion: 'La primera pasada busca el nombre, que está dentro de él.',
    },
    {
      termino: 'cinco-analisis',
      vinculo: 'se-distingue-de',
      explicacion: 'Aquellos preguntan por una línea que hace algo, y estas ordenan una declaración.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.3.4.1, párr. 1' }],
});
