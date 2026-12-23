import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'planificador-de-warps',
  nombre: 'planificador de warps',
  ingles: 'warp scheduler',
  variantes: ['warp scheduler'],
  necesidad:
    'Un dato puede tardar cientos de ciclos en llegar de la memoria. Si el [[sm|SM]] esperase con el mismo warp, no haría nada en todo ese tiempo.',
  definicion:
    'Circuito que elige en cada ciclo un [[warp]] que tenga lista su siguiente instrucción y la lanza para sus hilos activos.',
  frontera:
    'Lanza las instrucciones de cada warp en el orden del programa. Cambia de un warp a otro sin guardar nada, porque los registros de todos están siempre dentro.',
  falsosAmigos: [
    {
      palabra: 'planificador',
      idioma: 'es',
      aclaracion:
        'El del sistema operativo reparte procesadores entre hilos, y para cambiar de hilo guarda y recupera registros. Lo hace cada pocos milisegundos, y este elige en cada ciclo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'warp', vinculo: 'presupone', explicacion: 'Es lo que elige.' },
    { termino: 'sm', vinculo: 'presupone', explicacion: 'Un SM de Ada tiene cuatro, uno por partición.' },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§3.2.2.2' },
    { recurso: '17-2022-nvidia-ada-lovelace-whitepaper', lugar: 'pág. 10' },
  ],
});
