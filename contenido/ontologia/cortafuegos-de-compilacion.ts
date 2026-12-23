import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cortafuegos-de-compilacion',
  nombre: 'cortafuegos de compilación',
  ingles: 'compilation firewall',
  variantes: ['cortafuegos de compilacion'],
  necesidad:
    'En un programa grande, tocar una cabecera obliga a compilar cientos de archivos, y la mayoría no usa lo que se ha cambiado.',
  definicion:
    'Un sitio en el que los cambios se paran, de manera que lo que hay a un lado se pueda modificar sin volver a compilar lo del otro.',
  frontera:
    'Protege de lo que está escondido y de nada más. Una función pública nueva cambia la cabecera, y se compila todo.',
  falsosAmigos: [
    {
      palabra: 'cortafuegos',
      idioma: 'es',
      aclaracion:
        'El de una red filtra lo que llega de fuera. Este no filtra nada, solo evita que se propague un cambio.',
    },
  ],
  lenguajes: {
    c: { como: 'Un tipo incompleto en la cabecera y sus funciones en el `.c`.' },
    cpp: { como: 'Un PImpl, o una clase base sin datos y una función que crea la derivada.' },
    java: {
      noExiste: 'Se compila contra nombres. Cambiar un campo privado no obliga a compilar a los demás.',
    },
    python: { noExiste: 'Cada archivo se compila por separado cuando se importa.' },
    rust: { como: 'Se parte el programa en paquetes, que son lo que se compila de una vez.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [{ termino: 'pimpl', vinculo: 'se-implementa-con', explicacion: 'Es la manera más corriente.' }],
  citas: [
    { recurso: '07-guide-1997-sutter-gotw024', lugar: '«Problem»' },
    { recurso: '07-guide-2011-sutter-gotw100', lugar: '«1. What is the Pimpl Idiom, and why is it useful?»' },
  ],
});
