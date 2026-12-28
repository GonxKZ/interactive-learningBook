import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ejecucion-simbolica',
  nombre: 'ejecución simbólica',
  ingles: 'symbolic execution',
  variantes: ['ejecutar con símbolos', 'symbolic execution'],
  necesidad: 'Hay un error que solo sale con una entrada entre millones, y al azar no se va a dar con ella.',
  definicion:
    'Recorrer un programa con incógnitas en vez de números, apuntar qué tiene que pasar para seguir cada camino y pedir a un resolutor una entrada que lo cumpla.',
  frontera:
    'Prueba caminos y no entradas. Un bucle puede tener tantos caminos como vueltas, y por eso se le pone un límite.',
  falsosAmigos: [
    {
      palabra: 'simbólico',
      idioma: 'es',
      aclaracion:
        'No tiene que ver con la tabla de símbolos ni con los enlaces simbólicos. Son las letras de una ecuación.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'comprobacion-de-modelos',
      vinculo: 'se-distingue-de',
      explicacion: 'Esa recorre estados. Esta recorre caminos de un programa.',
    },
  ],
  citas: [
    {
      recurso: '06-2011-lattner-what-every-c-programmer-should-know-ub-3',
      lugar: "«Clang's Approach to Handling Undefined Behavior»",
    },
  ],
});
