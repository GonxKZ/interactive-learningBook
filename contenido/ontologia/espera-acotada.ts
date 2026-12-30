import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'espera-acotada',
  nombre: 'espera acotada',
  ingles: 'bounded waiting',
  variantes: ['bounded waiting', 'adelantamiento acotado'],
  necesidad:
    'Un hilo pide entrar y los demás, que son más rápidos, se le cuelan una y otra vez. Nunca hay dos dentro y siempre entra alguien, así que las otras dos exigencias se cumplen, y ese hilo no trabaja.',
  definicion:
    'Propiedad de un protocolo de entrada en el que hay un número máximo de veces que los demás [[hilo|hilos]] pueden entrar entre que uno ha pedido sitio y entra él.',
  frontera:
    'Cuenta veces y no tiempo. Con un tope de una entrada ajena se puede esperar una hora si quien está dentro tarda una hora. Y no pone tope a lo que tarda un hilo al que el sistema ha dejado sin procesador.',
  falsosAmigos: [
    {
      palabra: 'wait-free',
      idioma: 'en',
      aclaracion:
        'Es más exigente. Pide que cada operación acabe en un número acotado de pasos propios, hagan lo que hagan los demás, y con exclusión mutua eso no se puede dar.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'exclusion-mutua',
      vinculo: 'se-distingue-de',
      explicacion: 'Se piden las dos por separado, porque se rompen de maneras distintas.',
    },
    {
      termino: 'algoritmo-de-peterson',
      vinculo: 'presupone',
      explicacion: 'La cumple. Desde que un hilo levanta su bandera, el otro se le puede colar una vez.',
    },
  ],
  citas: [
    { recurso: 'mit-6172-2018-lec17', lugar: 'diapositiva 18' },
    { recurso: 'lamport-1974-bakery', lugar: 'p. 454' },
  ],
});
