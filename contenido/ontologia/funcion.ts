import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'funcion',
  nombre: 'función',
  ingles: 'function',
  variantes: [],
  necesidad:
    'El movimiento de una partícula se necesita en varios puntos del programa y siempre es igual. Copiarlo cada vez obliga a corregirlo cada vez, y a leer el detalle cuando solo interesa qué se consigue.',
  definicion:
    'Trozo de programa con nombre que se ejecuta cuando otro lo llama. Recibe valores en sus parámetros, puede devolver uno, y al acabar la ejecución vuelve al punto de la llamada.',
  frontera:
    'La función de las matemáticas da siempre lo mismo para los mismos datos y no toca nada más. Una función de C puede devolver cada vez una cosa, escribir en la pantalla o cambiar la memoria de quien la llamó.',
  falsosAmigos: [
    {
      palabra: 'método',
      idioma: 'es',
      aclaracion:
        'Es una función que pertenece a una clase y recibe el objeto sobre el que trabaja. C no los tiene.',
    },
    {
      palabra: 'procedimiento',
      idioma: 'es',
      aclaracion:
        'En algunos lenguajes, como Pascal, es la que no devuelve nada. En C se llama igual y lleva `void`.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Tienen nombre y no se pueden escribir unas dentro de otras.',
      codigo: 'int doble(int n) {\n  return 2 * n;\n}',
    },
    cpp: {
      como: 'Varias pueden compartir nombre si sus parámetros son distintos, y las hay sin nombre, las lambdas.',
    },
    java: {
      como: 'Todas viven dentro de una clase y se llaman métodos.',
    },
    python: {
      como: 'Son objetos, se guardan en variables y se pasan a otras funciones.',
      codigo: 'def doble(n):\n    return 2 * n',
    },
    rust: {
      como: 'El tipo de cada parámetro dice, además, si la función se queda con el dato o solo lo toma prestado.',
    },
    cuda: {
      como: 'Llevan una marca que dice dónde se ejecutan, `__host__`, `__device__` o `__global__`. Las de la última clase son los kernels.',
    },
  },
  vecinos: [
    {
      termino: 'parametro',
      vinculo: 'presupone',
      explicacion: 'Los parámetros son los nombres con los que trabaja.',
    },
    {
      termino: 'declaracion',
      vinculo: 'presupone',
      explicacion: 'El compilador necesita conocer una función antes de aceptar que la llamen.',
    },
  ],
  citas: [
    {
      recurso: '04-especificacion-2024-wg14-c23-n3220',
      lugar: '§6.9.2 y §6.5.3.3',
    },
    {
      recurso: '07-spec-2023-wg21-cpp23-n4950',
      lugar: '§9.3.4.6',
    },
  ],
});
