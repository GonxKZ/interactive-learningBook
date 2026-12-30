import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'registro-virtual',
  nombre: 'registro virtual',
  ingles: 'virtual register',
  variantes: ['registros virtuales', 'virtual register', 'virtual registers'],
  necesidad:
    'Un procesador tiene unos pocos registros, y repartirlos bien exige mirar la función entera. Quien traduce una expresión todavía no puede saber cuáles estarán libres.',
  definicion:
    'Un nombre que un compilador da al resultado de una instrucción, como si el procesador tuviera tantos [[registro|registros]] como hicieran falta. Más tarde, otra parte del compilador decide en qué registro de verdad cae cada uno.',
  frontera:
    'Dos registros virtuales pueden acabar en el mismo registro del procesador si no se necesitan a la vez, y uno solo puede pasar un rato en la pila. En LLVM cada uno se escribe en una sola instrucción. Otras representaciones, como RTL en GCC, dejan escribirlos varias veces.',
  falsosAmigos: [
    {
      palabra: 'memoria virtual',
      idioma: 'es',
      aclaracion:
        'La memoria virtual existe mientras el programa se ejecuta, y el procesador traduce cada dirección. De los registros virtuales no queda nada en el ejecutable.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'registro-arquitectonico',
      vinculo: 'se-distingue-de',
      explicacion:
        'Los arquitectónicos son los que se nombran en ensamblador, como `rax`. Hay un número fijo, y el compilador coloca en ellos los virtuales.',
    },
    {
      termino: 'renombrado-de-registros',
      vinculo: 'se-distingue-de',
      explicacion:
        'El procesador también estrena un registro en cada escritura, pero lo hace mientras ejecuta y con registros que existen.',
    },
  ],
  citas: [
    { recurso: '06-2004-lattner-adve-llvm-cgo', lugar: '§2.1, p. 3' },
    { recurso: '06-2026-llvm-language-reference-manual', lugar: '«Identifiers»' },
  ],
});
