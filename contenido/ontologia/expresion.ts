import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'expresion',
  nombre: 'expresión',
  ingles: 'expression',
  variantes: ['expresiones', 'expression'],
  necesidad:
    'En `suma = suma + caja[i].x` hay trozos que valen algo por sí mismos y se pueden meter unos dentro de otros. Hay que poder señalar uno y preguntar cuánto vale y de qué tipo es.',
  definicion:
    'Combinación de valores, nombres, operadores y llamadas que se calcula y da un valor de un tipo. Una expresión puede ser parte de otra más grande.',
  frontera:
    'No todas dan algo útil. Llamar a una función `void` es una expresión sin valor. Y calcular una expresión puede además cambiar cosas, como hace `i++`, que vale lo que había en `i` y luego le suma uno.',
  falsosAmigos: [
    {
      palabra: 'ecuación',
      idioma: 'es',
      aclaracion:
        'Leída como ecuación, `x = x + 1` no tiene solución. Leída como expresión, guarda en `x` lo que vale el lado derecho.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Casi todo lo que no es una palabra de control lo es, incluida la asignación, y por eso `if (x = 0)` compila.',
    },
    cpp: {
      como: 'Cada una tiene un tipo y además una categoría, que dice si se puede tomar su dirección o vaciar lo que contiene.',
    },
    java: {
      como: 'Como en C, pero la condición de un `if` tiene que ser `boolean`, así que `if (x = 0)` no compila cuando `x` es un entero.',
    },
    python: {
      como: 'La asignación corriente no es una expresión. Para dar valor dentro de una hay un operador aparte, `:=`.',
    },
    rust: {
      como: 'También lo son `if`, `match` y los bloques, que valen lo que valga su última línea sin punto y coma.',
    },
    cuda: {
      como: 'Las de C++.',
    },
  },
  vecinos: [
    {
      termino: 'operador',
      vinculo: 'presupone',
      explicacion: 'Las expresiones largas se hacen uniendo otras más cortas con operadores.',
    },
  ],
  citas: [
    {
      recurso: '04-especificacion-2024-wg14-c23-n3220',
      lugar: '§6.5',
    },
    {
      recurso: '07-spec-2023-wg21-cpp23-n4950',
      lugar: '§7',
    },
  ],
});
