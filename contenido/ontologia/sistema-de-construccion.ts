import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sistema-de-construccion',
  nombre: 'sistema de construcción',
  ingles: 'build system',
  variantes: ['sistemas de construcción', 'construcción', 'build'],
  necesidad:
    'Un programa de cien archivos se compila con cien órdenes. Repetirlas todas por cada cambio cuesta minutos, y repetir de menos deja un ejecutable hecho con trozos que no se corresponden.',
  definicion:
    'Un programa que sabe de qué archivos sale cada archivo y con qué orden se hace. Compara unos con otros, decide cuáles se han quedado viejos y vuelve a hacer solo esos, en un orden que respete las dependencias.',
  frontera:
    'No compila. Llama al [[controlador-del-compilador|controlador]] y a lo que haga falta. Tampoco lee el código, así que sus decisiones son tan buenas como las dependencias que le hayan dicho.',
  falsosAmigos: [
    {
      palabra: 'gestor de paquetes',
      idioma: 'es',
      aclaracion:
        'Trae bibliotecas de otros y elige sus versiones. `cargo`, en Rust, hace los dos trabajos, y de ahí viene la confusión.',
    },
    {
      palabra: 'integración continua',
      idioma: 'es',
      aclaracion:
        'Es construir y probar el programa en otra máquina con cada cambio. Dentro llama a un sistema de construcción.',
    },
  ],
  lenguajes: {
    c: {
      como: 'No trae ninguno. Los más usados son `make` y Ninja, casi siempre con CMake o Meson por encima.',
    },
    cpp: {
      como: 'Los mismos que en C. Con módulos tiene que averiguar además qué módulo necesita cada archivo antes de compilarlo.',
    },
    java: {
      como: 'Maven y Gradle, que también traen las bibliotecas. `javac` acepta muchos archivos en una orden y resuelve él las dependencias entre ellos.',
    },
    python: {
      noExiste:
        'No hay nada que construir antes de ejecutar. Los paquetes con partes en C sí usan uno para esas partes.',
    },
    rust: { como: '`cargo build`. Sabe qué *crates* han cambiado y en qué orden van.' },
    cuda: {
      como: 'Los de C++. CMake conoce CUDA como un lenguaje más y sabe qué archivos tiene que dar a `nvcc`.',
    },
  },
  vecinos: [
    {
      termino: 'unidad-de-traduccion',
      vinculo: 'presupone',
      explicacion:
        'Es lo más pequeño que puede volver a compilar. Si cambia una línea, se traduce otra vez la unidad entera.',
    },
    {
      termino: 'controlador-del-compilador',
      vinculo: 'se-distingue-de',
      explicacion:
        'El controlador encadena las etapas de una orden. El sistema de construcción decide qué órdenes hay que dar.',
    },
  ],
  citas: [{ recurso: '16_lib_2013_posa_ninja', lugar: '«The Design of Ninja» y «What Ninja Does»' }],
});
