import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'asignacion-de-registros',
  nombre: 'asignación de registros',
  ingles: 'register allocation',
  variantes: ['register allocator', 'asignador de registros', 'asignadores de registros'],
  necesidad:
    'Un compilador trabaja como si hubiera infinitos registros, y el procesador tiene 16 o 32. Alguien tiene que decidir qué valor va en cada uno y cuáles se quedan fuera.',
  definicion:
    'La parte de un [[compilador]] que pone cada [[registro-virtual|registro virtual]] en un [[registro]] del procesador. Dos valores que hacen falta a la vez no pueden compartir registro, y los que no caben pasan un rato en la [[pila]].',
  frontera:
    'El mismo registro guarda valores distintos en momentos distintos, y un valor puede ir cambiando de sitio. Por eso preguntar en qué registro está una variable solo tiene respuesta para una línea concreta, y a veces no está en ninguno.',
  falsosAmigos: [
    {
      palabra: 'register',
      idioma: 'en',
      aclaracion:
        'La palabra `register` de C pedía al compilador que pusiera una variable en un registro. Los compiladores de hoy deciden por su cuenta.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'variable-viva',
      vinculo: 'presupone',
      explicacion:
        'Hay que saber hasta dónde hace falta cada valor para saber cuándo queda libre su registro.',
    },
    {
      termino: 'grafo-de-interferencia',
      vinculo: 'se-implementa-con',
      explicacion: 'Colorearlo es una de las dos maneras corrientes de hacerla.',
    },
    {
      termino: 'barrido-lineal',
      vinculo: 'se-implementa-con',
      explicacion: 'La otra, que tarda menos en compilar.',
    },
    {
      termino: 'renombrado-de-registros',
      vinculo: 'se-distingue-de',
      explicacion:
        'Eso lo hace el procesador mientras ejecuta, con registros que el programa no puede nombrar.',
    },
  ],
  citas: [
    { recurso: '06-2014-cmu-15411-pfenning-03-register-allocation', lugar: '§1, p. L3.1' },
    { recurso: '06-1996-george-appel-iterated-register-coalescing', lugar: 'p. 300 y 301' },
    { recurso: '06-2026-llvm-target-independent-code-generator', lugar: '«Register Allocation»' },
  ],
});
