import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'algoritmo',
  nombre: 'algoritmo',
  ingles: 'algorithm',
  variantes: ['algorithm', 'algoritmos'],
  necesidad:
    'Hay recetas que cualquiera puede seguir sin entenderlas y otras que piden decidir algo sobre la marcha. A una máquina solo se le pueden encargar las primeras, y conviene saber distinguirlas.',
  definicion:
    'Receta escrita con un número finito de pasos, cada uno mecánico y sin ambigüedad, que transforma unos datos de entrada en un resultado.',
  frontera:
    'Muchos libros exigen además que termine con todas las entradas que admite. Aquí se pide aparte, porque demostrarlo es otro trabajo y hay recetas de las que nadie sabe si terminan siempre.',
  falsosAmigos: [
    {
      palabra: 'programa',
      idioma: 'es',
      aclaracion:
        'Un programa es un algoritmo escrito en un lenguaje concreto. El de Euclides es el mismo en C, en Python o con lápiz, y sus programas son distintos.',
    },
    {
      palabra: 'el algoritmo',
      idioma: 'es',
      aclaracion:
        'En las noticias suele ser el sistema con el que una red social elige lo que te enseña. Contiene muchos algoritmos y además datos, pero no es lo que significa la palabra.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'especificacion',
      vinculo: 'se-distingue-de',
      explicacion:
        'La especificación dice qué resultado es correcto y el algoritmo, cómo llegar a él. Para una misma especificación suele haber varios algoritmos.',
    },
    {
      termino: 'terminacion',
      vinculo: 'se-distingue-de',
      explicacion: 'Que una receta esté bien escrita no garantiza que acabe. Eso se demuestra aparte.',
    },
  ],
  citas: [
    { recurso: 'dpv-2006-ch00', lugar: '§0.1, pp. 11 y 12' },
    { recurso: 'dpv-2006-ch00', lugar: '§0.2, p. 13' },
  ],
});
