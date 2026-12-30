import type { Lamina } from '#dominio/anatomia/lamina.ts';

const lamina: Lamina = {
  id: 'lam-grafico-de-llamas',
  titulo: 'El mismo informe, compilado de dos maneras',
  pregunta: '¿Qué se sabe del programa con cada uno de los dos dibujos?',
  omite: [
    'Las pilas que no llegan a media muestra de cada cien. Ahí están la preparación de los textos y el propio perfilador.',
    'Las funciones que hay debajo de `main`, que son del arranque y salen en todas las pilas.',
    'El orden en que se ejecutan. En un gráfico de llamas no se puede ver.',
  ],
  fuentes: [
    { recurso: 'gregg-2026-flamegraphs', lugar: '«Summary»' },
    { recurso: 'gregg-2026-cpu-flamegraphs', lugar: '«6. C»' },
  ],
  piezas: [
    {
      id: 'enteras',
      padre: null,
      nombre: 'Con las llamadas de cola quitadas',
      categoria: 'observacion',
      queEs: 'El gráfico de llamas del informe compilado con `-fno-optimize-sibling-calls`.',
      porQue: 'Cada función que está a medias tiene su dirección de vuelta en la pila, y todas salen.',
      sinElla: 'No habría manera de saber qué texto cuesta más.',
    },
    {
      id: 'enteras/main',
      padre: 'enteras',
      nombre: '`main`',
      categoria: 'observacion',
      queEs: 'La caja de abajo, que ocupa todo el ancho.',
      porQue: 'Está en la pila en todas las muestras, porque llama a las demás.',
      sinElla: 'Las tres torres quedarían sueltas, sin nada que diga que son del mismo programa.',
      detalle: ['Tiene el 100 % de tiempo incluido y casi nada de propio.'],
    },
    {
      id: 'enteras/avisos',
      padre: 'enteras',
      nombre: '`leer_avisos`',
      categoria: 'observacion',
      queEs: 'El 10 % de las muestras.',
      porQue: 'Va la primera por la izquierda porque es la primera en el alfabeto.',
      sinElla: 'Su parte se le apuntaría a `main`.',
    },
    {
      id: 'enteras/cartas',
      padre: 'enteras',
      nombre: '`leer_cartas`',
      categoria: 'observacion',
      queEs: 'El 60 % de las muestras.',
      porQue: 'Es ancha porque su texto es el más largo. La función no hace nada distinto de las otras dos.',
      sinElla: 'Pasa lo que en el otro dibujo, que no se sabe a quién echarle la culpa.',
      detalle: ['Se ejecuta la primera, y en el dibujo está en medio.'],
    },
    {
      id: 'enteras/noticias',
      padre: 'enteras',
      nombre: '`leer_noticias`',
      categoria: 'observacion',
      queEs: 'El 30 % de las muestras.',
      porQue: 'Su texto mide la mitad que el de las cartas, y su caja también.',
      sinElla: 'Su parte se le apuntaría a `main`.',
    },
    {
      id: 'enteras/contar',
      padre: 'enteras',
      nombre: '`contar_palabras`, tres veces',
      categoria: 'observacion',
      queEs: 'Una caja encima de cada una de las tres funciones que la llaman.',
      porQue:
        'Encima no tiene a nadie, así que todo su ancho es tiempo propio. Es la función que está gastando el procesador.',
      sinElla: 'Parecería que el tiempo se va en las tres de debajo, que solo la llaman.',
      detalle: ['Está partida en tres cajas, y entre las tres suman todo el ancho.'],
    },
    {
      id: 'rotas',
      padre: null,
      nombre: 'Con las opciones de siempre',
      categoria: 'observacion',
      queEs: 'El gráfico del mismo programa, compilado con `-O2` a secas.',
      porQue: 'Es como se compila casi todo, y lo que se encuentra quien perfila sin preparar nada.',
      sinElla: 'No se vería lo que cambia un perfil por una opción del compilador.',
    },
    {
      id: 'rotas/main',
      padre: 'rotas',
      nombre: '`main`',
      categoria: 'observacion',
      queEs: 'Otra vez la caja de abajo.',
      porQue: 'Es la única que deja su dirección de vuelta en la pila.',
      sinElla: 'Pasa con los punteros de marco quitados. Solo queda la función interrumpida.',
    },
    {
      id: 'rotas/contar',
      padre: 'rotas',
      nombre: '`contar_palabras`, una vez',
      categoria: 'observacion',
      queEs: 'Las tres cajas de antes, juntas en una.',
      porQue: 'A cada una se llega con un salto, y en la pila todas son iguales.',
      sinElla: 'No se vería qué función gasta el tiempo. Eso sí lo sigue diciendo.',
    },
  ],
  relaciones: [
    {
      tipo: 'equivale',
      desde: 'enteras',
      hacia: 'rotas',
      explicacion: 'Es el mismo programa con los mismos textos, y hace la misma cuenta.',
    },
    {
      tipo: 'controla',
      desde: 'enteras/main',
      hacia: 'enteras/cartas',
      explicacion: 'La llama. En el código está `informe` en medio, y GCC la ha copiado dentro de `main`.',
    },
    {
      tipo: 'controla',
      desde: 'enteras/main',
      hacia: 'enteras/noticias',
      explicacion: 'La llama la segunda.',
    },
    {
      tipo: 'controla',
      desde: 'enteras/main',
      hacia: 'enteras/avisos',
      explicacion: 'La llama la última, aunque en el dibujo esté la primera.',
    },
    {
      tipo: 'controla',
      desde: 'enteras/cartas',
      hacia: 'enteras/contar',
      explicacion: 'La llama con el texto más largo, y por eso su caja de encima es la más ancha.',
    },
    {
      tipo: 'controla',
      desde: 'rotas/main',
      hacia: 'rotas/contar',
      explicacion:
        'En la pila parece que la llama ella. Entre las dos hay una función que ha saltado sin dejar rastro.',
    },
  ],
  recorridos: [
    {
      id: 'dos-dibujos',
      titulo: 'De un dibujo al otro',
      pasos: [
        { pieza: 'enteras/main', texto: 'Se empieza por abajo. `main` está en todas las muestras.' },
        { pieza: 'enteras/cartas', texto: 'Encima, tres funciones. La de las cartas se lleva el 60 %.' },
        {
          pieza: 'enteras/contar',
          texto: 'Y encima de las tres, la que trabaja. Aquí se ve quién gasta y para quién.',
        },
        {
          pieza: 'rotas/contar',
          texto: 'Con las opciones de siempre se sigue viendo quién gasta. Para quién, ya no.',
        },
      ],
    },
  ],
};

export default lamina;
