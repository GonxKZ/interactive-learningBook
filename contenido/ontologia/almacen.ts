import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'almacen',
  nombre: 'almacén',
  ingles: 'store',
  variantes: ['almacenes'],
  necesidad:
    'Dos funciones usan la misma variable y una le da otro valor. La otra tiene que verlo. Si cada una guardara el valor por su lado, no se enteraría.',
  definicion:
    'El conjunto de las celdas de un programa en marcha con el valor que hay en cada una. En las reglas que dicen qué significa un lenguaje es una tabla que va de sitios a valores.',
  frontera:
    'Es una idea para explicar un lenguaje, y cada implementación la hace a su manera. En un intérprete escrito en JavaScript, las celdas son objetos y el almacén no aparece en el código. En un programa compilado son los registros, la pila y la memoria dinámica. El almacén no sabe cómo se llaman las variables.',
  falsosAmigos: [
    {
      palabra: 'store',
      idioma: 'en',
      aclaracion:
        'En ensamblador, un *store* es la instrucción que escribe en la memoria. En los libros de semántica es la memoria entera.',
    },
    {
      palabra: 'almacenamiento',
      idioma: 'es',
      aclaracion:
        'En C y en C++, los bytes reservados para un objeto. El almacén de un lenguaje puede no tener bytes, solo sitios y valores.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'entorno',
      vinculo: 'se-distingue-de',
      explicacion:
        'Declarar una variable cambia los dos, porque hace falta un nombre y un sitio. Darle otro valor solo cambia el almacén.',
    },
    {
      termino: 'valor',
      vinculo: 'presupone',
      explicacion: 'Lo que hay en cada celda es un valor, que se puede cambiar por otro.',
    },
  ],
  citas: [{ recurso: '05-1967-strachey-fundamental-concepts-in-programming-languages', lugar: '§3.3.2' }],
});
