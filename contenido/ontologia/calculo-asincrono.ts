import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'calculo-asincrono',
  nombre: 'cálculo asíncrono',
  ingles: 'async compute',
  variantes: ['async compute'],
  necesidad:
    'Mientras la GPU pinta sombras, las unidades que hacen cuentas están medio paradas, y detrás hay pases que solo hacen cuentas.',
  definicion:
    'Mandar un pase a otra cola de la GPU para que se ejecute a la vez que los de la principal. Se puede si ninguno usa lo que el otro está pintando.',
  frontera:
    'No siempre va más rápido. Las dos colas comparten la memoria de la tarjeta, y las texturas de los dos pases tienen que estar vivas a la vez.',
  falsosAmigos: [
    {
      palabra: 'asíncrono',
      idioma: 'es',
      aclaracion:
        'En un programa, asíncrono es lo que no hace esperar a quien lo pide. Aquí todo lo que se manda a la GPU ya es así, y la palabra habla de la otra cola.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'barrera-de-gpu',
      vinculo: 'se-distingue-de',
      explicacion: 'Las barreras ordenan una cola. Aquí hay dos, y entre ellas se espera con semáforos.',
    },
  ],
  citas: [{ recurso: '15_pap_2017_odonnell_framegraph_frostbite_gdc', lugar: 'pp. 31–34 y 51–52' }],
});
