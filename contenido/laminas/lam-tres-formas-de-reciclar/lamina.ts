import type { Lamina } from '#dominio/anatomia/lamina.ts';

const P1121 = (lugar: string) => ({ recurso: 'wg21-2021-p1121r3', lugar });
const URCU = (lugar: string) => ({ recurso: 'desnoyers-mckenney-2012-urcu', lugar });

const lamina: Lamina = {
  id: 'lam-tres-formas-de-reciclar',
  titulo: 'Desde cuándo se puede borrar lo retirado',
  pregunta:
    'El dueño retira los precios del lunes en el instante 6. ¿Desde cuándo los puede borrar con cada manera?',
  omite: [
    'Lo que tarda el dueño en ir a mirar. Aquí sale el primer instante en el que ya se pueden borrar, y en un programa se borran un poco después.',
    'Los búferes de escritura y las vallas.',
    'Las listas en las que esperan los retirados.',
  ],
  fuentes: [P1121('pp. 5 y 6'), URCU('§II-A, p. 2')],
  piezas: [
    {
      id: 'tiempo',
      padre: null,
      nombre: 'Cuatro hilos que leen',
      categoria: 'ilustracion',
      queEs:
        'Cada barra es una lectura, desde que empieza hasta que acaba. El tiempo va de izquierda a derecha.',
      porQue:
        'Son las mismas lecturas para las tres maneras. Lo que cambia de una a otra es de qué se entera el dueño.',
    },
    {
      id: 'tiempo/ana',
      padre: 'tiempo',
      nombre: 'Ana',
      categoria: 'ilustracion',
      queEs: 'Lee los precios del lunes del 2 al 8, y los del martes del 15 al 20.',
      porQue: 'Es la única que tiene los del lunes cuando se retiran. A ella hay que esperarla siempre.',
    },
    {
      id: 'tiempo/blas',
      padre: 'tiempo',
      nombre: 'Blas',
      categoria: 'ilustracion',
      queEs: 'Lee los precios del lunes del 0 al 3, y los del martes del 9 al 12.',
      porQue: 'Terminó con los del lunes antes de que se retiraran, así que no hay que esperarlo.',
    },
    {
      id: 'tiempo/carla',
      padre: 'tiempo',
      nombre: 'Carla',
      categoria: 'ilustracion',
      queEs: 'Lee del 4 al 17, y lo que lee es el horario.',
      porQue:
        'Los precios no los ha mirado. Con dos de las maneras el dueño lo sabe, y con la otra no puede saberlo.',
    },
    {
      id: 'tiempo/diego',
      padre: 'tiempo',
      nombre: 'Diego',
      categoria: 'ilustracion',
      queEs: 'Lee los precios del martes, del 10 al 15.',
      porQue: 'Cuando llega ya están puestos los del martes, y los del lunes no los puede encontrar.',
    },
    {
      id: 'tiempo/retirada',
      padre: 'tiempo',
      nombre: 'La retirada',
      categoria: 'ilustracion',
      queEs: 'En el 6, el dueño pone los del martes y retira los del lunes.',
      porQue: 'Desde aquí no llega nadie nuevo a los del lunes. Falta que se vayan los de antes.',
      termino: 'objeto-retirado',
    },
    {
      id: 'tiempo/ahora',
      padre: 'tiempo',
      nombre: 'El instante',
      categoria: 'ilustracion',
      queEs: 'El momento que enseñan los tres aparatos de delante.',
      porQue: 'Corta las cuatro lecturas a la vez, y se ve quién está dentro y quién no.',
    },
    {
      id: 'contar',
      padre: null,
      nombre: 'Contar cuántos los tienen',
      categoria: 'implementacion',
      queEs: 'Un contador pegado a los precios del lunes. Lleva la cuenta de quién los tiene cogidos.',
      porQue: 'Quien lo deja a cero sabe que no queda nadie, y los borra él.',
      termino: 'conteo-de-referencias',
      cita: P1121('p. 6'),
    },
    {
      id: 'contar/numero',
      padre: 'contar',
      nombre: 'El contador',
      categoria: 'implementacion',
      queEs:
        'Sube cuando alguien coge los precios y baja cuando los suelta. El puntero de la cafetería cuenta como uno más.',
      porQue: 'Todos los que leen escriben en este número, y por eso se estorban.',
      sinElla: 'El dueño no sabría cuándo se ha ido el último.',
      cita: P1121('p. 6'),
    },
    {
      id: 'contar/final',
      padre: 'contar',
      nombre: 'Se borran en el 8',
      categoria: 'ilustracion',
      queEs: 'Ana los suelta, el contador llega a cero y se borran ahí mismo.',
      porQue: 'El que lo deja a cero se entera en ese momento. No hay que volver más tarde a mirar.',
    },
    {
      id: 'anunciar',
      padre: null,
      nombre: 'Decir qué se está mirando',
      categoria: 'implementacion',
      queEs: 'Un sitio para cada hilo, en el que pone lo que está mirando.',
      porQue: 'Antes de borrar los del lunes, el dueño mira si los tiene puestos alguien.',
      termino: 'puntero-de-peligro',
      cita: P1121('p. 5'),
    },
    {
      id: 'anunciar/ana',
      padre: 'anunciar',
      nombre: 'El sitio de Ana',
      categoria: 'ilustracion',
      queEs: 'Pone «lunes» del 2 al 8, y «martes» del 15 al 20.',
      porQue: 'Mientras diga «lunes», no se pueden borrar.',
    },
    {
      id: 'anunciar/blas',
      padre: 'anunciar',
      nombre: 'El sitio de Blas',
      categoria: 'ilustracion',
      queEs: 'Está vacío cuando se retiran los del lunes.',
      porQue: 'Lo que puso antes lo borró al terminar, en el 3.',
    },
    {
      id: 'anunciar/carla',
      padre: 'anunciar',
      nombre: 'El sitio de Carla',
      categoria: 'ilustracion',
      queEs: 'Pone «horario» del 4 al 17.',
      porQue: 'El dueño busca «lunes». Que Carla siga leyendo le da igual.',
    },
    {
      id: 'anunciar/diego',
      padre: 'anunciar',
      nombre: 'El sitio de Diego',
      categoria: 'ilustracion',
      queEs: 'Pone «martes» del 10 al 15.',
      porQue: 'Protege los del martes, por si el dueño los cambiara también.',
    },
    {
      id: 'anunciar/final',
      padre: 'anunciar',
      nombre: 'Se pueden borrar desde el 8',
      categoria: 'ilustracion',
      queEs: 'Ana borra su anuncio, y ya no pone «lunes» en ningún sitio.',
      porQue: 'Ella no los borra. Los borra el dueño la próxima vez que mire los cuatro.',
    },
    {
      id: 'esperar',
      padre: null,
      nombre: 'Esperar a los que estaban',
      categoria: 'implementacion',
      queEs:
        'Una bandera por hilo. Sube la primera vez que ese hilo no está leyendo nada, contando desde la retirada.',
      porQue: 'Es lo que hacen las épocas y RCU. El dueño no sabe qué miraba cada uno, y los espera a todos.',
      termino: 'periodo-de-gracia',
      cita: URCU('§II-A, p. 2'),
    },
    {
      id: 'esperar/ana',
      padre: 'esperar',
      nombre: 'La bandera de Ana',
      categoria: 'ilustracion',
      queEs: 'Sube en el 8, cuando acaba su primera lectura.',
      porQue: 'La segunda no la baja. Con haber pasado una vez por un estado de reposo es suficiente.',
      termino: 'estado-de-reposo',
    },
    {
      id: 'esperar/blas',
      padre: 'esperar',
      nombre: 'La bandera de Blas',
      categoria: 'ilustracion',
      queEs: 'Sube en el 6, en cuanto se retiran.',
      porQue: 'Blas no estaba leyendo nada en ese momento.',
    },
    {
      id: 'esperar/carla',
      padre: 'esperar',
      nombre: 'La bandera de Carla',
      categoria: 'ilustracion',
      queEs: 'Sube en el 17, y es la última.',
      porQue:
        'Carla estaba leyendo cuando se retiraron. Lo que leía era el horario, y eso no se lo ha dicho a nadie.',
    },
    {
      id: 'esperar/diego',
      padre: 'esperar',
      nombre: 'La bandera de Diego',
      categoria: 'ilustracion',
      queEs: 'Sube en el 6, en cuanto se retiran.',
      porQue: 'Diego empieza en el 10. Lo que lea entonces ya no puede ser lo del lunes.',
    },
    {
      id: 'esperar/final',
      padre: 'esperar',
      nombre: 'Se pueden borrar desde el 17',
      categoria: 'ilustracion',
      queEs: 'Están arriba las cuatro banderas, y con eso acaba el periodo de gracia.',
      porQue:
        'Son nueve instantes más que con las otras dos. A cambio, los que leen no dicen qué miran, y casi no les cuesta nada.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'tiempo/ana',
      hacia: 'contar/numero',
      explicacion: 'Suma uno en el 2 y lo quita en el 8.',
    },
    {
      tipo: 'alimenta',
      desde: 'tiempo/blas',
      hacia: 'contar/numero',
      explicacion: 'Suma uno en el 0 y lo quita en el 3.',
    },
    {
      tipo: 'controla',
      desde: 'tiempo/retirada',
      hacia: 'contar/numero',
      explicacion: 'El puntero de la cafetería deja de señalarlos, y eso también quita uno.',
    },
    {
      tipo: 'controla',
      desde: 'contar/numero',
      hacia: 'contar/final',
      explicacion: 'Se borran cuando llega a cero.',
    },
    {
      tipo: 'compite',
      desde: 'tiempo/ana',
      hacia: 'tiempo/blas',
      explicacion: 'Con el contador, los dos escriben en el mismo sitio y se quitan la línea de caché.',
    },
    {
      tipo: 'controla',
      desde: 'tiempo/ana',
      hacia: 'anunciar/ana',
      explicacion: 'Escribe al empezar cada lectura y borra al acabar.',
    },
    {
      tipo: 'controla',
      desde: 'tiempo/blas',
      hacia: 'anunciar/blas',
      explicacion: 'Lo borró en el 3 y lo vuelve a escribir en el 9.',
    },
    {
      tipo: 'controla',
      desde: 'tiempo/carla',
      hacia: 'anunciar/carla',
      explicacion: 'Pone lo que lee, que no son los precios.',
    },
    {
      tipo: 'controla',
      desde: 'tiempo/diego',
      hacia: 'anunciar/diego',
      explicacion: 'Lo escribe en el 10, con los precios que encuentra.',
    },
    {
      tipo: 'controla',
      desde: 'anunciar/ana',
      hacia: 'anunciar/final',
      explicacion: 'Es el único sitio en el que pone «lunes».',
    },
    {
      tipo: 'controla',
      desde: 'tiempo/ana',
      hacia: 'esperar/ana',
      explicacion: 'Al acabar la lectura que tenía empezada, sube.',
    },
    {
      tipo: 'controla',
      desde: 'tiempo/carla',
      hacia: 'esperar/carla',
      explicacion: 'Hasta que no acabe, no sube.',
    },
    {
      tipo: 'controla',
      desde: 'tiempo/retirada',
      hacia: 'esperar',
      explicacion: 'Las cuatro empiezan abajo aquí. Lo que pasó antes no cuenta.',
    },
    {
      tipo: 'controla',
      desde: 'tiempo/blas',
      hacia: 'esperar/blas',
      explicacion: 'No estaba leyendo en el 6, y la suya sube enseguida.',
    },
    {
      tipo: 'controla',
      desde: 'tiempo/diego',
      hacia: 'esperar/diego',
      explicacion: 'En el 6 todavía no había empezado.',
    },
    {
      tipo: 'controla',
      desde: 'tiempo/ahora',
      hacia: 'contar',
      explicacion: 'El número que se ve es el de este instante.',
    },
    {
      tipo: 'controla',
      desde: 'tiempo/ahora',
      hacia: 'anunciar',
      explicacion: 'En cada sitio pone lo que se está mirando en este instante.',
    },
    {
      tipo: 'controla',
      desde: 'tiempo/ahora',
      hacia: 'esperar',
      explicacion: 'Están arriba las que ya habían subido.',
    },
    {
      tipo: 'espera',
      desde: 'esperar/final',
      hacia: 'esperar/carla',
      explicacion: 'Es la que más tarda en subir.',
    },
  ],
  recorridos: [
    {
      id: 'el-mismo-instante',
      titulo: 'El mismo instante en las tres',
      pasos: [
        {
          pieza: 'tiempo/ana',
          texto:
            'En el 5, Ana lee los precios del lunes, y Carla, el horario. El contador dice 2, porque los tienen Ana y el puntero de la cafetería.',
        },
        {
          pieza: 'tiempo/retirada',
          texto:
            'En el 6, el dueño pone los del martes. El contador baja a 1. En los sitios pone «lunes» y «horario». Blas y Diego no estaban leyendo, y suben sus banderas.',
        },
        {
          pieza: 'contar/final',
          texto:
            'En el 8 termina Ana. El contador llega a cero y los precios del lunes se borran. En los sitios ya no pone «lunes», así que con los anuncios se pueden borrar también.',
        },
        {
          pieza: 'tiempo/diego',
          texto:
            'En el 11 leen Blas, Carla y Diego. Los precios de Blas y de Diego son los del martes. La tercera manera sigue esperando a Carla, y no sabe que lee el horario.',
        },
        {
          pieza: 'esperar/final',
          texto:
            'En el 17 termina Carla y sube la última bandera. El periodo de gracia ha pasado. Que Ana esté leyendo otra vez no importa.',
        },
      ],
    },
    {
      id: 'donde-escribe-ana',
      titulo: 'Dónde escribe Ana cuando lee',
      pasos: [
        {
          pieza: 'contar/numero',
          texto:
            'Suma uno al coger los precios y lo quita al soltarlos, en el mismo número en el que escriben los demás.',
        },
        {
          pieza: 'anunciar/ana',
          texto: 'Escribe en su sitio y pasa por una valla. Ahí no escribe nadie más.',
        },
        {
          pieza: 'esperar/ana',
          texto:
            'Con épocas escribe en su sitio que ha entrado, una vez para todo lo que vaya a leer. Con reposos explícitos no escribe nada, y de vez en cuando dice que no tiene nada entre manos.',
        },
      ],
    },
  ],
};

export default lamina;
