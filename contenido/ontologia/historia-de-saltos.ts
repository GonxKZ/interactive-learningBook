import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'historia-de-saltos',
  nombre: 'historia de saltos',
  ingles: 'branch history',
  variantes: ['branch history', 'historia global', 'global history'],
  necesidad:
    'La respuesta de un `if` a menudo se sabe por lo que acaban de contestar otros, y un contador por salto no lo ve.',
  definicion:
    'Registro con los resultados de los últimos saltos, un bit por cada uno. El predictor lo usa junto con la dirección del salto para elegir qué contador o qué entrada consulta.',
  frontera:
    'Es global cuando la comparten todos los saltos y local cuando cada uno guarda la suya. No dice por qué se tomó un salto. Con mucha historia, una misma situación se reparte entre muchos contadores y se tarda más en aprender.',
  falsosAmigos: [
    {
      palabra: 'historia',
      idioma: 'es',
      aclaracion:
        'No es el registro de todo lo que ha hecho el programa. Los resultados viejos se pierden al entrar los nuevos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'contador-saturado',
      vinculo: 'se-distingue-de',
      explicacion:
        'El contador resume lo que suele hacer un salto. La historia dice lo que acaba de pasar, sin resumir.',
    },
  ],
  citas: [
    { recurso: 'mutlu-eth-2022-lec18-branch-prediction', lugar: 'pp. 30 a 43' },
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.8.1.5, p. 23' },
  ],
});
