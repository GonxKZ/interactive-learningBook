import type { Lamina } from '#dominio/anatomia/lamina.ts';

const EWD = 'dijkstra-1965-ewd123';
const OSTEP = '03-libro-2023-ostep-28-threads-locks';

const lamina: Lamina = {
  id: 'lam-intentos-de-exclusion',
  titulo: 'Cuatro intentos que fallan y dos que no',
  pregunta: '¿Por dónde se rompe cada intento, y qué toma de los anteriores el que funciona?',
  omite: [
    'Todos se dibujan para dos hilos, A y B, que leen y escriben de uno en uno y en el orden de su programa. En un procesador de verdad hace falta además una barrera.',
    'De cada intento que falla se enseña el camino más corto hasta el fallo. Hay más.',
    'Las situaciones cuentan también los pasos que no tocan la memoria, como un salto.',
  ],
  fuentes: [
    { recurso: EWD, lugar: 'EWD123-12 a EWD123-18' },
    { recurso: OSTEP, lugar: 'p. 7' },
  ],
  piezas: [
    {
      id: 'memoria',
      padre: null,
      nombre: 'Lo que comparten',
      categoria: 'ilustracion',
      queEs: 'Tres variables que los dos hilos pueden leer y escribir. No tienen otra manera de comunicarse.',
      porQue: 'Para no coincidir hay que enterarse de lo que hace el otro.',
      sinElla: 'Cada hilo iría a lo suyo sin saber que hay alguien más.',
    },
    {
      id: 'memoria/bandera-a',
      padre: 'memoria',
      nombre: 'La bandera de A',
      categoria: 'ilustracion',
      queEs: 'Un 1 quiere decir que A está dentro o quiere entrar. Solo la escribe A.',
      porQue: 'B la mira para saber si puede pasar.',
      sinElla: 'B no sabría si A está esperando o haciendo otra cosa.',
    },
    {
      id: 'memoria/bandera-b',
      padre: 'memoria',
      nombre: 'La bandera de B',
      categoria: 'ilustracion',
      queEs: 'Lo mismo para B, que es el único que la escribe.',
      porQue: 'Como cada una tiene un solo dueño, nadie borra lo que ha dicho el otro.',
      sinElla: 'A no sabría si B está esperando.',
    },
    {
      id: 'memoria/turno',
      padre: 'memoria',
      nombre: 'El turno',
      categoria: 'ilustracion',
      queEs: 'Vale A o B. Lo escriben los dos.',
      porQue: 'Solo puede valer una cosa, así que sirve para desempatar cuando los dos quieren entrar.',
      sinElla: 'Con las banderas solas, un empate no se deshace.',
    },
    {
      id: 'turno-estricto',
      padre: null,
      nombre: 'Un turno',
      categoria: 'implementacion',
      queEs: 'Se espera a que toque, y al salir se le da el turno al otro.',
      porQue: 'Nunca entran los dos, porque el turno no puede valer dos cosas.',
      sinElla: 'No se vería que la exclusión sola es fácil de conseguir.',
      detalle: [
        'Falla cuando uno no quiere entrar. A entra, sale y cede el turno. B está haciendo otra cosa. A quiere volver a entrar y no puede.',
      ],
      cifras: [
        { nombre: 'Situaciones posibles', valor: '16', categoria: 'observacion', matiz: 'recorridas todas' },
      ],
      cita: { recurso: EWD, lugar: 'EWD123-12 y EWD123-13' },
    },
    {
      id: 'mirar-y-levantar',
      padre: null,
      nombre: 'Mirar y después levantar',
      categoria: 'implementacion',
      queEs: 'Si la bandera del otro está bajada, se levanta la propia y se entra.',
      porQue: 'Quien no quiere entrar no estorba, que era lo que fallaba con el turno.',
      sinElla: 'No se vería que mirar y avisar son dos pasos.',
      detalle: [
        'A mira y ve la de B bajada. B mira y ve la de A bajada. Los dos levantan la suya. Los dos están dentro.',
      ],
      cifras: [
        { nombre: 'Pasos hasta el fallo', valor: '4', categoria: 'observacion', matiz: 'de 25 situaciones' },
      ],
      cita: { recurso: EWD, lugar: 'EWD123-14' },
    },
    {
      id: 'levantar-y-mirar',
      padre: null,
      nombre: 'Levantar y después mirar',
      categoria: 'implementacion',
      queEs:
        'Las mismas dos líneas, al revés. Primero se avisa y luego se espera a que el otro baje la suya.',
      porQue: 'Ya no pueden entrar los dos. El último que avisa ve la bandera del primero.',
      sinElla: 'Dekker y Peterson parten de aquí.',
      detalle: ['A levanta la suya. B levanta la suya. Cada uno espera a que el otro la baje, para siempre.'],
      cifras: [
        { nombre: 'Pasos hasta el fallo', valor: '2', categoria: 'observacion', matiz: 'de 21 situaciones' },
      ],
      cita: { recurso: EWD, lugar: 'EWD123-15' },
    },
    {
      id: 'ceder-el-paso',
      padre: null,
      nombre: 'Bajarla y volver a probar',
      categoria: 'implementacion',
      queEs: 'Si el otro tiene la suya levantada, se baja la propia y se empieza otra vez.',
      porQue: 'Deshace el empate, si uno de los dos va un poco más deprisa.',
      sinElla: 'No se vería que hace falta decidir quién cede.',
      detalle: ['Si van al mismo paso, la suben a la vez, la bajan a la vez, y así sin fin.'],
      cifras: [
        { nombre: 'Situaciones posibles', valor: '45', categoria: 'observacion', matiz: 'recorridas todas' },
      ],
      cita: { recurso: EWD, lugar: 'EWD123-16' },
    },
    {
      id: 'dekker',
      padre: null,
      nombre: 'Dekker',
      ingles: "Dekker's algorithm",
      categoria: 'implementacion',
      queEs: 'Bajar la bandera y volver a probar, pero solo la baja quien no tiene el turno.',
      porQue: 'El turno decide quién cede, y nadie más lo mira. Al salir, se le da al otro.',
      sinElla: 'Faltaría la primera solución que se encontró.',
      detalle: [
        'No hay camino malo. Un hilo lento puede ver entrar al otro muchas veces antes de volver a levantar la suya.',
      ],
      cifras: [
        { nombre: 'Situaciones posibles', valor: '140', categoria: 'observacion', matiz: 'recorridas todas' },
      ],
      cita: { recurso: EWD, lugar: 'EWD123-17 y EWD123-18' },
    },
    {
      id: 'peterson',
      padre: null,
      nombre: 'Peterson',
      ingles: "Peterson's algorithm",
      categoria: 'implementacion',
      queEs:
        'Se levanta la bandera, se le cede el turno al otro y se espera mientras quiera entrar y lo tenga.',
      porQue: 'Los dos ceden, y el último en hacerlo es el que espera.',
      sinElla: 'Habría que quedarse con Dekker, que es más largo.',
      detalle: ['El otro se puede colar una vez como mucho desde que uno levanta la bandera.'],
      cifras: [
        { nombre: 'Situaciones posibles', valor: '58', categoria: 'observacion', matiz: 'recorridas todas' },
      ],
      termino: 'algoritmo-de-peterson',
      cita: { recurso: OSTEP, lugar: 'p. 7' },
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'turno-estricto',
      hacia: 'memoria/turno',
      explicacion: 'Es la única variable que usa.',
    },
    {
      tipo: 'necesita',
      desde: 'mirar-y-levantar',
      hacia: 'memoria/bandera-b',
      explicacion: 'A la lee antes de avisar, y para cuando avisa puede haber cambiado.',
    },
    {
      tipo: 'necesita',
      desde: 'levantar-y-mirar',
      hacia: 'memoria/bandera-a',
      explicacion: 'A la levanta lo primero, y no la baja hasta salir.',
    },
    {
      tipo: 'precede',
      desde: 'turno-estricto',
      hacia: 'mirar-y-levantar',
      explicacion: 'Se cambia el turno por una bandera por hilo, para que quien no quiere entrar no estorbe.',
    },
    {
      tipo: 'precede',
      desde: 'mirar-y-levantar',
      hacia: 'levantar-y-mirar',
      explicacion: 'Se avisa antes de mirar, para que uno de los dos se entere.',
    },
    {
      tipo: 'precede',
      desde: 'levantar-y-mirar',
      hacia: 'ceder-el-paso',
      explicacion: 'Se retira la bandera mientras se espera, para que el otro pueda pasar.',
    },
    {
      tipo: 'alimenta',
      desde: 'ceder-el-paso',
      hacia: 'dekker',
      explicacion: 'De aquí toma la bandera que se baja y se vuelve a subir.',
    },
    {
      tipo: 'alimenta',
      desde: 'turno-estricto',
      hacia: 'dekker',
      explicacion: 'De aquí toma el turno, que ahora solo se consulta si hay empate.',
    },
    {
      tipo: 'alimenta',
      desde: 'levantar-y-mirar',
      hacia: 'peterson',
      explicacion: 'De aquí toma el avisar antes de mirar.',
    },
    {
      tipo: 'equivale',
      desde: 'peterson',
      hacia: 'dekker',
      explicacion:
        'Resuelven lo mismo con las mismas tres variables. Peterson, además, pone un tope a la espera.',
    },
  ],
  recorridos: [
    {
      id: 'de-intento-en-intento',
      titulo: 'De un intento al siguiente',
      pasos: [
        { pieza: 'turno-estricto', texto: 'No entran juntos y obliga a alternar.' },
        { pieza: 'mirar-y-levantar', texto: 'No obliga a alternar, y entran juntos.' },
        { pieza: 'levantar-y-mirar', texto: 'No entran juntos, y se pueden quedar los dos esperando.' },
        { pieza: 'ceder-el-paso', texto: 'No se quedan esperando para siempre si no van al mismo paso.' },
        { pieza: 'dekker', texto: 'El turno del primero deshace el empate del cuarto.' },
        { pieza: 'peterson', texto: 'Lo mismo en tres líneas.' },
      ],
    },
    {
      id: 'para-que-sirve-cada-variable',
      titulo: 'Para qué sirve cada variable',
      pasos: [
        { pieza: 'memoria/bandera-a', texto: 'Dice que A quiere entrar. Evita que entren los dos.' },
        {
          pieza: 'memoria/bandera-b',
          texto: 'Dice que B quiere entrar. Bajada, deja pasar a A sin esperar.',
        },
        { pieza: 'memoria/turno', texto: 'Solo cuenta cuando las dos están levantadas. Evita el empate.' },
      ],
    },
  ],
};

export default lamina;
