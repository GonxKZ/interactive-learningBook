import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tensor-core',
  nombre: 'Tensor Core',
  ingles: 'Tensor Core',
  variantes: ['Tensor Cores'],
  necesidad:
    'Una multiplicación con suma son dos operaciones, y para hacerla la GPU tiene que leer una instrucción, decodificarla, ir a los registros a por tres números y dejar otro. Casi todo el gasto se va en eso.',
  definicion:
    'La unidad de un SM que, con una sola instrucción de un warp, multiplica dos matrices pequeñas y suma el resultado a una tercera.',
  frontera:
    'Solo sabe hacer D = A·B + C, con unos tamaños y unos tipos fijos. Lo que no se pueda escribir así se queda en las unidades de siempre.',
  falsosAmigos: [
    {
      palabra: 'core',
      idioma: 'en',
      aclaracion:
        'Quien conozca los núcleos de una CPU esperará algo con hilos e instrucciones propias. Es una unidad de cálculo más del SM, como la que suma `float`.',
    },
    {
      palabra: 'tensor',
      idioma: 'es',
      aclaracion:
        'En física y en matemáticas es otra cosa. Aquí son matrices, y las que multiplica tienen 16 filas y 8 columnas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'gemm',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una GEMM multiplica matrices de cualquier tamaño y la escribe un programa. Un Tensor Core hace trozos de 16 × 8, y el programa los junta.',
    },
    {
      termino: 'warp',
      vinculo: 'presupone',
      explicacion:
        'La instrucción la ejecutan los 32 hilos a la vez, y cada uno guarda un trozo de las tres matrices.',
    },
  ],
  citas: [
    { recurso: '17-2022-nvidia-ada-lovelace-whitepaper', lugar: 'pág. 10' },
    { recurso: '17-2022-sun-dissecting-tensor-cores', lugar: 'pág. 2' },
  ],
});
