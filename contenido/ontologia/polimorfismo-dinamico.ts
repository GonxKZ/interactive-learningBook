import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'polimorfismo-dinamico',
  nombre: 'polimorfismo dinámico',
  ingles: 'dynamic polymorphism',
  variantes: ['polimorfismo en ejecución', 'polimorfismo al ejecutar'],
  necesidad:
    'Un programa de dibujo tiene en la misma lista círculos, rectángulos y lo que alguien añada el año que viene, y al recorrerla no sabe qué le va a tocar.',
  definicion:
    'Que una sola función compilada sirva para objetos de varios tipos porque cada objeto lleva consigo la manera de saber qué hacer con él. En C++ se tiene con funciones virtuales.',
  frontera:
    'El compilador comprueba igual que la llamada es correcta. Lo que se deja para luego es a cuál de las funciones se llama.',
  falsosAmigos: [],
  lenguajes: {
    c: { como: 'Una tabla de punteros a función escrita a mano.' },
    cpp: { como: 'Una clase base con funciones virtuales.', codigo: 'virtual double area() const = 0;' },
    java: { como: 'Es lo que hacen todos los métodos, salvo los `static`, los `private` y los `final`.' },
    python: { como: 'Cada llamada busca el método en el objeto. No hace falta ninguna base común.' },
    rust: { como: '`dyn Forma`, que es un puntero al dato y otro a la tabla.' },
    cuda: { como: 'Hay funciones virtuales, y el objeto tiene que haberse creado en la tarjeta.' },
  },
  vecinos: [
    {
      termino: 'polimorfismo-estatico',
      vinculo: 'se-distingue-de',
      explicacion: 'El otro escribe una función para cada tipo.',
    },
    {
      termino: 'despacho-dinamico',
      vinculo: 'se-implementa-con',
      explicacion: 'Es cómo se elige la función.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.7.3' }],
});
