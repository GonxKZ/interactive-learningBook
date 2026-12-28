import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'operacion-terminal',
  nombre: 'operación terminal',
  ingles: 'terminal operation',
  variantes: ['operaciones terminales', 'terminal operation', 'terminal operations'],
  necesidad:
    'Las operaciones de una [[tuberia-de-stream|tubería]] esperan. Alguna tiene que decir que ya no viene ninguna más y que se puede empezar.',
  definicion:
    'La que cierra una tubería y recorre la fuente. Da un resultado que no es otra tubería, como un número, una lista o nada.',
  frontera:
    'Que recorra la fuente no quiere decir que la cierre. Si los elementos salían de un archivo, el archivo sigue abierto.',
  falsosAmigos: [
    {
      palabra: 'terminal',
      idioma: 'es',
      aclaracion: 'La ventana en la que se escriben órdenes no tiene que ver con esto.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'tuberia-de-stream',
      vinculo: 'parte-de',
      explicacion: 'Es la última pieza, y al ponerla la tubería queda gastada.',
    },
  ],
  citas: [
    {
      recurso: '09-2026-java-util-stream-package-javadoc',
      lugar: '«Stream operations and pipelines»',
    },
  ],
});
