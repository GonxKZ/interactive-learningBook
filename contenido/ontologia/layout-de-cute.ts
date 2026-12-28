import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'layout-de-cute',
  nombre: 'layout de CuTe',
  ingles: 'layout',
  variantes: ['layout', 'layouts', 'layouts de CuTe'],
  necesidad:
    'Repartir una tesela entre hilos acaba en expresiones con divisiones y restos, distintas para cada tamaño. Un error en una de ellas no da ningún aviso.',
  definicion:
    'Una lista de tamaños y otra de pasos. A cada coordenada le corresponde una posición, que es la suma de cada una por su paso. Dos layouts se pueden aplicar uno detrás del otro, y el resultado es otro layout.',
  frontera: 'No guarda datos ni sabe cuáles son. Si se le añade un puntero, CuTe lo llama tensor.',
  falsosAmigos: [
    {
      palabra: 'layout',
      idioma: 'en',
      aclaracion:
        'En C++ también se llama así a la manera en que los campos de una clase quedan en la memoria. Aquí es una función que se calcula al compilar.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'fragmento-de-matriz',
      vinculo: 'se-distingue-de',
      explicacion: 'El fragmento son los números que lleva un hilo. Un layout puede decir cuáles son.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cutlass-cute-quickstart', lugar: '«Getting Started With CuTe»' }],
});
