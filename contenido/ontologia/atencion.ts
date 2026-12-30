import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'atencion',
  nombre: 'atención',
  ingles: 'attention',
  variantes: ['self-attention', 'capa de atención'],
  necesidad:
    'En un texto, lo que significa una palabra depende de otras que pueden estar muy lejos. Hace falta una operación en la que cada posición pueda mirar a todas.',
  definicion:
    'Operación en la que cada posición compara su consulta con las claves de todas, convierte los parecidos en pesos que suman uno y se queda con la media de los valores, hecha con esos pesos.',
  frontera:
    'Aquí solo son unas operaciones entre tres matrices. De dónde salen las consultas, las claves y los valores lo decide el modelo, con otras matrices que ha aprendido.',
  falsosAmigos: [
    {
      palabra: 'atención',
      idioma: 'es',
      aclaracion: 'Nadie atiende a nada. Es el nombre que se le puso a una media con pesos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'gemm',
      vinculo: 'se-implementa-con',
      explicacion: 'Dos de sus tres pasos son multiplicaciones de matrices.',
    },
  ],
  citas: [
    { recurso: '17-2022-dao-flashattention', lugar: 'pág. 4' },
    { recurso: '17-2023-kwon-pagedattention-vllm-sosp', lugar: 'pág. 3' },
  ],
});
