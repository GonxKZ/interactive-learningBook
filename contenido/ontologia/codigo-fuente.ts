import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'codigo-fuente',
  nombre: 'código fuente',
  ingles: 'source code',
  variantes: ['código fuente', 'source code'],
  necesidad:
    'El mismo programa existe como texto que escribe una persona y como instrucciones que ejecuta el procesador. Cuando algo falla hay que poder decir en cuál de los dos está el problema.',
  definicion:
    'Texto de un programa, escrito en un lenguaje de programación. Es lo que se escribe, se corrige y se guarda, y a partir de él un [[compilador]] saca lo que la máquina ejecuta.',
  frontera:
    'Que sea texto no quiere decir que lo haya escrito una persona. Hay programas que escriben código fuente para que otros lo compilen, y el texto que deja el preprocesador también lo es aunque nadie lo haya tecleado.',
  falsosAmigos: [
    {
      palabra: 'fuente',
      idioma: 'es',
      aclaracion:
        'También se llama fuente a un tipo de letra, y a la obra de la que sale un dato. En este libro, *código fuente* o *archivo fuente* es siempre el programa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'compilador',
      vinculo: 'se-distingue-de',
      explicacion: 'El código fuente es lo que el compilador lee. Lo que escribe es otro archivo.',
    },
  ],
  citas: [
    {
      recurso: '04-especificacion-2024-wg14-c23-n3220',
      lugar: '§5.1.1.1',
    },
    {
      recurso: '06-2026-gcc-using-gnu-compiler-collection',
      lugar: '§3.2',
    },
  ],
});
