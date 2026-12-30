import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'descenso-recursivo',
  nombre: 'descenso recursivo',
  ingles: 'recursive descent',
  variantes: ['recursive descent', 'recursive-descent', 'analizador de descenso recursivo'],
  necesidad:
    'Con la gramática delante, hace falta un programa que la siga. Lo más corto de escribir es copiarla regla por regla.',
  definicion:
    'Una manera de escribir un [[analizador-sintactico|analizador sintáctico]] con una función por cada regla de la [[gramatica|gramática]]. Donde la regla nombra a otra, la función llama a la de esa otra, y donde hay una ficha comprueba que esté.',
  frontera:
    'Las reglas que empiezan por ellas mismas no se pueden copiar tal cual, porque la función se llamaría sin haber leído nada y no acabaría nunca. Se cambian por un bucle.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'analizador-sintactico',
      vinculo: 'es-un',
      explicacion: 'Es la manera corriente de escribirlo a mano.',
    },
    {
      termino: 'recursion',
      vinculo: 'presupone',
      explicacion:
        'Como una expresión puede llevar otra dentro, su función acaba llamándose a sí misma a través de las demás.',
    },
  ],
  citas: [
    { recurso: '06-2012-stanford-cs143-09-top-down-parsing', lugar: 'pág. 3 a 8' },
    { recurso: '06-1990-grune-jacobs-parsing-techniques-1ed', lugar: '§6.6' },
    { recurso: '06-2021-nystrom-crafting-interpreters-06-parsing-expressions', lugar: '§6.2' },
  ],
});
