import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'contrapresion',
  nombre: 'contrapresión',
  ingles: 'backpressure',
  variantes: ['back pressure', 'back-pressure'],
  necesidad: 'Quien produce no sabe que quien consume va retrasado, y sigue mandando.',
  definicion:
    'Frenar a quien produce cuando quien consume no da abasto. Lo más corriente es que meter en una cola llena deje esperando al que mete.',
  frontera:
    'No quita trabajo, lo devuelve hacia atrás. Funciona si al principio de la cadena hay alguien que puede ir más despacio, como un programa que lee un archivo. Con personas que piden páginas, la espera solo cambia de sitio.',
  falsosAmigos: [
    {
      palabra: 'control de congestión',
      idioma: 'es',
      aclaracion:
        'En TCP es otra cosa. Mira cuánto aguanta la red que hay en medio, y la ventana de quien recibe es la que hace contrapresión.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cola-acotada',
      vinculo: 'presupone',
      explicacion: 'Sin un límite no hay nada con lo que chocar.',
    },
    {
      termino: 'descarte-de-carga',
      vinculo: 'alternativa-a',
      explicacion: 'Cuando nadie puede esperar, se tira trabajo.',
    },
  ],
  citas: [{ recurso: '16_pap_2001_welsh_culler_brewer_seda_sosp', lugar: '§ 3.3, p. 5' }],
});
