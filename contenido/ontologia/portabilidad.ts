import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'portabilidad',
  nombre: 'portabilidad',
  ingles: 'portability',
  variantes: ['portable', 'portables', 'portability'],
  necesidad:
    'Llega una máquina nueva y hay que decidir qué se hace con los programas de la vieja. Escribirlos otra vez puede costar años.',
  definicion:
    'Lo poco que cuesta llevar un programa de una máquina o de un sistema a otro, comparado con escribirlo de nuevo.',
  frontera:
    'Es cuestión de cuánto. Un programa puede compilarse en dos máquinas sin tocar una línea y dar resultados distintos, porque contaba con que un `int` mide 4 bytes o con el orden de los bytes. Que compile no quiere decir que sea portable.',
  falsosAmigos: [
    {
      palabra: 'aplicación portable',
      idioma: 'es',
      aclaracion:
        'Se dice también del programa que se lleva en una memoria USB y se usa sin instalarlo. Es otra cosa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'isa',
      vinculo: 'presupone',
      explicacion: 'Es lo que más cambia de una máquina a otra, y lo que un compilador puede ocultar.',
    },
    {
      termino: 'compilador',
      vinculo: 'se-implementa-con',
      explicacion: 'Se vuelve a compilar en vez de volver a escribir.',
    },
  ],
  citas: [
    { recurso: '05-1993-ritchie-hopl2-development-of-c-language-pdf', lugar: 'pp. 9 y 14' },
    { recurso: '06-1978-johnson-tour-through-portable-c-compiler-pcc', lugar: 'p. 1' },
  ],
});
