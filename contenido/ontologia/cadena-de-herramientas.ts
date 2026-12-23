import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cadena-de-herramientas',
  nombre: 'cadena de herramientas',
  ingles: 'toolchain',
  variantes: ['cadenas de herramientas', 'toolchain', 'tool chain'],
  necesidad:
    'Dos personas compilan el mismo texto con la misma versión de GCC y les salen ejecutables distintos, porque una tiene otro enlazador u otra biblioteca de C. Decir qué compilador se ha usado no basta para repetir el resultado.',
  definicion:
    'El conjunto de programas y archivos que convierten un texto en un ejecutable para una máquina concreta: controlador, compilador, ensamblador, enlazador, cabeceras, bibliotecas y archivos de arranque.',
  frontera:
    'No incluye el editor, ni el depurador, ni herramientas como `make`, que deciden cuándo llamar a la cadena y no participan en lo que sale. Cada pieza se puede cambiar por otra que lea y escriba los mismos formatos.',
  falsosAmigos: [
    {
      palabra: 'cadena',
      idioma: 'es',
      aclaracion:
        'Aquí es una detrás de otra, como en una cadena de montaje. Nada que ver con una cadena de caracteres.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'controlador-del-compilador',
      vinculo: 'se-implementa-con',
      explicacion: 'Es quien llama a cada pieza y le dice dónde están las otras.',
    },
    {
      termino: 'ejecutable',
      vinculo: 'se-distingue-de',
      explicacion:
        'El ejecutable es lo que sale. Lleva dentro trozos de la cadena, como el código de arranque, que por eso cambian si cambia ella.',
    },
    {
      termino: 'biblioteca-estandar',
      vinculo: 'presupone',
      explicacion:
        'Para compilar hacen falta sus cabeceras y para enlazar, su código. Suele venir de otro proyecto distinto del compilador.',
    },
  ],
  citas: [
    { recurso: '06-2026-clang-driver-design-internals', lugar: '«Bind: Tool & Filename Selection»' },
    { recurso: '06-2026-gcc-using-gnu-compiler-collection', lugar: '§3.2, p. 34' },
  ],
});
