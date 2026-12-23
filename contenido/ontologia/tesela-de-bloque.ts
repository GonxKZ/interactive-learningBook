import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tesela-de-bloque',
  nombre: 'tesela de bloque',
  ingles: 'threadblock tile',
  variantes: ['threadblock tile', 'block tile'],
  necesidad:
    'La memoria de la GPU no da los números a la velocidad a la que las unidades pueden multiplicarlos. Cada uno que se trae tiene que servir para muchas cuentas.',
  definicion:
    'El rectángulo de la matriz resultado que calcula un bloque de hilos. Para hacerlo, el bloque va trayendo a su memoria compartida los trozos de A y de B que le tocan.',
  frontera:
    'Cuanto mayor es, menos veces se lee la memoria global. A cambio gasta más memoria compartida y más registros, y si la matriz es pequeña no hay teselas para todos los SM.',
  falsosAmigos: [
    {
      palabra: 'tile',
      idioma: 'en',
      aclaracion:
        'En las tarjetas gráficas también se llama así a un trozo de la pantalla que se dibuja aparte. Aquí es un trozo de una matriz.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'teselado',
      vinculo: 'es-un',
      explicacion: 'Es el mismo reparto que en la CPU, con la memoria compartida en el sitio de la caché.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cutlass-efficient-gemm', lugar: '§Threadblock-level GEMM' }],
});
