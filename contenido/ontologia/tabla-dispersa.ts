import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tabla-dispersa',
  nombre: 'tabla dispersa',
  ingles: 'sparse table',
  variantes: ['tablas dispersas', 'sparse table'],
  necesidad:
    'Se pregunta muchísimas veces por el mínimo de un trozo de una lista que no va a cambiar, y unos pocos pasos por pregunta siguen siendo demasiados.',
  definicion:
    'Tabla que guarda, para cada sitio de la lista, el resultado de los trozos que empiezan ahí y miden una potencia de dos. Cualquier trozo se cubre con dos de ellos, que se pueden pisar.',
  frontera:
    'Solo da bien el resultado si contar dos veces un elemento no cambia nada, como en el mínimo o en el máximo. Con la suma no vale. Y si cambia un elemento hay que rehacerla.',
  falsosAmigos: [
    {
      palabra: 'matriz dispersa',
      idioma: 'es',
      aclaracion:
        'Es una matriz con casi todo ceros, de la que solo se guarda lo demás. Aquí no hay ceros, y se llama así porque solo se guardan algunos de los trozos posibles.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'operacion-idempotente',
      vinculo: 'presupone',
      explicacion: 'Los dos trozos se pisan, y lo que está en los dos se cuenta dos veces.',
    },
    {
      termino: 'arbol-de-segmentos',
      vinculo: 'alternativa-a',
      explicacion: 'El árbol necesita más pasos por pregunta y a cambio admite cambios.',
    },
  ],
  citas: [
    { recurso: 'cpalg-2026-lowest_common_ancestor_lca', lugar: '«The Idea of the Algorithm»' },
    { recurso: 'laaksonen-2018-cph', lugar: '§9.1' },
  ],
});
