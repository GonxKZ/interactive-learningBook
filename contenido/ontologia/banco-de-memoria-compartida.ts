import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'banco-de-memoria-compartida',
  nombre: 'banco de la memoria compartida',
  ingles: 'shared memory bank',
  variantes: ['banco de memoria compartida', 'bancos de la memoria compartida'],
  necesidad:
    'Los 32 hilos de un warp piden a la vez, y una memoria con una sola salida los atendería de uno en uno.',
  definicion:
    'Una de las 32 partes de la memoria compartida, que entrega una palabra de 4 bytes por ciclo. Las palabras seguidas están en bancos seguidos, y después del 31 vuelve el 0.',
  frontera:
    'El banco lo decide la dirección, y no el hilo que pide. Dos hilos que piden la misma palabra no se estorban, porque se lee una vez y se reparte.',
  falsosAmigos: [
    {
      palabra: 'banco',
      idioma: 'es',
      aclaracion:
        'El [[banco-de-memoria|banco]] de una DRAM es otra cosa. Tiene filas que hay que abrir, y aquí no hay filas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'memoria-compartida-de-bloque',
      vinculo: 'parte-de',
      explicacion: 'Es una de las 32 partes en las que está cortada.',
    },
    {
      termino: 'conflicto-de-bancos',
      vinculo: 'presupone',
      explicacion: 'Sin bancos no habría conflictos, y sin ellos la memoria daría una palabra por ciclo.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.3.4.2' },
    { recurso: '17-2026-nvidia-cuda-best-practices-13-5', lugar: '§10.2.3.1' },
  ],
});
