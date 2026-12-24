import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'muestreo-con-reservorio',
  nombre: 'muestreo con reservorio',
  ingles: 'reservoir sampling',
  variantes: ['reservorio', 'reservorios', 'reservoir sampling'],
  necesidad:
    'Hay que elegir una cosa al azar entre muchas que pasan una sola vez, sin saber cuántas son y sin sitio para guardarlas.',
  definicion:
    'Guardar solo la elegida y la suma de los pesos. Cada una que llega le quita el sitio con una probabilidad que es su peso partido por la suma.',
  frontera:
    'Hay que mirarlas todas. Si ya están en la memoria y se va a elegir muchas veces, sale mejor hacer una tabla.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'muestreo-por-importancia',
      vinculo: 'presupone',
      explicacion: 'Permite elegir con unos pesos sin tener que sumarlos antes.',
    },
  ],
  citas: [
    { recurso: '15_lib_2021_marrs_shirley_wald_ray_tracing_gems_2', lugar: 'pp. 385 y 386' },
    { recurso: '15_pap_2020_bitterli_wyman_pharr_shirley_restir_siggraph', lugar: 'p. 4' },
  ],
});
