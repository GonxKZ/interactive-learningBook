import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'grupo-de-warps',
  nombre: 'grupo de warps',
  ingles: 'warpgroup',
  variantes: ['warpgroup'],
  necesidad:
    'Una unidad que multiplica teselas cada vez más grandes necesita más números de los que caben en los registros de 32 hilos.',
  definicion:
    'Cuatro warps seguidos de un bloque que ejecutan juntos una misma instrucción. El primero tiene que tener un número múltiplo de cuatro.',
  frontera: 'Solo lo usan las instrucciones `wgmma` de Hopper. En las demás, cada warp va por su cuenta.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    { termino: 'warp', vinculo: 'se-implementa-con', explicacion: 'Son cuatro, 128 hilos en total.' },
    {
      termino: 'memoria-de-tensores',
      vinculo: 'se-distingue-de',
      explicacion:
        'Es lo que lo sustituyó en Blackwell. Allí el resultado a medias está en una memoria aparte, y para lanzar la instrucción basta un hilo.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-ptx-isa-9-5', lugar: '§9.7.17.1' }],
});
