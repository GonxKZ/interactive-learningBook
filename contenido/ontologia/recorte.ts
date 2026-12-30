import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'recorte',
  nombre: 'recorte',
  ingles: 'slicing',
  variantes: ['object slicing', 'slicing', 'se recorta', 'recortar un objeto'],
  necesidad:
    'Un `Circulo` es una `Figura` con un radio de más. Si se copia en una variable de tipo `Figura`, no hay dónde poner el radio.',
  definicion:
    'Lo que pasa al copiar un objeto de una clase derivada en uno de su clase base. Se copia la parte que comparten y lo demás se pierde, junto con la versión propia de sus funciones virtuales.',
  frontera:
    'Solo ocurre al copiar o asignar. Con un puntero o una referencia a la base el objeto sigue entero, porque no se ha hecho otro. Tampoco es un error para el compilador, que lo hace sin avisar.',
  falsosAmigos: [
    {
      palabra: 'slice',
      idioma: 'en',
      aclaracion:
        'En Python, en Rust o en Go es un trozo de una secuencia, como `v[2:5]`, y se pide a propósito.',
    },
    {
      palabra: 'truncamiento',
      idioma: 'es',
      aclaracion: 'Es perder parte de un número al meterlo en un tipo más pequeño.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay clases derivadas.' },
    cpp: {
      como: 'Pasa al dar por valor un objeto derivado, al meterlo en un contenedor de la base y al atender una excepción por valor.',
      codigo: 'Figura f = circulo;   // f no tiene radio',
    },
    java: { noExiste: 'Las variables guardan referencias, y asignarlas no copia el objeto.' },
    python: { noExiste: 'Asignar da otro nombre al mismo objeto.' },
    rust: { noExiste: 'No hay herencia entre tipos con datos.' },
    cuda: { como: 'El de C++.' },
  },
  vecinos: [
    {
      termino: 'semantica-de-valor',
      vinculo: 'presupone',
      explicacion: 'Hace falta que la variable contenga el objeto, con un tamaño ya decidido.',
    },
  ],
  citas: [{ recurso: '07-guide-2026-isocpp-core-guidelines', lugar: 'C.67' }],
});
