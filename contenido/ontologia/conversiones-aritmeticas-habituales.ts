import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'conversiones-aritmeticas-habituales',
  nombre: 'conversiones aritméticas habituales',
  ingles: 'usual arithmetic conversions',
  variantes: ['conversión aritmética habitual'],
  necesidad:
    'El procesador suma dos enteros o suma dos `double`. No tiene una instrucción para uno de cada, y en el programa se escribe `1 + 0.5`.',
  definicion:
    'Las reglas que eligen un tipo común para los dos operandos de una operación. Si uno es de coma flotante gana él. Entre enteros gana el más ancho, y a igual anchura el que no tiene signo.',
  frontera:
    'El tipo sale de los tipos y nunca de los valores. Que `-1` no quepa en un `unsigned` no cambia nada.',
  falsosAmigos: [
    {
      palabra: 'habitual',
      idioma: 'es',
      aclaracion:
        'Es una traducción de *usual*. Aquí no quiere decir «casi siempre», sino las que se aplican salvo que un operador diga otra cosa.',
    },
  ],
  lenguajes: {
    c: { como: 'Las mismas reglas.', codigo: '-1 < 0u  /* 0 */' },
    cpp: {
      como: 'Se aplican a la aritmética, a las comparaciones y a las dos ramas de `?:`.',
      codigo: '-1 < 0u  // false',
    },
    java: {
      como: 'Gana `double`, después `float`, después `long`, y si no `int`. Como no hay enteros sin signo, no hay sorpresas con el signo.',
    },
    python: {
      como: 'Un entero y un decimal dan un decimal. Las comparaciones entre los dos son exactas, sin convertir.',
    },
    rust: { noExiste: 'Los dos operandos tienen que ser del mismo tipo. `1i32 < 2u32` no compila.' },
    cuda: { como: 'Las mismas que en C++, en el código de la CPU y en el de la GPU.' },
  },
  vecinos: [
    { termino: 'conversion-implicita', vinculo: 'es-un', explicacion: 'Ocurren sin que se escriba nada.' },
    {
      termino: 'entero-sin-signo',
      vinculo: 'presupone',
      explicacion: 'Es el que gana cuando los dos son igual de anchos.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.4, párr. 1' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.3.1.8' },
  ],
});
