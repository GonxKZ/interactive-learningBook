import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sintesis-de-programas',
  nombre: 'síntesis de programas',
  ingles: 'program synthesis',
  variantes: ['sintetizar un programa', 'sintetizador', 'program synthesis'],
  necesidad: 'A veces es más fácil decir qué tiene que hacer un programa que escribirlo.',
  definicion:
    'Hacer que un programa encuentre otro que cumpla una especificación, casi siempre buscando entre muchísimos posibles.',
  frontera:
    'Cumple lo que se ha especificado y nada más. Si solo se le han dado unos ejemplos, lo que haga con los demás datos es cosa suya.',
  falsosAmigos: [
    {
      palabra: 'síntesis',
      idioma: 'es',
      aclaracion:
        'La síntesis lógica, con la que se hacen los chips, traduce una descripción a puertas. Aquí se busca un programa que no estaba escrito.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ejecucion-simbolica',
      vinculo: 'se-distingue-de',
      explicacion: 'Esa busca una entrada para un programa. Esta busca un programa para unas entradas.',
    },
    {
      termino: 'oraculo-de-prueba',
      vinculo: 'presupone',
      explicacion: 'Hace falta algo que diga si el programa encontrado vale.',
    },
  ],
  citas: [
    {
      recurso: '06-2020-cornell-cs6120-lesson-12-garbage-collection',
      lugar: '«Gist»',
    },
  ],
});
