import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'conflicto-de-bancos',
  nombre: 'conflicto de bancos',
  ingles: 'bank conflict',
  variantes: ['conflictos de bancos', 'choque de bancos'],
  necesidad:
    'Hay accesos a la memoria compartida que tardan 16 veces más que otros y en el código no se nota ninguna diferencia.',
  definicion:
    'Lo que pasa cuando varios carriles piden en la misma carga palabras distintas que están en el mismo banco. El banco las entrega de una en una y el resto del warp espera.',
  frontera:
    'Solo cuentan los carriles de un mismo warp y de una misma instrucción. Con cargas de 8 y de 16 bytes, los carriles se atienden por grupos y cada grupo tiene sus propios conflictos.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'banco-de-memoria-compartida',
      vinculo: 'presupone',
      explicacion: 'El conflicto es siempre por la salida de un banco.',
    },
    {
      termino: 'permutacion-xor',
      vinculo: 'se-implementa-con',
      explicacion: 'Es una de las maneras de evitarlo en una matriz.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.3.4.2' },
    { recurso: '17-2026-nvidia-cuda-best-practices-13-5', lugar: '§10.2.3.1' },
  ],
});
