import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'puntero-inteligente',
  nombre: 'puntero inteligente',
  ingles: 'smart pointer',
  variantes: ['punteros inteligentes', 'smart pointer', 'smart pointers'],
  necesidad:
    'Un `Particula*` lleva a una partícula y no dice si hay que liberarla, quién lo hace ni si todavía existe. Todo eso está en un comentario, o en la cabeza de alguien.',
  definicion:
    'Objeto que se usa como un puntero, con `*` y con `->`, y que además se ocupa de lo que hay al otro lado. En C++ son `std::unique_ptr` y `std::shared_ptr`. Con ellos va `std::weak_ptr`, que no tiene `*` ni `->` y solo sirve para preguntar.',
  frontera:
    'Es un objeto corriente con un destructor, sin nada especial del lenguaje. No protege de todo. Un puntero crudo sacado con `get()` cuelga igual que cualquier otro.',
  falsosAmigos: [
    {
      palabra: 'puntero etiquetado',
      idioma: 'es',
      aclaracion: 'Un puntero que lleva información en los bits que le sobran. No es dueño de nada.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay destructores que lo liberen.' },
    cpp: { como: 'Están en `<memory>` desde C++11.', codigo: 'auto p = std::make_unique<Particula>();' },
    java: { noExiste: 'No hace falta para la memoria, que la recoge el recolector.' },
    python: { noExiste: 'Todas las variables cuentan referencias, sin que haya que pedirlo.' },
    rust: {
      como: '`Box`, `Rc` y `Arc` son los más parecidos, y el compilador vigila lo que se presta.',
      codigo: 'let p = Box::new(particula);',
    },
    cuda: { noExiste: 'En el código de la GPU no están los de la biblioteca.' },
  },
  vecinos: [
    { termino: 'raii', vinculo: 'es-un', explicacion: 'Es lo mismo aplicado a la memoria dinámica.' },
    { termino: 'propiedad', vinculo: 'presupone', explicacion: 'Es lo que pone por escrito.' },
    { termino: 'puntero', vinculo: 'se-distingue-de', explicacion: 'El crudo solo dice dónde está algo.' },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§20.3' },
    { recurso: '07-paper-2003-dimov-n1450-shared-weak-ptr', lugar: '«I. Motivation»' },
  ],
});
