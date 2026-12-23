import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arquitectura-real',
  nombre: 'arquitectura real',
  ingles: 'real architecture',
  variantes: ['arquitecturas reales', 'sm_89', 'real architecture'],
  necesidad:
    'Para ejecutar un kernel hay que escribirlo en las instrucciones de una GPU concreta, y para eso hay que saber cuál.',
  definicion:
    'La GPU para la que se generan las instrucciones de verdad, con un nombre como `sm_89`. Los dos números son su capacidad de cómputo.',
  frontera:
    'Un código para `sm_86` corre también en una 8.9, porque son de la misma generación. No corre en una 8.0 ni en una 9.0.',
  falsosAmigos: [
    {
      palabra: 'SM',
      idioma: 'en',
      aclaracion:
        '`sm` viene de *streaming multiprocessor*, el bloque del que están hechas estas GPU. En `sm_89` es solo parte del nombre.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arquitectura-virtual',
      vinculo: 'se-implementa-con',
      explicacion: 'Tiene que saber hacer todo lo que pide la virtual.',
    },
    { termino: 'cubin', vinculo: 'presupone', explicacion: 'Un cubin se hace para una arquitectura real.' },
  ],
  citas: [
    { recurso: '17-2026-nvidia-nvcc-driver-13-5', lugar: '§5.2, págs. 57 y 58' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§1.3.4.1, pág. 17' },
  ],
});
