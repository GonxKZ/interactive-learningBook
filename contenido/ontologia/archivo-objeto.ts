import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'archivo-objeto',
  nombre: 'archivo objeto',
  ingles: 'object file',
  variantes: ['archivos objeto', 'fichero objeto', 'código objeto', 'relocatable file'],
  necesidad:
    'Cada parte de un programa se compila por su cuenta, sin saber dónde quedarán las demás. El resultado hay que guardarlo de forma que otro lo pueda terminar.',
  definicion:
    'Lo que deja el compilador al traducir una parte de un programa. Lleva [[codigo-maquina|código máquina]] y datos repartidos en [[seccion|secciones]], los nombres que define, los que necesita y una nota por cada hueco que falta por rellenar.',
  frontera:
    'Aunque su código sea el definitivo casi del todo, no se puede ejecutar. No tiene punto de entrada, ni direcciones, ni dice qué hay que llevar a la memoria. Tampoco guarda los tipos ni las líneas, salvo que se pida información de depuración.',
  falsosAmigos: [
    {
      palabra: 'objeto',
      idioma: 'es',
      aclaracion:
        'Un [[objeto]] de C es un trozo de memoria con un tipo, y uno de Java, lo que crea `new`. Este nombre viene de *código objeto*, lo que se obtiene al traducir el código fuente.',
    },
    {
      palabra: 'object file',
      idioma: 'en',
      aclaracion:
        'En la especificación de ELF también son *object files* los ejecutables y las bibliotecas compartidas. A los de este término los llama *relocatable files*.',
    },
  ],
  lenguajes: {
    c: { como: 'Un `.o` por cada `.c`, con `gcc -c`. En Windows se llaman `.obj` y usan otro formato.' },
    cpp: {
      como: 'Igual que en C. Además lleva sus nombres con los tipos dentro y funciones que pueden estar repetidas en varios objetos.',
    },
    java: {
      noExiste:
        'Cada clase va en un `.class`, con bytecode y los nombres de lo que usa. La máquina virtual los busca al ejecutar, y nadie los junta antes.',
    },
    python: {
      noExiste:
        'Un `.pyc` guarda el bytecode de un módulo y se ejecuta sin más preparación. Las extensiones escritas en C sí pasan por archivos objeto.',
    },
    rust: {
      como: '`rustc` los crea y los borra al acabar. Con `--emit=obj` se quedan.',
    },
    cuda: {
      como: 'El `.o` de `nvcc` lleva el código de la CPU y, guardado como datos, el de la GPU.',
    },
  },
  vecinos: [
    {
      termino: 'seccion',
      vinculo: 'se-implementa-con',
      explicacion: 'Todo lo que lleva, menos la cabecera, está en alguna.',
    },
    {
      termino: 'biblioteca-compartida',
      vinculo: 'se-distingue-de',
      explicacion:
        'También es un ELF y se puede enlazar con ella, pero ya está terminada. Tiene direcciones propias y se carga entera.',
    },
  ],
  citas: [
    { recurso: '06-1998-elf64-object-file-format-v1-5', lugar: '§1, p. 1 y 2' },
    { recurso: '06-2026-gnu-binutils-manual', lugar: '§3' },
  ],
});
