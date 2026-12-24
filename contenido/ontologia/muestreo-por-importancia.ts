import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'muestreo-por-importancia',
  nombre: 'muestreo por importancia',
  ingles: 'importance sampling',
  variantes: ['importance sampling'],
  necesidad:
    'Eligiendo por igual entre todas las direcciones, casi todos los rayos se gastan en las que apenas traen luz.',
  definicion:
    'Coger más a menudo los sumandos grandes, y dividir cada uno por lo probable que era cogerlo para que la media no cambie.',
  frontera:
    'Donde la función no es cero, la probabilidad tampoco puede serlo. Y si es demasiado pequeña, de vez en cuando sale un número enorme que estropea la media.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'integracion-de-monte-carlo',
      vinculo: 'presupone',
      explicacion: 'Cambia de dónde se cogen los sumandos y deja la media igual.',
    },
  ],
  citas: [
    {
      recurso: '15_lib_2025_shirley_black_hollasch_ray_tracing_the_rest_of_your_life',
      lugar: '§ Importance Sampling',
    },
    { recurso: '15_pap_2020_bitterli_wyman_pharr_shirley_restir_siggraph', lugar: 'pp. 2 y 3' },
  ],
});
