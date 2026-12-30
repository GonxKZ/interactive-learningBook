import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'analisis-en-el-sitio',
  nombre: 'análisis en el sitio',
  ingles: 'in-place parsing',
  variantes: ['analizar en el sitio', 'in situ parsing'],
  necesidad:
    'Analizar un texto suele empezar por copiar cada nombre y cada trozo a su propio sitio en la memoria, y son miles de peticiones pequeñas.',
  definicion:
    'Manera de analizar un texto que deja las palabras donde están y guarda solo dónde empieza cada una. Lo que haya que cambiar se cambia encima.',
  frontera:
    'Hay que tener el texto entero en la memoria mientras se use el resultado, y ningún cambio puede hacerlo más largo.',
  falsosAmigos: [
    {
      palabra: 'in place',
      idioma: 'en',
      aclaracion:
        'En un algoritmo de ordenación, *in place* es que casi no necesita memoria aparte. Aquí se siguen pidiendo los nodos del árbol.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'copia-en-escritura',
      vinculo: 'se-distingue-de',
      explicacion: 'Con ella se puede analizar así un archivo proyectado en memoria sin estropearlo.',
    },
  ],
  citas: [{ recurso: '16_lib_2013_posa_parsing_xml_speed_of_light', lugar: '«In-place parsing»' }],
});
