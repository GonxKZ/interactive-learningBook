import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'clase-abstracta',
  nombre: 'clase abstracta',
  ingles: 'abstract class',
  variantes: [
    'clases abstractas',
    'función virtual pura',
    'funciones virtuales puras',
    'virtual pura',
    'abstract class',
    'pure virtual',
  ],
  necesidad:
    'Todo nodo tiene un valor, pero un nodo a secas no lo tiene. Hay que poder decir que falta y que nadie cree uno así.',
  definicion:
    'Clase con alguna función virtual sin terminar, marcada con `= 0`. No se pueden crear objetos suyos, y sirve de base para otras que sí la terminen.',
  frontera:
    'Puede tener datos, constructores y funciones normales. Y una función con `= 0` también puede tener código, que solo se ejecuta si alguien la llama por su nombre completo.',
  falsosAmigos: [
    {
      palabra: 'tipo abstracto de datos',
      idioma: 'es',
      aclaracion:
        'El que se describe por sus operaciones y no por cómo está hecho. Una clase que no es abstracta puede serlo.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Un puntero nulo en la tabla es lo más parecido, y nadie lo comprueba.' },
    cpp: { como: 'Con `= 0` en alguna de sus funciones.', codigo: 'virtual double valor() const = 0;' },
    java: { como: 'Con `abstract`, o con una interfaz.', codigo: 'abstract double valor();' },
    python: { como: 'Con el módulo `abc`. Se comprueba al crear el objeto.', codigo: '@abstractmethod' },
    rust: { como: 'Un rasgo con funciones sin cuerpo.', codigo: 'trait Nodo { fn valor(&self) -> f64; }' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    { termino: 'clase-base', vinculo: 'es-un', explicacion: 'Es una que no se puede usar sola.' },
    { termino: 'funcion-virtual', vinculo: 'presupone', explicacion: 'Lo que le falta es una de ellas.' },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.7.4, párr. 1 a 4' }],
});
