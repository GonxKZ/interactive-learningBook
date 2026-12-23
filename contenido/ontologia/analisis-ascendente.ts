import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'analisis-ascendente',
  nombre: 'análisis ascendente',
  ingles: 'bottom-up parsing',
  variantes: ['analizador ascendente', 'analizadores ascendentes', 'bottom-up parsing'],
  necesidad:
    'Si se elige la regla al ver su primera ficha, no pueden empezar dos por lo mismo ni una por sí misma. Muchas gramáticas escritas de la manera más natural tienen las dos cosas.',
  definicion:
    'Una manera de leer un texto según una [[gramatica|gramática]] empezando por las hojas del árbol. Las [[token|fichas]] se guardan en una pila, y cuando arriba está la parte derecha de la regla que toca se cambia por su nombre. Lo primero se llama desplazar y lo segundo, reducir.',
  frontera:
    'No prueba reglas ni vuelve atrás. Que una regla encaje arriba de la pila tampoco basta para reducir, porque puede haber otra más larga a medias. Los métodos LR(0), SLR(1), LALR(1) y LR(1) se distinguen en cómo saben que ya toca.',
  falsosAmigos: [
    {
      palabra: 'de abajo arriba',
      idioma: 'es',
      aclaracion:
        'Se refiere al árbol, que se dibuja con las hojas abajo. El texto se lee de izquierda a derecha, como siempre.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'descenso-recursivo',
      vinculo: 'alternativa-a',
      explicacion:
        'Empieza por la regla de arriba del todo y baja. Se escribe bien a mano, y no admite reglas que empiecen por sí mismas.',
    },
    {
      termino: 'analizador-sintactico',
      vinculo: 'es-un',
      explicacion: 'Entrega el mismo árbol que los demás.',
    },
    {
      termino: 'generador-de-analizadores',
      vinculo: 'presupone',
      explicacion: 'Sus tablas tienen cientos de filas, y casi siempre las escribe un programa.',
    },
  ],
  citas: [
    { recurso: '06-2012-stanford-cs143-10-bottom-up-parsing', lugar: 'pág. 1 a 4' },
    { recurso: '06-1990-grune-jacobs-parsing-techniques-1ed', lugar: '§9' },
  ],
});
