import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ensamblador',
  nombre: 'ensamblador',
  ingles: 'assembly language',
  variantes: ['assembly', 'assembler'],
  necesidad:
    'Nadie lee `48 03 04 cf` y ve una suma. Hace falta escribir las instrucciones con palabras sin perder el control de cuáles son.',
  definicion:
    'Escritura en texto del [[codigo-maquina|código máquina]], casi siempre con una línea por instrucción. También se llama así el programa que traduce ese texto a bytes.',
  frontera:
    'No hay un solo ensamblador: cada ISA tiene el suyo, y la de x86-64 se escribe de dos maneras, la de AT&T y la de Intel, con los operandos en orden contrario. Y una línea no siempre es una instrucción, porque hay directivas que solo hablan con el ensamblador y pseudoinstrucciones que se convierten en otra o en varias.',
  falsosAmigos: [
    {
      palabra: 'assembler',
      idioma: 'en',
      aclaracion: 'En inglés es el programa. El lenguaje se llama *assembly* o *assembly language*.',
    },
    {
      palabra: 'ensamblado',
      idioma: 'es',
      aclaracion: 'En .NET, un *assembly* es un archivo con código compilado, listo para usarse.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'desensamblador',
      vinculo: 'se-distingue-de',
      explicacion: 'Uno va del texto a los bytes y el otro, de los bytes al texto.',
    },
    {
      termino: 'compilador',
      vinculo: 'se-distingue-de',
      explicacion:
        'El compilador decide qué instrucciones usar. El ensamblador recibe las instrucciones ya elegidas.',
    },
  ],
  citas: [{ recurso: 'cmu-15213-2015-05-machine-basics', lugar: 'diapositiva 11' }],
});
