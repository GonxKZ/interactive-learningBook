import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'componente',
  nombre: 'componente',
  ingles: 'component',
  variantes: ['componentes', 'component'],
  necesidad:
    'Una clase que lo hace todo crece hasta que nadie se atreve a tocarla, y con herencia hace falta una clase por cada combinación de lo que se puede hacer.',
  definicion:
    'Trozo de una cosa del juego que se ocupa de un solo asunto, como dónde está o cómo se dibuja. Lo que es cada cosa lo dicen los componentes que tiene. En un ECS son solo datos, y las funciones están aparte.',
  frontera:
    'Para saber qué le pasa a una cosa hay que mirar todos los sitios que leen sus componentes. Si dos asuntos se necesitan, hay que decidir cómo se avisan. En algo que no se combina con nada no arregla ningún problema.',
  falsosAmigos: [
    {
      palabra: 'component',
      idioma: 'en',
      aclaracion:
        'En las interfaces de usuario es una pieza que se dibuja y recuerda su estado. En Unity es un objeto con sus funciones, que cuelga de otro.',
    },
  ],
  lenguajes: {
    c: { como: 'Un `struct` por asunto, y un array de cada uno.' },
    cpp: {
      como: 'Un `struct` con unos pocos campos y sin funciones.',
      codigo: 'struct Velocidad { float x, y; };',
    },
    java: { como: 'Una clase pequeña que otra tiene como campo. Los objetos quedan sueltos en el montón.' },
    python: { como: 'Un `dataclass`, o las columnas de un array de NumPy si hay muchas.' },
    rust: { como: 'Un `struct` corriente. En Bevy se marca con `#[derive(Component)]`.' },
    cuda: { como: 'Un array por campo o por componente, que se pasa al núcleo como parámetro.' },
  },
  vecinos: [
    {
      termino: 'composicion',
      vinculo: 'presupone',
      explicacion: 'Una cosa se hace juntando otras más pequeñas, y no heredando de ellas.',
    },
    {
      termino: 'herencia',
      vinculo: 'alternativa-a',
      explicacion:
        'Con herencia, lo que sabe hacer una cosa lo dice su clase. Con componentes, los que tenga en ese momento.',
    },
    {
      termino: 'soa',
      vinculo: 'se-implementa-con',
      explicacion: 'Con todos los componentes de un tipo en su array, quien los usa los lee seguidos.',
    },
  ],
  citas: [
    { recurso: '15_lib_2014_nystrom_gpp_component', lugar: '«The Pattern»' },
    { recurso: '15_lib_2018_fabian_dodbook_04_component_based_objects', lugar: '«There is no entity»' },
  ],
});
