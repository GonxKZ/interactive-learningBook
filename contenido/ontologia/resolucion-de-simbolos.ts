import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'resolucion-de-simbolos',
  nombre: 'resolución de símbolos',
  ingles: 'symbol resolution',
  variantes: ['resolver símbolos', 'resolver los símbolos'],
  necesidad:
    'Varios archivos pueden usar el mismo nombre, y varios pueden definirlo. Hace falta una regla que diga a cuál se refiere cada uso.',
  definicion:
    'El paso en el que un [[enlazador]] asigna a cada nombre usado una definición, y solo una. Los nombres locales de cada objeto quedan fuera.',
  frontera:
    'Se decide por el nombre y poco más. No se miran los tipos ni si dos definiciones dicen lo mismo. Una parte se hace al enlazar, y la de las bibliotecas compartidas se repite cada vez que arranca el programa.',
  falsosAmigos: [
    {
      palabra: 'resolución de nombres',
      idioma: 'es',
      aclaracion:
        'La que hace el compilador sigue las reglas de ámbito del lenguaje, y termina antes de que exista ningún símbolo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'simbolo',
      vinculo: 'presupone',
      explicacion: 'Son las dos listas que se cruzan, la de lo que se ofrece y la de lo que se busca.',
    },
    {
      termino: 'simbolo-debil',
      vinculo: 'se-distingue-de',
      explicacion: 'Es una clase de símbolo que cambia el resultado, porque cede ante otro.',
    },
  ],
  citas: [
    { recurso: '06-2007-taylor-linkers-complete-20-parts', lugar: 'parte 12' },
    { recurso: '06-2021-maskray-symbol-processing', lugar: '«Symbol resolution»' },
  ],
});
