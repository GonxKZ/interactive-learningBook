import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'monton-del-dispositivo',
  nombre: 'montón del dispositivo',
  ingles: 'device heap',
  variantes: ['device heap', 'montón de la GPU'],
  necesidad:
    'A veces un hilo no sabe cuánta memoria necesita hasta que está en marcha, y ya no puede pedírsela a la CPU.',
  definicion:
    'Un trozo de la memoria de la tarjeta que se aparta al cargar el programa, del que salen los `malloc` y los `new` de los kernels. Si no se dice otra cosa, son 8 MiB para todos los hilos.',
  frontera:
    'Lo que se pide con `cudaMalloc` desde la CPU no sale de aquí, y no se puede soltar con `free` desde un kernel.',
  falsosAmigos: [
    {
      palabra: 'montón',
      idioma: 'es',
      aclaracion:
        'El de un programa de CPU crece cuando hace falta. Este tiene el tamaño fijo desde que se carga el primer kernel.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'libcudacxx',
      vinculo: 'se-distingue-de',
      explicacion: 'Los contenedores de libcu++ guardan los datos dentro de sí mismos.',
    },
    {
      termino: 'memoria-dinamica',
      vinculo: 'presupone',
      explicacion: 'Es la de los kernels, con un tope para todos los hilos juntos.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§5.3.7.4, págs. 551 y 552' }],
});
