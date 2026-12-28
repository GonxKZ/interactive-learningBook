import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arranque-de-un-compilador',
  nombre: 'arranque de un compilador',
  ingles: 'bootstrapping',
  variantes: ['arrancar un compilador', 'arranque del compilador', 'bootstrapping', 'bootstrap'],
  necesidad:
    'Un compilador escrito en su propio lenguaje no se puede compilar hasta que exista un compilador de ese lenguaje.',
  definicion:
    'Conseguir el primer compilador de un lenguaje, o el primero para una máquina, a partir de lo que ya hay. Se escribe en otro lenguaje, se traduce a mano o se compila en otra máquina, y desde ahí se sigue con él mismo.',
  frontera:
    'Se hace una vez. Lo que viene después, compilar cada versión con la anterior, es lo normal de un compilador que se compila a sí mismo.',
  falsosAmigos: [
    {
      palabra: 'bootstrap',
      idioma: 'en',
      aclaracion:
        'También se llama así el arranque de un ordenador, que carga un programa pequeño para que cargue el sistema. Y en estadística es otra cosa, sacar muestras de la propia muestra.',
    },
  ],
  lenguajes: {
    c: { como: 'El primero creció del de B, que estaba escrito en B y antes en TMG.' },
    cpp: {
      como: 'Un compilador actual está escrito en C++. Se compila con otro que ya estuviera en la máquina.',
    },
    java: { como: '`javac` está escrito en Java y se compila con la versión anterior.' },
    python: {
      como: 'CPython está escrito en C, así que le basta con un compilador de C.',
    },
    rust: {
      como: '`rustc` se baja ya compilado, en la versión beta más reciente, y con ella se compila la nueva.',
    },
    cuda: { noExiste: '`nvcc` se distribuye compilado, y no está escrito en CUDA.' },
  },
  vecinos: [
    { termino: 'compilador', vinculo: 'presupone', explicacion: 'Es lo que hay que conseguir.' },
    {
      termino: 'autoalojamiento',
      vinculo: 'se-distingue-de',
      explicacion:
        'Un compilador escrito en otro lenguaje también arranca. Lo que le falta es compilarse a sí mismo.',
    },
  ],
  citas: [
    { recurso: '05-1993-ritchie-hopl2-development-of-c-language-pdf', lugar: 'p. 5' },
    { recurso: '05-2005-wirth-good-ideas-through-the-looking-glass', lugar: '§5.5, p. 24' },
    { recurso: '10-2026-rustc-dev-guide-print', lugar: '«What Bootstrapping does»' },
  ],
});
