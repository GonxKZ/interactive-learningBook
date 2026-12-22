import type { Lamina } from '#dominio/anatomia/lamina.ts';

const ERICKSON = { recurso: 'erickson-algorithms-2019', lugar: 'p. 384, nota 6' };
const DPV = { recurso: 'dpv-2006-ch00', lugar: 'p. 15' };
const DEMAINE = { recurso: 'mit-6851-lec7', lugar: 'p. 1 y 2' };

const lamina: Lamina = {
  id: 'lam-tres-modelos-de-coste',
  titulo: 'La misma suma, contada de tres maneras',
  pregunta: '¿Cuánto cuesta sumar dieciséis números de treinta cifras, según lo que se cuente?',
  omite: [
    'Los tamaños están elegidos para que se vean. En un ordenador, el bloque que viaja y la memoria de cerca son mucho mayores y hay varias memorias, una detrás de otra.',
    'En el modelo de memoria externa solo están los números. El total también ocupa sitio cerca y aquí no se dibuja.',
    'Ninguna de las tres cuentas es un tiempo. Un viaje a la memoria cuesta mucho más que una suma, y eso no lo dice ninguna.',
  ],
  fuentes: [ERICKSON, DPV, DEMAINE],
  piezas: [
    {
      id: 'encargo',
      padre: null,
      nombre: 'El encargo',
      categoria: 'ilustracion',
      queEs: 'Dieciséis números de treinta cifras, y la orden de sumarlos todos.',
      porQue:
        'Con el mismo encargo en los tres sitios, lo único que cambia de una cuenta a otra es el modelo.',
    },
    {
      id: 'encargo/orden',
      padre: 'encargo',
      nombre: 'El orden',
      categoria: 'ilustracion',
      queEs:
        'Cómo se van pidiendo los números. Uno detrás de otro, o a saltos de cuatro: el 0, el 4, el 8, el 12, y vuelta al 1.',
      porQue: 'El resultado de una suma no depende del orden. El coste, según dónde se mire, sí.',
      detalle: [
        'El orden a saltos es el que sale al bajar por las columnas de una tabla de cuatro por cuatro guardada por filas.',
      ],
    },
    {
      id: 'ram',
      padre: null,
      nombre: 'El modelo RAM',
      ingles: 'random-access machine',
      categoria: 'ilustracion',
      queEs:
        'Un ordenador imaginario en el que cada instrucción cuesta una unidad y llegar a cualquier celda cuesta lo mismo.',
      porQue:
        'Permite contar los pasos de un algoritmo sin elegir antes un procesador, y comparar dos algoritmos en un papel.',
      termino: 'modelo-de-coste',
      cita: ERICKSON,
    },
    {
      id: 'ram/memoria',
      padre: 'ram',
      nombre: 'Dieciséis celdas',
      categoria: 'ilustracion',
      queEs:
        'Una celda por número. Caben en ella las treinta cifras y, en este modelo, tal como lo hemos usado hasta ahora, cabrían también treinta mil.',
      porQue: 'Si no importa lo que ocupa un número, basta con contar cuántos hay.',
      sinElla: 'No habría de dónde leer los números.',
      cabida: [{ cuantos: 16, de: 'números' }],
    },
    {
      id: 'ram/total',
      padre: 'ram',
      nombre: 'El total',
      categoria: 'ilustracion',
      queEs: 'Otra celda, donde se va guardando la suma.',
      porQue: 'Cada instrucción suma dos celdas y deja el resultado en una.',
      sinElla: 'Cada suma se perdería al hacer la siguiente.',
    },
    {
      id: 'ram/cuenta',
      padre: 'ram',
      nombre: 'Cuenta de sumas',
      categoria: 'ilustracion',
      queEs: 'Una ficha de papel por cada suma.',
      porQue: 'Es lo único que este modelo mira.',
      cifras: [
        {
          nombre: 'Sumas',
          valor: '16',
          categoria: 'ilustracion',
          matiz: 'en cualquier orden',
        },
      ],
    },
    {
      id: 'palabra',
      padre: null,
      nombre: 'La palabra-RAM',
      ingles: 'word RAM',
      categoria: 'ilustracion',
      queEs: 'El mismo ordenador con un tope. En cada celda cabe un número de tamaño fijo y ninguno mayor.',
      porQue:
        'Sumar dos números de mil cifras cuesta más que sumar 2 y 3, y la RAM sin tope dice que cuestan igual.',
      termino: 'palabra-ram',
    },
    {
      id: 'palabra/memoria',
      padre: 'palabra',
      nombre: 'Sesenta y cuatro celdas',
      categoria: 'ilustracion',
      queEs: 'Los mismos dieciséis números, cada uno repartido en cuatro celdas de nueve cifras.',
      porQue: 'Treinta cifras no caben en tres celdas de nueve, que son veintisiete.',
      sinElla: 'No habría de dónde leer los números.',
      cabida: [
        { cuantos: 16, de: 'números' },
        { cuantos: 4, de: 'celdas' },
        { cuantos: 9, de: 'cifras' },
      ],
    },
    {
      id: 'palabra/llevada',
      padre: 'palabra',
      nombre: 'Lo que se lleva',
      categoria: 'ilustracion',
      queEs: 'El 1 que pasa a la celda siguiente cuando nueve cifras y nueve cifras dan diez.',
      porQue: 'Es la suma de la escuela, con trozos de nueve cifras en lugar de una sola.',
      sinElla:
        'Cada celda sumaría por su lado y el resultado saldría mal en cuanto una se pasara de nueve cifras.',
    },
    {
      id: 'palabra/total',
      padre: 'palabra',
      nombre: 'El total partido',
      categoria: 'ilustracion',
      queEs: 'La suma que se va guardando. También necesita cuatro celdas.',
      porQue: 'Dieciséis números de treinta cifras suman, como mucho, uno de treinta y dos.',
      sinElla: 'Cada suma se perdería al hacer la siguiente.',
    },
    {
      id: 'palabra/cuenta',
      padre: 'palabra',
      nombre: 'Cuenta de celdas',
      categoria: 'ilustracion',
      queEs: 'Una ficha por cada pareja de celdas que se suma.',
      porQue:
        'Así un número largo cuesta más que uno corto. Con números de sesenta cifras, la pila sería casi el doble de alta.',
      cifras: [
        {
          nombre: 'Sumas de celdas',
          valor: '64',
          categoria: 'ilustracion',
          matiz: 'en cualquier orden',
        },
      ],
      cita: DPV,
    },
    {
      id: 'externa',
      padre: null,
      nombre: 'La memoria externa',
      ingles: 'external memory model',
      categoria: 'ilustracion',
      queEs:
        'Dos memorias, una pequeña y cercana y otra enorme y lejana, y bloques de tamaño fijo que van de una a otra.',
      porQue:
        'En un ordenador, lo que más tarda suele ser traer los datos, y los otros dos modelos no lo cuentan.',
      termino: 'modelo-de-memoria-externa',
      cita: DEMAINE,
    },
    {
      id: 'externa/lejos',
      padre: 'externa',
      nombre: 'La memoria lejana',
      categoria: 'ilustracion',
      queEs: 'Donde están los dieciséis números, de cuatro en cuatro.',
      porQue:
        'Aquí cabe todo, y por eso está lejos. Una memoria grande no puede estar entera al lado de quien calcula.',
      sinElla: 'Los datos tendrían que caber todos en la de cerca.',
      cabida: [
        { cuantos: 4, de: 'bloques' },
        { cuantos: 4, de: 'números' },
      ],
    },
    {
      id: 'externa/bloque',
      padre: 'externa',
      nombre: 'Un bloque',
      categoria: 'ilustracion',
      queEs: 'Cuatro números seguidos, que viajan siempre juntos. Su tamaño es la `B` del modelo.',
      porQue: 'Ir a por un número cuesta casi lo mismo que ir a por cuatro que están al lado.',
      sinElla: 'Habría que hacer un viaje por número, en cualquier orden.',
      familia: { cuantas: 4, seDistinguenPor: 'los cuatro números que llevan' },
    },
    {
      id: 'externa/viaje',
      padre: 'externa',
      nombre: 'El viaje',
      categoria: 'ilustracion',
      queEs: 'Un bloque que va de la memoria lejana a la de cerca.',
      porQue: 'Es lo único que se cuenta en este modelo. Sumar lo que ya está cerca sale gratis.',
      sinElla: 'No se podría sumar ningún número, porque para sumarlo tiene que estar cerca.',
    },
    {
      id: 'externa/cerca',
      padre: 'externa',
      nombre: 'La memoria de cerca',
      categoria: 'ilustracion',
      queEs: 'Sitio para dos bloques. Cuando llega un tercero, se va el que lleva más tiempo sin usarse.',
      porQue: 'Lo que se acaba de usar suele volver a hacer falta, y tenerlo a mano ahorra el viaje.',
      cabida: [
        { cuantos: 2, de: 'bloques' },
        { cuantos: 4, de: 'números' },
      ],
    },
    {
      id: 'externa/cuenta',
      padre: 'externa',
      nombre: 'Cuenta de viajes',
      categoria: 'ilustracion',
      queEs: 'Una ficha por cada bloque que se ha traído.',
      porQue: 'Es la única de las tres pilas que cambia con el orden.',
      cifras: [
        {
          nombre: 'Viajes',
          valor: '4',
          categoria: 'ilustracion',
          matiz: 'uno detrás de otro',
        },
        {
          nombre: 'Viajes',
          valor: '16',
          categoria: 'ilustracion',
          matiz: 'a saltos de cuatro',
        },
      ],
      cita: { recurso: 'slotin-2022-alg-08_external_memory_model', lugar: '«Cache-Aware Model»' },
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'encargo/orden',
      hacia: 'externa/viaje',
      explicacion:
        'Si el número siguiente está en un bloque que ya se tiene cerca, no hace falta viajar. El orden decide cuántas veces pasa eso.',
    },
    {
      tipo: 'equivale',
      desde: 'ram/memoria',
      hacia: 'palabra/memoria',
      explicacion: 'Guardan los mismos dieciséis números. Aquí cada uno ocupa una celda, y allí, cuatro.',
    },
    {
      tipo: 'equivale',
      desde: 'palabra/memoria',
      hacia: 'externa/lejos',
      explicacion: 'Son las mismas sesenta y cuatro celdas, atadas de dieciséis en dieciséis.',
    },
    {
      tipo: 'alimenta',
      desde: 'ram/memoria',
      hacia: 'ram/total',
      explicacion: 'Se lee una celda y se suma entera, de una vez.',
    },
    {
      tipo: 'alimenta',
      desde: 'ram/total',
      hacia: 'ram/cuenta',
      explicacion: 'Cada suma que se guarda deja una ficha.',
    },
    {
      tipo: 'alimenta',
      desde: 'palabra/memoria',
      hacia: 'palabra/total',
      explicacion:
        'Las cuatro celdas de un número se suman a las cuatro del total, empezando por las últimas cifras, que están en la de delante.',
    },
    {
      tipo: 'necesita',
      desde: 'palabra/total',
      hacia: 'palabra/llevada',
      explicacion: 'Cada celda espera a saber si la de delante le pasa un 1.',
    },
    {
      tipo: 'alimenta',
      desde: 'palabra/total',
      hacia: 'palabra/cuenta',
      explicacion: 'Cuatro sumas de celdas por número, cuatro fichas.',
    },
    {
      tipo: 'posee',
      desde: 'externa/lejos',
      hacia: 'externa/bloque',
      explicacion: 'La memoria lejana está repartida en bloques, y cada número está siempre en el mismo.',
    },
    {
      tipo: 'necesita',
      desde: 'externa/viaje',
      hacia: 'externa/bloque',
      explicacion: 'Aunque se quiera un solo número, viaja el bloque entero.',
    },
    {
      tipo: 'alimenta',
      desde: 'externa/viaje',
      hacia: 'externa/cerca',
      explicacion: 'Deja en la memoria de cerca una copia del bloque.',
    },
    {
      tipo: 'alimenta',
      desde: 'externa/viaje',
      hacia: 'externa/cuenta',
      explicacion: 'Cada viaje deja una ficha, traiga uno o cuatro números de los que hacían falta.',
    },
  ],
  recorridos: [
    {
      id: 'un-numero',
      titulo: 'Sumar el primer número en los tres modelos',
      pasos: [
        { pieza: 'encargo', texto: 'Hay que sumar el número 0 al total. Es la primera de dieciséis sumas.' },
        { pieza: 'ram/memoria', texto: 'En la RAM, el número está entero en su celda.' },
        { pieza: 'ram/total', texto: 'Se suma de una vez. Una ficha.' },
        { pieza: 'palabra/memoria', texto: 'En la palabra-RAM está repartido en cuatro celdas.' },
        {
          pieza: 'palabra/llevada',
          texto:
            'Se suman de delante hacia atrás. Delante están las últimas cifras, y cada celda le pasa a la de detrás lo que se lleva.',
        },
        { pieza: 'palabra/total', texto: 'Cuatro sumas de celdas. Cuatro fichas.' },
        { pieza: 'externa/lejos', texto: 'En la memoria externa, el número está lejos, en el bloque 0.' },
        {
          pieza: 'externa/viaje',
          texto: 'Hay que traer el bloque. Una ficha, y con él vienen también los números 1, 2 y 3.',
        },
        { pieza: 'externa/cerca', texto: 'Ya está cerca, y sumarlo no cuesta nada más.' },
      ],
    },
    {
      id: 'uno-detras-de-otro',
      titulo: 'Los dieciséis, uno detrás de otro',
      pasos: [
        { pieza: 'encargo/orden', texto: 'Ahora el 1, el 2, el 3, y así hasta el 15.' },
        { pieza: 'ram/cuenta', texto: 'La RAM acaba con 16 fichas, una por suma.' },
        { pieza: 'palabra/cuenta', texto: 'La palabra-RAM, con 64, cuatro por suma.' },
        {
          pieza: 'externa/bloque',
          texto: 'Los números 1, 2 y 3 han venido con el 0, así que el viaje siguiente es para el 4.',
        },
        { pieza: 'externa/cuenta', texto: 'Cuatro bloques, cuatro viajes. Es la pila más baja de las tres.' },
      ],
    },
    {
      id: 'a-saltos',
      titulo: 'Los mismos dieciséis, a saltos de cuatro',
      pasos: [
        { pieza: 'encargo/orden', texto: 'El 0, el 4, el 8, el 12, y vuelta a empezar por el 1.' },
        { pieza: 'ram/cuenta', texto: 'En la RAM vuelven a salir 16 fichas. No nota ninguna diferencia.' },
        { pieza: 'palabra/cuenta', texto: 'En la palabra-RAM, otra vez 64.' },
        {
          pieza: 'externa/viaje',
          texto: 'Cada número está en un bloque distinto del anterior, y hay que viajar para todos.',
        },
        {
          pieza: 'externa/cerca',
          texto: 'Solo caben dos bloques. Cuando toca el número 1, el bloque 0 ya se ha tenido que ir.',
        },
        {
          pieza: 'externa/cuenta',
          texto: 'Salen 16 viajes, cuatro veces más que antes, para la misma suma.',
        },
      ],
    },
  ],
};

export default lamina;
