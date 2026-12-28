import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'thinlto',
  nombre: 'ThinLTO',
  ingles: 'ThinLTO',
  variantes: ['LTO con resúmenes', 'thin LTO', 'Thin LTO'],
  necesidad:
    'Optimizar al enlazar con el programa entero en la memoria deja de ser práctico cuando el programa es grande. Tarda mucho, gasta mucha memoria y hay que repetirlo todo por un cambio de una línea.',
  definicion:
    'Una manera de optimizar entre archivos en la que, al enlazar, solo se leen unos resúmenes. Con ellos se decide qué funciones copia cada archivo de los demás, y después cada uno se termina de compilar por su lado y a la vez que los otros.',
  frontera:
    'El programa entero no está junto en ningún momento. Lo que no salga en los resúmenes no se puede tener en cuenta, y por eso no equivale siempre a juntarlo todo en un módulo.',
  falsosAmigos: [
    {
      palabra: 'enlazado dinámico',
      idioma: 'es',
      aclaracion:
        'Ese junta el programa con sus bibliotecas cuando arranca, sin compilar nada. Aquí se compila al enlazar, antes de que haya ejecutable.',
    },
  ],
  lenguajes: {
    c: { como: 'Con Clang, `-flto=thin` al compilar y al enlazar. GCC reparte el trabajo de otra manera.' },
    cpp: { como: 'Igual que en C.' },
    java: {
      como: 'No le hace falta. La máquina virtual compila mientras el programa corre, con todas las clases que ya se han cargado delante.',
    },
    python: { como: 'No hay nada parecido en CPython.' },
    rust: { como: '`lto = "thin"` en el perfil de Cargo. Usa el de LLVM.' },
    cuda: { como: 'En la parte de la CPU, la de su compilador.' },
  },
  vecinos: [
    {
      termino: 'unidad-de-traduccion',
      vinculo: 'presupone',
      explicacion: 'El resumen cuenta lo que hay en una, y lo leen las demás.',
    },
    {
      termino: 'representacion-intermedia',
      vinculo: 'se-implementa-con',
      explicacion: 'Es lo que se guarda en el archivo objeto, y de ahí se copian las funciones.',
    },
    {
      termino: 'optimizacion-guiada-por-perfil',
      vinculo: 'se-distingue-de',
      explicacion:
        'Con ThinLTO el compilador ve más código, y con un perfil sabe cuál importa. Se pueden usar juntos.',
    },
  ],
  citas: [
    { recurso: 'johnson-2017-thinlto', lugar: '§1 y §4, págs. 111 y 114' },
    { recurso: 'clang-2026-thinlto', lugar: '«Introduction»' },
  ],
});
