import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'metodo',
  nombre: 'método',
  ingles: 'method',
  variantes: ['métodos', 'methods'],
  necesidad:
    'A un camión y a un coche se les pregunta lo mismo, cuánto pagan, y cada uno lo calcula a su manera. Hay que poder escribir las dos cuentas con el mismo nombre y que se use la buena.',
  definicion:
    'Función que atiende una de las cosas que se le pueden pedir a un objeto. Cuál se ejecuta depende del objeto al que se le pida.',
  frontera:
    'Pedir y atender son dos cosas. El mensaje `tarifa` es uno, y los métodos que lo atienden pueden ser cientos, uno en cada clase que lo haga a su manera. En C++ y en Java se llama método también a la función que no puede cambiar de una clase a otra.',
  falsosAmigos: [
    {
      palabra: 'método científico',
      idioma: 'es',
      aclaracion: 'Una manera ordenada de trabajar. Aquí es un trozo de programa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'funcion', vinculo: 'es-un', explicacion: 'Es una función que recibe además el objeto.' },
    {
      termino: 'clase',
      vinculo: 'parte-de',
      explicacion: 'En los lenguajes con clases se escribe en una de ellas.',
    },
  ],
  citas: [{ recurso: '05-1983-goldberg-robson-smalltalk80-blue-book', lugar: 'pp. 6 a 8' }],
});
