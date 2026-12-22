import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'struct',
  nombre: 'struct',
  ingles: 'structure',
  variantes: ['structs', 'estructura de C'],
  necesidad:
    'La posición y la velocidad de una partícula van siempre juntas. En variables sueltas nada impide mover la posición de una con la velocidad de otra.',
  definicion:
    'Tipo que reúne varios valores, cada uno con su nombre y su tipo, en un solo objeto. Cada uno de esos valores es un miembro.',
  frontera:
    'Los miembros están en la memoria en el orden en que se escriben, pero puede haber huecos entre ellos, así que el tamaño de una `struct` puede ser mayor que la suma de sus partes.',
  falsosAmigos: [
    {
      palabra: 'estructura de datos',
      idioma: 'es',
      aclaracion:
        'Es una manera de organizar información, como una lista o un árbol. Una `struct` es una pieza con la que se construyen.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Solo tiene datos. El tipo se llama `struct particula`, con las dos palabras.',
      codigo: 'struct particula {\n  int x;\n  int v;\n};',
    },
    cpp: {
      como: 'Es una clase, con funciones propias si se quiere. La única diferencia con `class` es que aquí todo es público si no se dice nada.',
    },
    java: {
      noExiste:
        'No hay. Lo más parecido es un `record`, pero sus valores son objetos a los que se llega por una referencia.',
    },
    python: {
      como: 'No hay una igual. Se usa una clase, a menudo con `@dataclass`, y sus atributos se pueden añadir y quitar mientras el programa corre.',
    },
    rust: {
      como: 'Lleva el mismo nombre. El compilador puede cambiar el orden de los campos en la memoria, salvo que se le pida que no con `#[repr(C)]`.',
    },
    cuda: {
      como: 'Las de C++. Repartir los datos en arrays, uno por miembro, suele ir mejor en la GPU que un array de structs.',
    },
  },
  vecinos: [
    {
      termino: 'array',
      vinculo: 'se-distingue-de',
      explicacion: 'Los elementos de un array se numeran. Los miembros de una `struct` tienen nombre.',
    },
  ],
  citas: [
    {
      recurso: '04-especificacion-2024-wg14-c23-n3220',
      lugar: '§6.7.3.2',
    },
    {
      recurso: '07-spec-2023-wg21-cpp23-n4950',
      lugar: '§11',
    },
  ],
});
