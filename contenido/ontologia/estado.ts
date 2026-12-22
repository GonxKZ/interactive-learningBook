import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'estado',
  nombre: 'estado',
  ingles: 'state',
  variantes: ['state', 'state of mind'],
  necesidad:
    'Paras una cuenta a la mitad y otra persona tiene que seguirla. Hace falta un nombre para lo que hay que contarle, que no es la historia entera de la cuenta ni solo el último número.',
  definicion:
    'Lo mínimo que hay que saber del pasado de un cálculo o de una máquina para decidir todo lo que hará a partir de ahora, conocidas las entradas que lleguen.',
  frontera:
    'El estado es siempre el de un modelo. El de la caja de partículas son ocho números si solo te importan las posiciones y las velocidades. Si quisieras saber además cuántas veces ha rebotado cada una, haría falta apuntar más. Y lo que se ve desde fuera puede no bastar, porque dos estados distintos a veces se ven igual.',
  falsosAmigos: [
    {
      palabra: 'dibujo de la caja',
      idioma: 'es',
      aclaracion:
        'Lo que se ve no es el estado. En la caja de partículas, el dibujo de t = 18 es el mismo que el de t = 0 y lo que viene después es distinto.',
    },
    {
      palabra: 'status',
      idioma: 'en',
      aclaracion:
        'También se traduce por «estado», y suele querer decir cómo ha ido algo, como el código 404 de una página que no existe o el número que deja un programa al terminar.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'maquina-de-estados',
      vinculo: 'parte-de',
      explicacion: 'La máquina dice qué estados hay, en cuál se empieza y cómo se pasa de uno a otro.',
    },
  ],
  citas: [
    { recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§3.2, p. 48' },
    { recurso: 'turing-1936-computable-numbers', lugar: '§9, pp. 250 y 253' },
  ],
});
