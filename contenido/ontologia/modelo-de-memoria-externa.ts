import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'modelo-de-memoria-externa',
  nombre: 'modelo de memoria externa',
  ingles: 'external memory model',
  variantes: ['external memory model', 'modelo de E/S', 'I/O model'],
  necesidad:
    'En un disco, o en una memoria que está lejos, ir a buscar un dato puede costar más que miles de sumas. Contar las sumas no sirve entonces para saber cuál de dos algoritmos tardará menos.',
  definicion:
    '[[modelo-de-coste]] con dos memorias, una cercana en la que caben `M` datos y otra lejana sin límite. Los datos van de una a otra en bloques de `B`, y solo se cuenta cuántos bloques se mueven.',
  frontera:
    'Cuenta viajes y no tiempo. Supone que todos cuestan lo mismo y que trabajar con lo que ya está cerca es gratis.',
  falsosAmigos: [
    {
      palabra: 'memoria externa',
      idioma: 'es',
      aclaracion:
        'No hace falta que haya un disco fuera del ordenador. El mismo modelo vale para la memoria principal y la caché.',
    },
    {
      palabra: 'bloque',
      idioma: 'es',
      aclaracion:
        'Aquí es un trozo de memoria de tamaño fijo. En un programa en C, un bloque es lo que va entre llaves.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'modelo-de-coste',
      vinculo: 'es-un',
      explicacion: 'Dice qué se cuenta, que son los bloques movidos.',
    },
    {
      termino: 'palabra-ram',
      vinculo: 'se-distingue-de',
      explicacion: 'En la palabra-RAM cada acceso cuesta uno, esté donde esté el dato.',
    },
  ],
  citas: [
    {
      recurso: 'mit-6851-lec7',
      lugar: 'p. 1 y 2',
    },
    {
      recurso: 'slotin-2022-alg-08_external_memory_model',
      lugar: '«Cache-Aware Model»',
    },
  ],
});
