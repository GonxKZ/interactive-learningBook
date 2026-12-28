import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sentencia-de-expansion',
  nombre: 'sentencia de expansión',
  ingles: 'expansion statement',
  variantes: ['expansion statement', 'template for'],
  necesidad:
    'Los campos de una clase tienen cada uno su tipo, y el cuerpo de un `for` se compila una sola vez, con un tipo para cada variable. Recorrerlos pedía plantillas recursivas o una lambda por elemento.',
  definicion:
    '`template for`, que repite un bloque al compilar, una vez por cada elemento de una lista. En cada copia la variable puede tener otro tipo u otro valor constante.',
  frontera:
    'No es un bucle que el optimizador haya desenrollado. Ese ya estaba compilado con un solo tipo, y desenrollarlo no cambia lo que hace. Tampoco vale si no se sabe al compilar cuántos elementos hay.',
  falsosAmigos: [
    {
      palabra: 'expansión de paquete',
      idioma: 'es',
      aclaracion:
        'La de los puntos suspensivos repite un trozo de una expresión. Esta repite sentencias enteras.',
    },
  ],
  lenguajes: {
    c: {
      como: 'No existe. Una macro que recibe otra puede repetir un trozo de texto por cada nombre de una lista.',
    },
    cpp: {
      como: 'Desde C++26. La lista puede ir entre llaves, ser algo que se reparta con `auto [a, b]`, o una secuencia de tamaño conocido.',
      codigo: 'template for (auto x : tupla) escribir(x);',
    },
    java: { como: 'No existe. Un `for` sobre objetos de clases distintas los trata a todos como `Object`.' },
    python: {
      como: 'No hace falta. En un `for`, cada elemento puede ser de un tipo.',
      codigo: 'for x in (1, 2.5, "a"): print(x)',
    },
    rust: {
      como: 'No existe como sentencia. Lo hacen las repeticiones de una macro.',
      codigo: '$( escribir($x); )*',
    },
    cuda: { como: 'Depende de la edición de C++ que admita el compilador de CUDA que se use.' },
  },
  vecinos: [
    {
      termino: 'expansion-de-paquete',
      vinculo: 'alternativa-a',
      explicacion:
        'Con un paquete se puede plegar una llamada por elemento. Aquí caben `return`, `break` y varias líneas.',
    },
    {
      termino: 'instanciacion',
      vinculo: 'se-implementa-con',
      explicacion: 'La norma define las copias como instanciaciones repetidas del cuerpo.',
    },
  ],
  citas: [
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§8.7' },
    { recurso: '08-paper-2025-katz-p1306r5-expansion-statements', lugar: '§2 y §3' },
  ],
});
