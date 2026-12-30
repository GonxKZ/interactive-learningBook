import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'convoy-de-cerrojo',
  nombre: 'convoy de cerrojo',
  ingles: 'lock convoy',
  variantes: ['lock convoy', 'convoy'],
  necesidad:
    'Un programa reparte bien el trabajo y aun así sus hilos acaban todos en la misma fila, uno detrás de otro, como si solo hubiera uno.',
  definicion: 'Fila de hilos que piden el mismo cerrojo una y otra vez y pasan por él de uno en uno.',
  frontera:
    'No es un interbloqueo, porque la fila avanza. Tampoco es siempre culpa del cerrojo. Casi siempre sobra gente en la fila que podría estar haciendo otra cosa.',
  falsosAmigos: [
    {
      palabra: 'efecto convoy',
      idioma: 'es',
      aclaracion:
        'En la planificación del procesador se llama así a la fila de trabajos cortos que se forma detrás de uno largo. No hay ningún cerrojo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cerrojo',
      vinculo: 'presupone',
      explicacion: 'La fila se forma delante de uno que todos necesitan.',
    },
    {
      termino: 'interbloqueo',
      vinculo: 'se-distingue-de',
      explicacion: 'En el convoy todos acaban pasando, aunque despacio.',
    },
  ],
  citas: [{ recurso: 'mit-6172-2018-lec16', lugar: 'diap. 46' }],
});
