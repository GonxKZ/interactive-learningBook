import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sesgo-de-medida',
  nombre: 'sesgo de medida',
  ingles: 'measurement bias',
  variantes: ['measurement bias', 'sesgo de medición'],
  necesidad:
    'Dos versiones de un programa se comparan muchas veces y siempre gana la misma, pero gana por algo del montaje que no está en ninguna de las dos.',
  definicion:
    'Ventaja que da a uno de los programas que se comparan la manera de hacer el experimento: el entorno, el orden en que se enlazan los archivos, la máquina o los datos elegidos.',
  frontera:
    'No se quita repitiendo. El ruido va unas veces a favor de una versión y otras a favor de la otra, y con muchas repeticiones se compensa. El sesgo empuja siempre hacia el mismo lado, y repetir solo sirve para estar más seguro de un resultado equivocado.',
  falsosAmigos: [
    {
      palabra: 'sesgo',
      idioma: 'es',
      aclaracion:
        'No quiere decir que quien mide haga trampa ni que tenga una preferencia. Le pasa también a quien ha hecho todo lo que se le ocurría con cuidado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'aleatorizacion-de-direcciones',
      vinculo: 'se-distingue-de',
      explicacion:
        'Es una defensa contra ataques. De paso pone la pila en un sitio distinto en cada ejecución, y así una parte del sesgo se convierte en ruido, que sí se compensa repitiendo.',
    },
  ],
  citas: [{ recurso: 'mytkowicz-2009-wrong-data', lugar: 'pp. 265 y 266' }],
});
