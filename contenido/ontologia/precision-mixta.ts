import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'precision-mixta',
  nombre: 'precisión mixta',
  ingles: 'mixed precision',
  variantes: ['mixed precision'],
  necesidad:
    'Multiplicar con pocos bits es rápido y barato, pero si la suma de miles de productos se lleva también con pocos bits, el error crece con cada uno.',
  definicion: 'Multiplicar en un formato de pocos bits y llevar la suma en otro con más.',
  frontera:
    'Arregla el error de sumar, y no el de haber redondeado los datos al pasarlos al formato pequeño. Ese ya está hecho cuando empieza la cuenta.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'fma',
      vinculo: 'se-distingue-de',
      explicacion:
        'En una FMA corriente los tres números tienen el mismo formato. Aquí los dos que se multiplican son más cortos que el que se suma.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-ptx-isa-9-5', lugar: '§9.7.16.5.14' },
    { recurso: '17-2022-sun-dissecting-tensor-cores', lugar: 'pág. 11' },
  ],
});
