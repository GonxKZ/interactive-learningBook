import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'strategy',
  nombre: 'Strategy',
  ingles: 'Strategy',
  variantes: ['patrón Strategy', 'patrón estrategia'],
  necesidad:
    'Un programa sabe hacer la misma cosa de varias maneras, y quien la pide no tendría que cambiar cada vez que se añade una.',
  definicion:
    'Patrón que mete cada manera de hacer algo en una pieza aparte, todas con la misma firma. Quien la usa recibe una y la llama sin saber cuál es.',
  frontera:
    'La pieza puede ser un objeto con funciones virtuales, un puntero a función, una lambda o un valor de un `enum`. Si solo hay una manera y nadie ha pedido otra, sobra.',
  falsosAmigos: [
    {
      palabra: 'strategy',
      idioma: 'en',
      aclaracion:
        'En teoría de juegos es el plan completo de un jugador. En este patrón es una sola función con su nombre.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'patron-de-diseno',
      vinculo: 'es-un',
      explicacion: 'En el catálogo de 1993 está entre los que reparten el trabajo.',
    },
    {
      termino: 'puntero-a-funcion',
      vinculo: 'se-implementa-con',
      explicacion:
        'Cuando la manera de hacerlo no lleva datos propios, con la dirección de una función basta.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop',
      lugar: '§3.2, pp. 6 y 7',
    },
    { recurso: '16_pap_1996_norvig_design_patterns_in_dynamic_programming', lugar: 'pp. 15 y 16' },
  ],
});
