import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'refresco',
  nombre: 'refresco',
  ingles: 'refresh',
  variantes: ['refresco de la memoria', 'refrescar la memoria'],
  necesidad:
    'El condensador de una celda de DRAM pierde la carga aunque nadie lo toque. Si no se hiciera nada, la memoria se borraría sola en una fracción de segundo.',
  definicion:
    'Leer una fila de la [[dram|DRAM]] para que sus amplificadores vuelvan a dejar cada celda con toda su carga o sin ninguna. La norma de DDR3 pide que se haga con todas las filas en 64 milisegundos.',
  frontera:
    'El plazo es el de las celdas que peor aguantan. La mayoría conserva el bit bastante más tiempo, y nadie garantiza cuánto. Además, refrescar no arregla nada: si la celda ya ha perdido el bit, el refresco reescribe con cuidado el valor equivocado.',
  falsosAmigos: [
    {
      palabra: 'refresh',
      idioma: 'en',
      aclaracion:
        'La frecuencia de refresco de una pantalla es cuántas imágenes enseña por segundo. Comparte la palabra y nada más.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'celda-dram',
      vinculo: 'presupone',
      explicacion: 'Hace falta porque el condensador de la celda pierde carga.',
    },
    {
      termino: 'rowhammer',
      vinculo: 'se-distingue-de',
      explicacion:
        'Refrescar una fila protege sus celdas. Abrir muchas veces la de al lado las descarga antes de que el refresco llegue.',
    },
  ],
  citas: [
    { recurso: 'kim-mutlu-2014-rowhammer', lugar: '§2.4, p. 3' },
    { recurso: 'drepper-2007-memory', lugar: '§2.2.3, p. 10' },
  ],
});
