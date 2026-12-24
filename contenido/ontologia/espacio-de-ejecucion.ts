import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'espacio-de-ejecucion',
  nombre: 'espacio de ejecución',
  ingles: 'execution space',
  variantes: ['espacios de ejecución'],
  necesidad:
    'En el mismo archivo hay funciones para la CPU y para la GPU, y las instrucciones de una no sirven en la otra.',
  definicion:
    'Dónde se ejecuta una función y desde dónde se la puede llamar. Se dice con `__host__`, `__device__` y `__global__`. Si no pone nada, es de la CPU.',
  frontera: 'Habla de código. De los datos no dice nada, y un puntero a la memoria equivocada no lo detecta.',
  falsosAmigos: [
    {
      palabra: 'espacio de memoria',
      idioma: 'es',
      aclaracion:
        'Dice en qué memoria está una variable, como `__shared__` o `__constant__`. Las palabras se parecen y se ponen en sitios parecidos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'kernel',
      vinculo: 'se-distingue-de',
      explicacion: 'Es la función marcada con `__global__`, la única de la GPU que se lanza desde la CPU.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.1.8 y §5.4.1.1' }],
});
