import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'condicion-de-carrera',
  nombre: 'condición de carrera',
  ingles: 'race condition',
  variantes: ['condiciones de carrera', 'race condition', 'race'],
  necesidad:
    'Un programa da el resultado bueno casi siempre y otro de vez en cuando, con los mismos datos. Hace falta un nombre para ese error, que no está en ninguna línea sino en el orden en que se cruzan dos trozos.',
  definicion:
    'Error por el que el resultado depende de qué [[hilo|hilo]] o [[proceso|proceso]] llegue antes a cada paso, sin que nadie haya fijado ese orden y con alguno de los órdenes posibles mal.',
  frontera:
    'Que el orden cambie de una ejecución a otra no es un error por sí solo. Lo es cuando alguno de los órdenes da un resultado que no se quería.',
  falsosAmigos: [
    {
      palabra: 'data race',
      idioma: 'en',
      aclaracion:
        'Es la carrera de datos, que tiene una definición exacta en la norma de C++ y deja al programa sin significado. Un programa hecho solo con variables atómicas no tiene ninguna y puede tener condiciones de carrera.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'exclusion-mutua',
      vinculo: 'se-distingue-de',
      explicacion: 'Se suele quitar haciendo que los pasos de uno no se puedan mezclar con los del otro.',
    },
    {
      termino: 'seccion-critica',
      vinculo: 'presupone',
      explicacion: 'Aparece cuando un trozo que no admite visitas se ha quedado sin proteger.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-28-threads-locks', lugar: '§28.6, p. 6' },
    { recurso: 'dijkstra-1965-ewd123', lugar: 'EWD123-14' },
  ],
});
