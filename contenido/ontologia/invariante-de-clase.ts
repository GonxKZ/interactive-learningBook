import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'invariante-de-clase',
  nombre: 'invariante de clase',
  ingles: 'class invariant',
  variantes: ['invariantes de clase', 'class invariants', 'invariante de una clase'],
  necesidad:
    'Una fracción con un 0 abajo no es una fracción, y sus dos enteros no lo dicen. Si la condición no tiene nombre ni sitio, cada función la comprueba por si acaso o se fía de que otra lo haya hecho.',
  definicion:
    'Condición sobre los miembros de un [[objeto]] que establece el [[constructor]] y que vuelve a cumplirse cada vez que termina una función miembro llamada desde fuera. Las funciones de la clase pueden contar con ella al empezar.',
  frontera:
    'A mitad de una función puede dejar de ser cierta durante unas líneas. Si en ese momento se llama a código ajeno o lee otro hilo, verán el objeto a medias. Tampoco se cumple mientras el constructor trabaja ni durante el destructor.',
  falsosAmigos: [
    {
      palabra: 'invariante',
      idioma: 'es',
      aclaracion:
        'La de un bucle se comprueba al principio y al final de cada vuelta, y habla de las variables del bucle. La de una clase se comprueba antes y después de cada llamada, y habla de un objeto.',
    },
    {
      palabra: 'constant',
      idioma: 'en',
      aclaracion:
        'Invariante no quiere decir que los datos no cambien. Cambian, y la condición sigue siendo cierta con los valores nuevos.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se escribe en un comentario y se cumple por acuerdo. Un tipo opaco ayuda, porque quien lo usa no puede tocar los campos.',
    },
    cpp: {
      como: 'Miembros privados, un constructor que comprueba y funciones que la dejan cumplida al acabar.',
      codigo:
        'Fraccion(int num, int den) : num_{num}, den_{den} {\n    if (den_ == 0) throw std::invalid_argument{"denominador 0"};\n}',
    },
    java: {
      como: 'Igual que en C++, con campos `private` y un constructor que lanza. En un `record`, la comprobación va en su constructor compacto.',
    },
    python: {
      como: 'Se comprueba en `__init__`. Los atributos siguen a la vista, y lo que impide cambiarlos es la costumbre de no tocar los que empiezan por `_`.',
    },
    rust: {
      como: 'Campos privados del módulo y una función que comprueba y devuelve `Result`, con el valor hecho o con el error.',
    },
    cuda: {
      como: 'Vale lo de C++. `cudaMemcpy` copia bytes y no llama a ningún constructor, así que lo que llega a la GPU cumple la condición solo si la cumplía al salir.',
    },
  },
  vecinos: [
    {
      termino: 'invariante',
      vinculo: 'se-distingue-de',
      explicacion:
        'Las dos son condiciones que se mantienen. Aquella acompaña a un bucle y esta, a un objeto.',
    },
    {
      termino: 'encapsulacion',
      vinculo: 'se-implementa-con',
      explicacion:
        'Si cualquiera puede escribir en los miembros, nadie puede asegurar que la condición se cumpla.',
    },
    {
      termino: 'constructor',
      vinculo: 'presupone',
      explicacion: 'Alguien tiene que hacerla cierta por primera vez.',
    },
  ],
  citas: [
    { recurso: '07-guide-2026-isocpp-core-guidelines', lugar: 'C.2, C.40 e I.5' },
    { recurso: '05-1993-stroustrup-hopl2-history-of-cpp-1979-1991', lugar: '§2.4.8, págs. 14 y 15' },
  ],
});
