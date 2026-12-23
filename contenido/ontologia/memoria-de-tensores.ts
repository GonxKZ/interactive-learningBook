import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'memoria-de-tensores',
  nombre: 'memoria de tensores',
  ingles: 'Tensor Memory, TMEM',
  variantes: ['TMEM', 'Tensor Memory'],
  necesidad:
    'Mientras se multiplica, los resultados a medias ocupan casi todos los registros, y los hilos no tienen sitio para nada más.',
  definicion:
    'Una memoria dentro del chip que solo usan los Tensor Cores de quinta generación. Guarda las sumas a medias, y si se quiere también la matriz A.',
  frontera:
    'La reserva y la libera el programa, por columnas, y se llena y se vacía con instrucciones propias. Un acceso corriente a memoria no llega a ella.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'memoria-compartida-de-bloque',
      vinculo: 'se-distingue-de',
      explicacion:
        'La compartida la lee cualquier hilo con una carga normal. Esta es solo para las matrices.',
    },
    {
      termino: 'tensor-core',
      vinculo: 'presupone',
      explicacion: 'Existe para que esas unidades no tengan que pasar por los registros.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-ptx-isa-9-5', lugar: '§9.7.18.1' },
    { recurso: '17-2025-jarmusch-blackwell-architectural-analysis', lugar: 'pág. 2' },
  ],
});
