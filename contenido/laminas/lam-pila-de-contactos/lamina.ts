import type { Lamina } from '#dominio/anatomia/lamina.ts';

const SI = '15_pap_2006_catto_sequential_impulses_gdc';
const UC = '15_pap_2014_catto_understanding_constraints_gdc';

const lamina: Lamina = {
  id: 'lam-pila-de-contactos',
  titulo: 'Tres discos y lo que empuja cada contacto',
  pregunta: '¿Cómo se entera el contacto del suelo de que tiene tres discos encima?',
  omite: [
    'Los discos solo suben y bajan. Una caja apoyada tiene además dos puntos de contacto, puede girar y puede resbalar.',
    'No se ve la posición. Después de las vueltas, cada disco se mueve con la velocidad que le haya quedado.',
    'Los contactos ya se conocen. En un juego hay que buscarlos en cada paso y emparejarlos con los del anterior.',
  ],
  fuentes: [
    { recurso: UC, lugar: 'pp. 19–22 y 32–34' },
    { recurso: SI, lugar: 'pp. 26–35' },
  ],
  piezas: [
    {
      id: 'pila',
      padre: null,
      nombre: 'La pila',
      categoria: 'ilustracion',
      queEs: 'Tres discos iguales, uno encima de otro. Los golpes se miden en pesos de un disco.',
      porQue:
        'Con tres discos hay un contacto que no toca ni el suelo ni el último, y se ve cómo pasa el peso.',
      sinElla: 'No habría nada que sostener.',
      cabida: [{ cuantos: 3, de: 'discos' }],
    },
    {
      id: 'disco-arriba',
      padre: 'pila',
      nombre: 'El disco de arriba',
      categoria: 'ilustracion',
      queEs: 'Pesa 1 y no sostiene a nadie.',
      porQue: 'Su peso tiene que llegar hasta el suelo pasando por los otros dos.',
      sinElla: 'La pila tendría dos discos y necesitaría menos de la mitad de las vueltas.',
      cifras: [
        {
          nombre: 'Velocidad que le queda',
          valor: '0,75; 0,563 y 0,422',
          categoria: 'ilustracion',
          matiz: 'hacia abajo, tras las vueltas 1, 2 y 3. Al empezar es 1',
        },
      ],
    },
    {
      id: 'disco-medio',
      padre: 'pila',
      nombre: 'El disco de en medio',
      categoria: 'ilustracion',
      queEs: 'Recibe un golpe por debajo y otro por encima.',
      porQue: 'Es el que lleva las noticias de un contacto al otro.',
      sinElla: 'El de arriba tocaría directamente al de abajo.',
    },
    {
      id: 'disco-abajo',
      padre: 'pila',
      nombre: 'El disco de abajo',
      categoria: 'ilustracion',
      queEs: 'Está entre el suelo y los demás.',
      porQue: 'El suelo lo para en cada vuelta, y el contacto de encima lo vuelve a poner a bajar.',
      sinElla: 'El suelo no tendría contacto con la pila.',
    },
    {
      id: 'suelo',
      padre: null,
      nombre: 'El suelo',
      categoria: 'ilustracion',
      queEs: 'Un cuerpo que no se mueve por mucho que lo empujen.',
      porQue: 'En las fórmulas, 1 partido por su masa vale 0.',
      sinElla: 'La pila caería entera, sin que ningún contacto tuviera que hacer nada.',
      cita: { recurso: SI, lugar: 'p. 50' },
    },
    {
      id: 'contactos',
      padre: null,
      nombre: 'Los contactos',
      ingles: 'contact constraints',
      categoria: 'ilustracion',
      queEs: 'Uno por cada pareja que se toca. Guardan cuánto han empujado en este paso.',
      porQue: 'Cada uno se resuelve como si estuviera solo, y se vuelve a pasar por todos.',
      sinElla: 'Los discos se atravesarían.',
      termino: 'impulso-secuencial',
      cita: { recurso: SI, lugar: 'p. 26' },
    },
    {
      id: 'contacto-suelo',
      padre: 'contactos',
      nombre: 'El contacto con el suelo',
      categoria: 'ilustracion',
      queEs: 'El primero que se resuelve en cada vuelta. Tendría que empujar 3.',
      porQue: 'En la primera vuelta solo ve caer un disco, y empuja 1.',
      sinElla: 'La pila entera se hundiría.',
      cifras: [
        {
          nombre: 'Lo que lleva empujado',
          valor: '1; 1,5 y 1,875',
          categoria: 'ilustracion',
          matiz: 'tras las vueltas 1, 2 y 3. A las 10 lleva 2,85',
        },
      ],
    },
    {
      id: 'contacto-medio',
      padre: 'contactos',
      nombre: 'El contacto de en medio',
      categoria: 'ilustracion',
      queEs: 'Tendría que empujar 2, el peso de los dos discos de encima.',
      porQue: 'Cada vez que empuja hacia arriba empuja también hacia abajo, y estropea el del suelo.',
      sinElla: 'Los dos discos de arriba atravesarían al de abajo.',
      cifras: [
        {
          nombre: 'Lo que lleva empujado',
          valor: '0,5; 0,875 y 1,156',
          categoria: 'ilustracion',
          matiz: 'tras las vueltas 1, 2 y 3',
        },
      ],
    },
    {
      id: 'contacto-arriba',
      padre: 'contactos',
      nombre: 'El contacto de arriba',
      categoria: 'ilustracion',
      queEs: 'Tendría que empujar 1.',
      porQue: 'En la primera vuelta el disco de en medio también está bajando, y basta con un cuarto.',
      sinElla: 'El disco de arriba atravesaría a los demás.',
      cifras: [
        {
          nombre: 'Lo que lleva empujado',
          valor: '0,25; 0,438 y 0,578',
          categoria: 'ilustracion',
          matiz: 'tras las vueltas 1, 2 y 3',
        },
      ],
    },
    {
      id: 'lo-guardado',
      padre: null,
      nombre: 'Lo guardado del paso anterior',
      categoria: 'ilustracion',
      queEs: 'Las tres sumas con las que acabó el paso de antes.',
      porQue: 'La pila sigue igual, y lo que hizo falta entonces hace falta ahora.',
      sinElla: 'Cada paso empezaría desde cero y se quedaría corto en lo mismo.',
      cifras: [
        {
          nombre: 'Con tres vueltas por paso',
          valor: '1,875; 1,156 y 0,578',
          categoria: 'ilustracion',
          matiz: 'del suelo hacia arriba',
        },
      ],
      termino: 'arranque-en-caliente',
      cita: { recurso: UC, lugar: 'p. 34' },
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'contacto-suelo',
      hacia: 'disco-abajo',
      explicacion: 'Lo para, sea cual sea la velocidad con la que baje.',
    },
    {
      tipo: 'necesita',
      desde: 'contacto-suelo',
      hacia: 'suelo',
      explicacion: 'Se apoya en un cuerpo que no se mueve, y todo el golpe se lo lleva el disco.',
    },
    {
      tipo: 'controla',
      desde: 'contacto-medio',
      hacia: 'disco-medio',
      explicacion: 'Lo empuja hacia arriba.',
    },
    {
      tipo: 'controla',
      desde: 'contacto-medio',
      hacia: 'disco-abajo',
      explicacion: 'Lo empuja hacia abajo lo mismo, y el suelo tendrá que volver a pararlo.',
    },
    {
      tipo: 'controla',
      desde: 'contacto-arriba',
      hacia: 'disco-arriba',
      explicacion: 'Lo empuja hacia arriba.',
    },
    {
      tipo: 'controla',
      desde: 'contacto-arriba',
      hacia: 'disco-medio',
      explicacion: 'Lo empuja hacia abajo, y deja mal el contacto de en medio.',
    },
    {
      tipo: 'precede',
      desde: 'contacto-suelo',
      hacia: 'contacto-medio',
      explicacion: 'Se resuelve antes, y el de en medio se encuentra el disco de abajo ya parado.',
    },
    {
      tipo: 'precede',
      desde: 'contacto-medio',
      hacia: 'contacto-arriba',
      explicacion: 'El de arriba usa la velocidad que acaba de quedarle al disco de en medio.',
    },
    {
      tipo: 'alimenta',
      desde: 'lo-guardado',
      hacia: 'contactos',
      explicacion: 'Es lo que llevan empujado antes de la primera vuelta.',
    },
  ],
  recorridos: [
    {
      id: 'en-frio',
      titulo: 'Un paso que empieza desde cero',
      pasos: [
        { pieza: 'pila', texto: 'La gravedad pone los tres discos a bajar a la misma velocidad.' },
        { pieza: 'contacto-suelo', texto: 'Para al disco de abajo con un golpe de 1.' },
        {
          pieza: 'contacto-medio',
          texto: 'El disco de en medio choca con uno parado. Se reparten el golpe, 0,5 cada uno.',
        },
        {
          pieza: 'contacto-arriba',
          texto: 'El de en medio ya baja más despacio, y al de arriba le toca un golpe de 0,25.',
        },
        {
          pieza: 'disco-arriba',
          texto: 'Sigue bajando a tres cuartas partes de la velocidad con la que empezó.',
        },
        {
          pieza: 'contacto-suelo',
          texto:
            'En la segunda vuelta encuentra su disco bajando otra vez. Sube a 1,5. Tendría que llegar a 3.',
        },
      ],
    },
    {
      id: 'en-caliente',
      titulo: 'El paso siguiente, si se guardan los golpes',
      pasos: [
        {
          pieza: 'lo-guardado',
          texto: 'Antes de la primera vuelta se aplican los tres golpes del paso anterior.',
        },
        { pieza: 'contacto-suelo', texto: 'Empieza en 1,875 en lugar de en 0.' },
        { pieza: 'contacto-medio', texto: 'Empieza en 1,156.' },
        { pieza: 'contacto-arriba', texto: 'Empieza en 0,578.' },
        {
          pieza: 'contactos',
          texto:
            'Tres vueltas después van por 3,18, 2,13 y 1,07. Se han pasado un poco, y en los pasos siguientes ceden.',
        },
      ],
    },
  ],
};

export default lamina;
