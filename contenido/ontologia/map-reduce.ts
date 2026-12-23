import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'map-reduce',
  nombre: 'MapReduce',
  ingles: 'MapReduce',
  variantes: ['MapReduce'],
  necesidad:
    'Cada cálculo sobre miles de máquinas llevaba dentro su propio código para repartir, mover datos y aguantar averías.',
  definicion:
    'Manera de escribir un cálculo con dos funciones. La primera saca de cada registro unas parejas de clave y valor, y la segunda recibe juntos todos los valores de una clave. El sistema las ejecuta en muchas máquinas.',
  frontera:
    'Las dos funciones no pueden hablar con las demás tareas mientras trabajan. Si un cálculo necesita varias vueltas, son varios trabajos seguidos.',
  falsosAmigos: [
    {
      palabra: 'map',
      idioma: 'en',
      aclaracion:
        'La función `map` de muchos lenguajes devuelve un valor por elemento. Esta puede devolver ninguno o muchos, y con clave.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'trozo-de-gfs',
      vinculo: 'presupone',
      explicacion: 'Cada tarea de la primera función suele leer un trozo.',
    },
  ],
  citas: [{ recurso: '16_pap_2004_dean_ghemawat_mapreduce_osdi', lugar: '§2, p. 2' }],
});
