import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'handle',
  nombre: 'handle',
  ingles: 'handle',
  variantes: ['handles', 'manejador', 'manejadores'],
  necesidad:
    'Quien guarda los objetos quiere poder moverlos, liberarlos o cambiar cómo los guarda sin avisar a todos los que los usan. Hace falta darles algo que sirva para pedir el objeto y que no diga dónde está.',
  definicion:
    'Un valor que identifica un [[objeto|objeto]] y que solo entiende quien lo dio. Se guarda, se compara y se presenta, y quien lo dio busca el objeto.',
  frontera:
    'No es un puntero aunque por dentro lo sea. Con un handle no se llega al objeto sin pasar por quien lo dio, y no se hacen cuentas con él. Que detecte si el objeto ha desaparecido no viene incluido, y depende de que lleve una generación o algo parecido.',
  falsosAmigos: [
    {
      palabra: 'handle',
      idioma: 'en',
      aclaracion:
        'En inglés es el asa de una taza. *To handle an error* es otra cosa, ocuparse de un error, y en una red social *handle* es el nombre de usuario.',
    },
  ],
  lenguajes: {
    c: {
      como: 'El entero que da `open` es uno, y el núcleo del sistema operativo sabe a qué archivo se refiere. Los que se escriben a mano conviene meterlos en una `struct`, para que el compilador no deje mezclar los de dos clases.',
    },
    cpp: { como: 'Igual que en C, con una clase para cada tipo de objeto.' },
    java: {
      como: 'Rara vez hacen falta para la memoria, porque las referencias siguen valiendo cuando el recolector mueve el objeto.',
    },
    python: { como: '`archivo.fileno()` da el que usa el sistema operativo para ese archivo.' },
    rust: {
      como: 'Se usan mucho en las colecciones cuyos elementos se refieren unos a otros, donde guardar referencias obligaría a tener la colección prestada.',
    },
    cuda: { como: 'Los *streams*, los eventos y las texturas se manejan con uno.' },
  },
  vecinos: [
    {
      termino: 'puntero',
      vinculo: 'alternativa-a',
      explicacion: 'Se sigue directamente, y deja de valer si el objeto se muda.',
    },
    {
      termino: 'indice',
      vinculo: 'alternativa-a',
      explicacion: 'Un índice solo dice un sitio. Un handle puede decir también de quién era.',
    },
  ],
  citas: [
    {
      recurso: '04-guia_curso-2018-floooh-handles',
      lugar: '«Public index-handles instead of pointers» y «Memory safety considerations»',
    },
  ],
});
