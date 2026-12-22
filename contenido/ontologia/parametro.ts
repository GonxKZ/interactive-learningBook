import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'parametro',
  nombre: 'parámetro',
  ingles: 'parameter',
  variantes: ['parámetros', 'parameter'],
  necesidad:
    'Dentro de una función hay que hablar de unos datos que cambian en cada llamada y que la función no conoce. Necesitan un nombre fijo, el mismo sea quien sea el que llame.',
  definicion:
    'Variable de una función que nace en cada llamada con el valor que le da quien llama. Se declara entre los paréntesis, con su tipo.',
  frontera:
    'En C es una variable como las demás, así que la función puede cambiarla, y quien llamó no lo nota porque tiene la suya. Si el parámetro es un puntero, lo que se cambia siguiéndolo sí se nota.',
  falsosAmigos: [
    {
      palabra: 'argumento',
      idioma: 'es',
      aclaracion:
        'El parámetro es el nombre de dentro. El argumento es el valor que se da en una llamada concreta.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Recibe una copia del valor. Uno escrito como array es en realidad un puntero.',
    },
    cpp: {
      como: 'Puede ser una referencia, y entonces es otro nombre para la variable de quien llama.',
      codigo: 'void avanzar(particula& p);',
    },
    java: {
      como: 'Recibe una copia, que en el caso de los objetos es la copia de una referencia al mismo objeto.',
    },
    python: {
      como: 'El nombre pasa a referirse al mismo objeto que dio quien llama. Puede tener un valor por omisión.',
    },
    rust: {
      como: 'Según su tipo, el dato se copia, se entrega o se presta.',
    },
    cuda: {
      como: 'Los de un kernel se copian de la CPU a la GPU al lanzarlo, así que los punteros tienen que valer en la GPU.',
    },
  },
  vecinos: [
    {
      termino: 'funcion',
      vinculo: 'parte-de',
      explicacion: 'Los parámetros van en la primera línea de la función.',
    },
    {
      termino: 'argumento',
      vinculo: 'se-distingue-de',
      explicacion: 'Hay un parámetro escrito una vez y un argumento distinto en cada llamada.',
    },
  ],
  citas: [
    {
      recurso: '04-especificacion-2024-wg14-c23-n3220',
      lugar: '§3.19 y §6.5.3.3, párr. 4',
    },
    {
      recurso: '07-spec-2023-wg21-cpp23-n4950',
      lugar: '§9.3.4.6',
    },
  ],
});
