import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'fallo-de-prediccion',
  nombre: 'fallo de predicción',
  ingles: 'branch misprediction',
  variantes: ['branch misprediction', 'misprediction', 'mispredicción'],
  necesidad:
    'Dos programas con las mismas instrucciones tardan tiempos distintos, y hay que nombrar lo que pasa en uno y no en el otro.',
  definicion:
    'Lo que ocurre cuando un salto resulta ir por un camino distinto del que se apostó. Se tiran las instrucciones que habían entrado detrás y se empieza a buscar por el otro.',
  frontera:
    'No es un error del programa y no cambia su resultado. Cuesta desde que se buscó el salto hasta que se ejecuta, así que un salto que espera un dato lejano pierde mucho más que los once a dieciocho ciclos que da el fabricante.',
  falsosAmigos: [
    {
      palabra: 'fallo de caché',
      idioma: 'es',
      aclaracion:
        'En el de caché, el dato no está cerca y hay que esperarlo. Aquí lo que estaba mal era qué instrucciones buscar.',
    },
    {
      palabra: 'excepción',
      idioma: 'es',
      aclaracion:
        'Un fallo de predicción lo arregla el núcleo sin que nadie se entere. Ningún programa ni el sistema operativo reciben aviso.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'prediccion-de-saltos',
      vinculo: 'presupone',
      explicacion: 'Sin apuesta no hay fallo, solo espera.',
    },
  ],
  citas: [
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.8, p. 21' },
    { recurso: 'agner-fog-2026-microarchitecture', lugar: '§3.13, p. 37' },
  ],
});
