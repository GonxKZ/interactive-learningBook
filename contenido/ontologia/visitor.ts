import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'visitor',
  nombre: 'Visitor',
  ingles: 'Visitor',
  variantes: ['patrón Visitor', 'visitante', 'visitantes'],
  necesidad: 'Cada operación nueva sobre un árbol obliga a tocar todas las clases de nodo.',
  definicion:
    'Patrón que saca una operación de las clases de una estructura y la reúne en un objeto, con una función por cada clase de nodo. El nodo solo sabe llamar a la que le toca.',
  frontera:
    'Hace fácil añadir operaciones y difícil añadir clases de nodo. Con funciones virtuales corrientes pasa lo contrario.',
  falsosAmigos: [
    {
      palabra: 'visitor',
      idioma: 'en',
      aclaracion:
        'No recorre nada por sí mismo. Quien baja por el árbol es el nodo o el visitante, según cómo se escriba.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'patron-de-diseno',
      vinculo: 'es-un',
      explicacion: 'En el artículo de 1993 se llamaba Walker.',
    },
    {
      termino: 'doble-despacho',
      vinculo: 'se-implementa-con',
      explicacion: 'Con una llamada elige por el nodo y con la otra por la operación.',
    },
    {
      termino: 'union-discriminada',
      vinculo: 'alternativa-a',
      explicacion:
        'Con una lista cerrada de tipos, el compilador hace la misma comprobación sin clases ni saltos.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop',
      lugar: '«A Catalog Overview», p. 13',
    },
  ],
});
