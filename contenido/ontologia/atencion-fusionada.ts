import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'atencion-fusionada',
  nombre: 'atención fusionada',
  ingles: 'fused attention',
  variantes: ['FlashAttention'],
  necesidad:
    'Los tres pasos de la atención se pasan una matriz con un número por cada pareja de posiciones. Casi todo el tiempo se va en escribirla y volver a leerla.',
  definicion:
    'La atención hecha en un solo kernel, que trae las claves y los valores por teselas y hace con cada una los tres pasos antes de pedir la siguiente. La matriz de los pesos no llega a existir entera.',
  frontera:
    'Hace las mismas operaciones que la otra y da el mismo resultado. Ahorra memoria y viajes a ella, y no cuentas.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    { termino: 'atencion', vinculo: 'es-un', explicacion: 'Calcula lo mismo, en otro orden.' },
    {
      termino: 'softmax-en-linea',
      vinculo: 'se-implementa-con',
      explicacion: 'Sin ella haría falta la fila entera antes de empezar el tercer paso.',
    },
  ],
  citas: [
    { recurso: '17-2022-dao-flashattention', lugar: '§3.1' },
    { recurso: '17-2023-dao-flashattention2', lugar: '§3' },
  ],
});
