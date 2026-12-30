import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tf32',
  nombre: 'TF32',
  ingles: 'TensorFloat-32',
  variantes: ['TF32'],
  necesidad:
    'Los Tensor Cores no multiplican `float`. Quien tenga matrices de `float` tendría que convertirlas a un formato con menos rango, y los números muy grandes o muy pequeños se perderían.',
  definicion:
    'Un formato con el exponente de un `float` y 10 bits de mantisa en vez de 23. Usa 19 bits, pero cada número se guarda en 32.',
  frontera:
    'No ahorra memoria. Las matrices siguen en `float`, y se redondean al llegar a la unidad que las multiplica.',
  falsosAmigos: [
    {
      palabra: 'TF32',
      idioma: 'es',
      aclaracion: 'El 32 es lo que ocupa. Las cifras que lleva son las de un número de 16 bits.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'fp8',
      vinculo: 'se-distingue-de',
      explicacion: 'FP8 ocupa de verdad un byte, y con eso se lee cuatro veces menos memoria.',
    },
    {
      termino: 'tensor-core',
      vinculo: 'presupone',
      explicacion: 'Solo existe dentro de esas unidades. Ninguna otra instrucción trabaja con él.',
    },
  ],
  citas: [
    { recurso: '17-2022-sun-dissecting-tensor-cores', lugar: 'pág. 12' },
    { recurso: '17-2026-nvidia-ptx-isa-9-5', lugar: '§5.2.3' },
  ],
});
