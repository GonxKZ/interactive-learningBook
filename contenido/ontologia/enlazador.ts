import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'enlazador',
  nombre: 'enlazador',
  ingles: 'linker',
  variantes: ['enlazadores', 'linker', 'link editor', 'program linker'],
  necesidad:
    'Un programa se compila por partes, y ninguna sabe dónde quedarán las demás. Alguien tiene que juntarlas y poner las direcciones que faltan.',
  definicion:
    'Programa que recibe [[archivo-objeto|archivos objeto]] y bibliotecas y escribe un ejecutable o una [[biblioteca-compartida|biblioteca compartida]]. Empareja cada nombre usado con su definición, da una dirección a cada sección y rellena los huecos.',
  frontera:
    'No entiende el lenguaje en que se escribió el programa. Trabaja con nombres y con bytes, y no comprueba que dos partes estén de acuerdo en los tipos. Lo que está en una biblioteca compartida lo deja a medias para que otro lo termine al arrancar.',
  falsosAmigos: [
    {
      palabra: 'enlazador dinámico',
      idioma: 'es',
      aclaracion:
        'Es otro programa. Trabaja cada vez que se arranca un ejecutable, y sigue con lo que este dejó pendiente.',
    },
    {
      palabra: 'gcc',
      idioma: 'en',
      aclaracion: '`gcc principal.o -o programa` enlaza porque llama a `ld`. Él solo prepara la orden.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Lo llama el controlador del compilador, `gcc` o `clang`. En Linux suele ser `ld`, de GNU, y se puede cambiar con `-fuse-ld`.',
    },
    cpp: { como: 'El mismo que en C. Recibe los nombres decorados y no sabe que lo están.' },
    java: {
      noExiste:
        'La máquina virtual busca cada clase la primera vez que hace falta. No hay un paso que las junte todas.',
    },
    python: { noExiste: '`import` busca y ejecuta un módulo mientras el programa corre.' },
    rust: { como: '`rustc` llama a uno al final, el del sistema o el que lleva consigo.' },
    cuda: {
      como: 'Hay dos. `nvlink` junta el código de la GPU, y después el de siempre junta el de la CPU.',
    },
  },
  vecinos: [
    {
      termino: 'relocalizacion',
      vinculo: 'se-implementa-con',
      explicacion: 'Cada una le dice qué hueco rellenar y con qué cuenta.',
    },
    {
      termino: 'simbolo',
      vinculo: 'presupone',
      explicacion: 'Los nombres que empareja son los símbolos de los objetos.',
    },
  ],
  citas: [
    { recurso: '06-2007-taylor-linkers-complete-20-parts', lugar: 'partes 1 y 2' },
    { recurso: '06-2026-gnu-ld-linker-manual', lugar: '§1' },
  ],
});
