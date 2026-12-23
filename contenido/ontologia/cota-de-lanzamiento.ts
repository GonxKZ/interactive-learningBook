import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cota-de-lanzamiento',
  nombre: 'cota de lanzamiento',
  ingles: 'launch bounds',
  variantes: ['launch bounds', '__launch_bounds__'],
  necesidad:
    'El compilador reparte los registros sin saber cuántos hilos va a tener cada bloque ni cuántos bloques se quieren a la vez en cada [[sm|SM]].',
  definicion:
    'Lo que se le promete al compilador con `__launch_bounds__` al declarar un kernel. El primer número es el máximo de hilos que va a tener un bloque, y el segundo, cuántos bloques tienen que caber como poco en un SM.',
  frontera:
    'El primer número obliga también a quien lanza. Con más hilos por bloque, el kernel no arranca. El segundo solo obliga al compilador, que usa los registros que quepan en ese hueco y [[derrame|derrama]] lo demás.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ocupacion',
      vinculo: 'presupone',
      explicacion: 'El segundo número pide una ocupación mínima.',
    },
    {
      termino: 'derrame',
      vinculo: 'presupone',
      explicacion: 'Es lo que pasa cuando se pide más sitio del que dejan los valores vivos.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§5.4.3.2' }],
});
