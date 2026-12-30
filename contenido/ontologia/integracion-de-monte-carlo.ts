import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'integracion-de-monte-carlo',
  nombre: 'integración de Monte Carlo',
  ingles: 'Monte Carlo integration',
  variantes: ['Monte Carlo', 'método de Monte Carlo', 'estimador de Monte Carlo'],
  necesidad:
    'Hay sumas de infinitas cosas que no se pueden hacer con papel, y tienen tantas dimensiones que tampoco se pueden repartir puntos en una rejilla.',
  definicion:
    'Estimar una suma cogiendo unos cuantos sumandos al azar y haciendo la media, cada uno dividido por lo probable que era cogerlo.',
  frontera:
    'Baja despacio, con la raíz del número de intentos. Si hay una fórmula o si son una o dos dimensiones, casi siempre hay algo mejor.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'muestreo-por-importancia',
      vinculo: 'se-implementa-con',
      explicacion: 'Elegir bien los sumandos baja el fallo sin poner más.',
    },
  ],
  citas: [
    {
      recurso: '15_lib_2025_shirley_black_hollasch_ray_tracing_the_rest_of_your_life',
      lugar: '§ A Simple Monte Carlo Program',
    },
  ],
});
