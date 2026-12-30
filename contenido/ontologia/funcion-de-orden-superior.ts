import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'funcion-de-orden-superior',
  nombre: 'función de orden superior',
  ingles: 'higher-order function',
  variantes: ['funciones de orden superior', 'higher-order functions'],
  necesidad:
    'Tres funciones recorren una lista con el mismo bucle y solo se distinguen en una línea. Para escribir el bucle una vez hay que poder pasarle esa línea.',
  definicion: 'Función que recibe otra función como argumento, o que devuelve una.',
  frontera:
    'Hace falta que el lenguaje trate las funciones como valores que se guardan y se pasan. C puede pasar la dirección de una función, y con eso basta para recibirlas. Para devolver una función que recuerde algo necesita además un sitio donde guardar lo que recuerda.',
  falsosAmigos: [
    {
      palabra: 'plantilla',
      idioma: 'es',
      aclaracion:
        'En C++ también sirve para escribir un bucle una vez. La elección se hace al compilar, y con cada función distinta sale otra copia del código.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'funcion',
      vinculo: 'presupone',
      explicacion: 'Es una función como las demás, con un parámetro o un resultado que también lo es.',
    },
    { termino: 'puntero-a-funcion', vinculo: 'se-implementa-con', explicacion: 'Es lo que recibe en C.' },
  ],
  citas: [{ recurso: '09-1989-hughes-why-functional-programming-matters', lugar: 'pp. 4 a 6' }],
});
