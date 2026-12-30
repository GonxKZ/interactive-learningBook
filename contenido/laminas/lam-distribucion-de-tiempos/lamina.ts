import type { Lamina } from '#dominio/anatomia/lamina.ts';

const GEORGES = (lugar: string) => ({ recurso: 'georges-2007-statistical-eval', lugar });

const lamina: Lamina = {
  id: 'lam-distribucion-de-tiempos',
  titulo: 'Sesenta tiempos del mismo código',
  pregunta: '¿Qué se concluiría de estas medidas según cuál se mire?',
  omite: [
    'Son sesenta medidas de un rato concreto en un ordenador ocupado. En otro rato saldrían otras.',
    'Las tres que se salen del eje van aparte, con su número delante. A escala, la mayor estaría unas cien veces más lejos que las demás.',
    'No se ve en qué momento se tomó cada una, y eso también importa.',
  ],
  fuentes: [GEORGES('§3.2 y §3.3, pp. 6 y 7')],
  piezas: [
    {
      id: 'a',
      padre: null,
      nombre: 'Las treinta de A',
      categoria: 'observacion',
      queEs:
        'Una ficha por cada vez que se ha medido A, puesta según los ciclos que ha tardado cada llamada. Las que caen en los mismos dos ciclos se apilan.',
      porQue:
        'Con las fichas a la vista se nota si están juntas, si hacen dos montones o si hay alguna perdida.',
      sinElla: 'Quedaría un número, y con él no se sabe cuánto se movían los demás.',
      detalle: ['Van de 207,2 a 242,5 ciclos, y más de la mitad caben entre 207 y 216.'],
    },
    {
      id: 'a/mediana',
      padre: 'a',
      nombre: 'La mediana de A',
      categoria: 'observacion',
      queEs: '214,7 ciclos. Hay quince medidas a cada lado.',
      porQue: 'Para moverla hay que mover muchas fichas. Una sola, por lejos que esté, no la cambia.',
      sinElla: 'Habría que fiarse de la media o de una sola medida.',
    },
    {
      id: 'a/intervalo',
      padre: 'a',
      nombre: 'El intervalo de la mediana',
      categoria: 'observacion',
      queEs: 'De 210,8 a 217,4. Son la décima medida y la vigésimo primera.',
      porQue: 'Dice cuánto se puede equivocar la mediana de treinta medidas.',
      sinElla: 'No habría con qué comparar la mediana de B.',
    },
    {
      id: 'b',
      padre: null,
      nombre: 'Las treinta de B',
      categoria: 'observacion',
      queEs: 'El mismo código que A, medido a la vez, una de cada uno.',
      porQue: 'Entre A y B no hay ninguna diferencia. La que se vea la ha puesto la manera de medir.',
      sinElla: 'No se sabría qué diferencias aparecen cuando no hay ninguna.',
      detalle: ['Casi todas están donde las de A. Hay tres muy lejos, de 361,2, 476,5 y 4806,9 ciclos.'],
    },
    {
      id: 'b/mediana',
      padre: 'b',
      nombre: 'La mediana de B',
      categoria: 'observacion',
      queEs: '214,0 ciclos, siete décimas menos que la de A.',
      porQue: 'Las tres medidas lejanas cuentan como tres más de la derecha, y da igual lo lejos que estén.',
      sinElla: 'La única cifra de B sería la media, que aquí engaña.',
    },
    {
      id: 'b/intervalo',
      padre: 'b',
      nombre: 'El intervalo de la mediana de B',
      categoria: 'observacion',
      queEs: 'De 212,0 a 216,1. Se pisa con el de A.',
      porQue:
        'Como se pisan, con estas medidas no se puede decir que una versión gane a la otra. Es lo que hay que concluir.',
      sinElla: 'Alguien vería 214,0 contra 214,7 y diría que B es más rápida.',
      cita: GEORGES('§3.3, p. 7'),
    },
    {
      id: 'b/media',
      padre: 'b',
      nombre: 'La media de B',
      categoria: 'observacion',
      queEs: '381,3 ciclos. De las treinta medidas, solo dos llegan a tanto.',
      porQue: 'La de 4806,9 pesa por todas. Sin ella, la media sería 228,7.',
      sinElla: 'No se vería lo que hace una medida perdida con la media.',
      detalle: [
        'Su intervalo del 95 % va de 68,6 a 694,1. Empieza muy por debajo de lo más rápido que ha salido.',
      ],
    },
    {
      id: 'pareja',
      padre: null,
      nombre: 'La segunda pareja',
      categoria: 'observacion',
      queEs: 'A tardó 207,2 ciclos, y B, justo después, 4806,9.',
      porQue: 'Con una sola medida de cada una se diría que A es veintitrés veces más rápida.',
      sinElla: 'Medir una vez parecería suficiente.',
      detalle: ['La quinta pareja diría lo contrario, 229,8 contra 212,5.'],
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'a/mediana',
      hacia: 'a/intervalo',
      explicacion: 'Sin el intervalo, la mediana no dice cuánto hay que fiarse de ella.',
    },
    {
      tipo: 'equivale',
      desde: 'a',
      hacia: 'b',
      explicacion: 'Son el mismo código. Se han medido como si fueran dos versiones.',
    },
    {
      tipo: 'necesita',
      desde: 'b/mediana',
      hacia: 'b/intervalo',
      explicacion: 'Las siete décimas que la separan de la otra caben de sobra en su intervalo.',
    },
    {
      tipo: 'compite',
      desde: 'b/intervalo',
      hacia: 'a/intervalo',
      explicacion: 'Se pisan entre 212,0 y 216,1, y por eso no gana ninguno.',
    },
    {
      tipo: 'necesita',
      desde: 'b/media',
      hacia: 'pareja',
      explicacion: 'Una sola de las medidas de esa pareja la sube de 228,7 a 381,3.',
    },
  ],
  recorridos: [
    {
      id: 'una-vez-o-treinta',
      titulo: 'De una medida a treinta',
      pasos: [
        { pieza: 'pareja', texto: 'Una vez cada una. Parece que A es muchísimo más rápida.' },
        { pieza: 'b/media', texto: 'Treinta veces y la media. Todavía parece que A gana de largo.' },
        { pieza: 'b/mediana', texto: 'Treinta veces y la mediana. Se llevan siete décimas.' },
        {
          pieza: 'b/intervalo',
          texto: 'Con el intervalo se ve que esas siete décimas no quieren decir nada.',
        },
      ],
    },
  ],
};

export default lamina;
