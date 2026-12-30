import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'mascara-de-activos',
  nombre: 'máscara de activos',
  ingles: 'active mask',
  variantes: ['active mask', 'máscara'],
  necesidad:
    'Cuando solo una parte de los hilos de un [[warp]] quiere la instrucción que toca, hay que impedir que los demás escriban su resultado.',
  definicion:
    'Treinta y dos bits, uno por carril, que dicen qué hilos del warp ejecutan la instrucción que se está lanzando.',
  frontera:
    'Un carril apagado no hace otra cosa mientras tanto. Lo que devuelve `__activemask()` vale para ese instante, y la guía de CUDA avisa de que no sirve para saber quién ha entrado en una rama.',
  falsosAmigos: [
    {
      palabra: 'máscara',
      idioma: 'es',
      aclaracion:
        'En las instrucciones `_sync` se llama igual el número que escribe quien programa para decir qué carriles tienen que llegar.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'warp', vinculo: 'presupone', explicacion: 'Tiene un bit por cada uno de sus hilos.' },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§3.2.2.1 y §5.4.6.1' },
    { recurso: '17-2017-nvidia-volta-v100-whitepaper', lugar: 'pág. 26' },
  ],
});
