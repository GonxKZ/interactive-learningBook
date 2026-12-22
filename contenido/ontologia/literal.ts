import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'literal',
  nombre: 'literal',
  ingles: 'literal',
  variantes: ['literales'],
  necesidad:
    'En `suma / 4` hay un valor que tiene nombre y otro escrito a la vista. El segundo no se guarda en ninguna variable, no puede cambiar, y aun así el compilador necesita saber de qué tipo es.',
  definicion:
    'Valor escrito directamente en el código fuente, como `10`, `31u`, `4.25`, `\'o\'` o `"hola"`. Su tipo sale de cómo está escrito.',
  frontera:
    'Un texto entre comillas es un caso aparte. No es solo un valor, porque ocupa un lugar en la memoria mientras dura el programa, y en C escribir encima es [[comportamiento-indefinido|comportamiento indefinido]].',
  falsosAmigos: [
    {
      palabra: 'constante',
      idioma: 'es',
      aclaracion:
        'La norma de C llama constantes a los números escritos y reserva *literal* para los textos. Aquí se usa la palabra más corriente para los dos.',
    },
  ],
  lenguajes: {
    c: {
      como: "Un número sin punto es un `int` si cabe, con `u` es `unsigned` y con punto es `double`. En C23, `'o'` es un `int`.",
    },
    cpp: {
      como: "Los de C, y se pueden inventar sufijos propios. Aquí `'o'` es un `char`.",
    },
    java: {
      como: 'Los enteros son `int` y con `L`, `long`. No hay enteros sin signo.',
    },
    python: {
      como: 'Los enteros no tienen tamaño máximo. Hay literales para listas, diccionarios y conjuntos.',
    },
    rust: {
      como: 'El sufijo puede ser el tipo entero, como en `31u32`, y si no se pone, lo deduce el compilador.',
    },
    cuda: {
      como: 'Los de C++. Conviene escribir `4.25f`, porque sin la `f` es un `double` y en muchas GPU se calcula bastante más despacio.',
    },
  },
  vecinos: [
    {
      termino: 'expresion',
      vinculo: 'es-un',
      explicacion: 'Un literal es la expresión más corta que hay. Vale lo que pone.',
    },
  ],
  citas: [
    {
      recurso: '04-especificacion-2024-wg14-c23-n3220',
      lugar: '§6.4.4 y §6.4.5',
    },
    {
      recurso: '07-spec-2023-wg21-cpp23-n4950',
      lugar: '§5.13',
    },
  ],
});
