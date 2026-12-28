import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'radio-de-explosion',
  nombre: 'radio de explosión',
  ingles: 'blast radius',
  variantes: ['alcance de un fallo'],
  necesidad:
    'De dos fallos iguales, uno deja sin servicio a un cliente y otro a todos. Hacía falta una palabra para esa diferencia.',
  definicion:
    'La parte del sistema que se puede llevar por delante un fallo, o alguien que ha entrado donde no debía. Se hace más pequeño poniendo barreras entre funciones, entre lugares y en el tiempo.',
  frontera:
    'Hacerlo pequeño no evita el fallo. Las barreras tampoco sirven de nada si a los dos lados se usa la misma clave, la misma configuración o el mismo programa con el mismo error.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'mamparo',
      vinculo: 'se-implementa-con',
      explicacion: 'Un mamparo es una de esas barreras, puesta en los recursos de un programa.',
    },
  ],
  citas: [
    { recurso: '16_lib_2020_google_bsrs_08_design_resilience', lugar: '«Controlling the Blast Radius»' },
  ],
});
