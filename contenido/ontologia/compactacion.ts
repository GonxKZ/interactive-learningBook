import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'compactacion',
  nombre: 'compactación del montón',
  ingles: 'heap compaction',
  variantes: [
    'compactar el montón',
    'marcar y compactar',
    'mark-compact',
    'sliding compaction',
    'compacting collector',
  ],
  necesidad:
    'Al barrer quedan huecos entre los objetos que siguen, y uno grande puede no caber en ninguno aunque sobre memoria.',
  definicion:
    'Empujar los objetos que siguen en uso hacia un extremo del montón, sin cambiar su orden, para que todo lo libre quede junto.',
  frontera:
    'Hay que pasar varias veces por los objetos, para calcular a dónde va cada uno, corregir las referencias y moverlo. A cambio no hace falta otro montón igual de grande.',
  falsosAmigos: [
    {
      palabra: 'comprimir',
      idioma: 'es',
      aclaracion: 'Los objetos no cambian de tamaño. Lo que desaparece es el espacio que había entre ellos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'recoleccion-por-copia',
      vinculo: 'alternativa-a',
      explicacion: 'Copiar los deja en el orden en que los encuentra. Compactar respeta el que tenían.',
    },
    { termino: 'fragmentacion', vinculo: 'se-distingue-de', explicacion: 'Es el problema que quita.' },
    {
      termino: 'marcado-y-barrido',
      vinculo: 'se-distingue-de',
      explicacion: 'Barrer deja los objetos donde están.',
    },
  ],
  citas: [{ recurso: '09-1992-wilson-uniprocessor-garbage-collection-techniques', lugar: '§2.3, p. 10' }],
});
