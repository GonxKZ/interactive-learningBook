/**
 * Lo que se lee de cada pieza. El umbral es el del ejemplo de Fowler. La tienda hace veinte cobros por segundo, uno cada
 * 50 ms, y le da a cada uno medio segundo de plazo: de ahí salen todas las cuentas, que se pueden rehacer con lápiz.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  fowler: '16_gui_2014_fowler_circuit_breaker',
  patron: '16_gui_2026_microsoft_cloud_pattern_circuit_breaker',
  reintentos: '16_gui_2019_aws_builders_library_timeouts_retries_backoff_jitter',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  cerrado: {
    apartados: [
      {
        parrafos: [
          'Así pasa casi toda su vida. La palanca hace contacto, cada cobro que pide la tienda llega a [pagos](servicio) y el disyuntor se limita a mirar cómo acaba. El nombre despista, porque una puerta cerrada no deja pasar a nadie, pero esto es un circuito, y un circuito solo lleva corriente cuando está cerrado.',
        ],
      },
      {
        titulo: 'Un objeto delante de la llamada',
        parrafos: [
          'En el programa no hay cables. La tienda le pide el cobro al disyuntor, que llama a pagos y devuelve lo que le contesten.{fowler «Circuit Breaker»} Como pagos no nota que está en medio, se puede poner sin pedirle permiso al equipo que lo lleva.',
          'Mientras todo va bien cuesta muy poco, porque antes de cada llamada solo compara dos números. El que está escrito en Rust más abajo ocupa, todo él, 24 bytes.',
        ],
      },
      {
        titulo: 'El mismo apagón sin él',
        parrafos: [
          'Para ver qué aporta, [quítalo y apaga pagos](caso:sin-disyuntor). La tienda hace veinte cobros por segundo y espera cada respuesta medio segundo como mucho, de modo que en cualquier momento hay diez llamadas esperando algo que no va a llegar. Si solo tiene diez hilos, están todos ahí, y no queda ninguno para enseñar el catálogo, que no tiene nada que ver con cobrar.',
          'En una avería de diez minutos salen 12 000 llamadas para enterarse 12 000 veces de lo mismo.',
        ],
      },
    ],
  },

  'cerrado/fallos': {
    apartados: [
      {
        parrafos: [
          'De todo lo que ve pasar se queda con un número, el de las llamadas seguidas que han salido mal. Con la primera que sale bien vuelve a cero{fowler «Circuit Breaker»}, y así un fallo suelto, que es cosa de todos los días, no deja rastro.',
        ],
      },
      {
        titulo: 'La avería que se le escapa',
        parrafos: [
          'Pon a pagos a [perder una llamada de cada cuatro](caso:falla-a-ratos). Cada vez que la cuenta va por dos o por tres llega una buena y la borra. Que salgan mal cinco seguidas es raro, porque hay que multiplicar un cuarto por sí mismo cinco veces, y eso es una entre 1024.',
          'De media, entonces, la cuenta se borra 1023 veces antes de que el disyuntor se abra, y como salen bien tres de cada cuatro, para llegar ahí hacen falta 1364 llamadas. A veinte por segundo es algo más de un minuto, y en ese minuto 341 clientes no han podido pagar.',
        ],
      },
      {
        titulo: 'Contar de otra manera',
        parrafos: [
          'Se puede mirar qué parte de las llamadas falla y abrir, por ejemplo, cuando sea la mitad.{fowler «Circuit Breaker»} También se pueden contar todos los fallos, seguidos o no, borrando la cuenta cada cierto tiempo para que los sueltos no se vayan sumando.{patron «Solution»}',
          'A un servicio que pierde una de cada cuatro, la regla de la mitad casi nunca lo pararía. Puede que sea lo mejor, porque las otras tres compras se siguen cobrando.',
        ],
      },
      {
        titulo: 'Tarjetas caducadas',
        parrafos: [
          'Si apunta cualquier error que vuelva, [cinco clientes seguidos con la tarjeta caducada](caso:tarjeta-caducada) lo abren estando pagos perfectamente. Rechazar una tarjeta es parte de su trabajo. Esa respuesta la tiene que atender la tienda como cualquier otra, sin que el disyuntor sume nada.{fowler «Circuit Breaker»}',
        ],
      },
    ],
  },

  'cerrado/umbral': {
    apartados: [
      {
        parrafos: [
          'Al quinto fallo seguido salta la palanca. El cinco lo pone Fowler en su ejemplo, y propone además que cada clase de error tenga el suyo, diez para los plazos vencidos y tres para las conexiones que no llegan a abrirse.{fowler «Circuit Breaker»} Una respuesta que tarda puede ser un mal rato, mientras que una conexión rechazada suele querer decir que al otro lado no hay nadie.',
        ],
      },
      {
        titulo: 'Se cuentan cinco y se pierden quince',
        parrafos: [
          'Sale una llamada cada 50 ms y cada una tarda 500 en darse por perdida, así que el primer fallo no se apunta hasta los 500 ms y el quinto, hasta los 700. [Para entonces han salido quince](caso:cinco-son-quince), y las diez últimas van a fallar también, porque ya van por el camino.',
        ],
      },
      {
        titulo: 'Bajar el umbral o acortar el plazo',
        parrafos: [
          'Con un umbral de uno se abriría a los 500 ms y se perderían once. Son cuatro menos, a cambio de que salte con el primer tropiezo.',
          'Acortar el plazo ahorra más. Con 100 ms, el quinto fallo se apunta a los 300 y se han perdido siete. Lo que no se puede es acortarlo tanto que tampoco lleguen a tiempo las respuestas buenas.',
        ],
      },
    ],
  },

  abierto: {
    apartados: [
      {
        parrafos: [
          'La palanca está levantada y por el cable no pasa nada. La tienda sigue pidiendo cobros, y a cada uno le contesta el disyuntor con un error, sin haber llamado a nadie.{patron «Solution»}',
        ],
      },
      {
        titulo: 'Qué se gana con fallar antes',
        parrafos: [
          'A quien está comprando le da casi igual, porque tampoco puede pagar. Lo notan los demás. El hilo que se pasaba medio segundo esperando queda libre en el acto, y pagos deja de recibir veinte llamadas por segundo justo cuando intenta levantarse.{fowler «Circuit Breaker»}',
          'En aquella avería de diez minutos, las 12 000 llamadas se quedan en unas 35, que son las quince del principio y una más cada vez que acaba [la pausa](abierto/pausa).',
        ],
      },
      {
        titulo: 'Una máquina apagada o un cable roto',
        parrafos: [
          '[Parte el cable](caso:se-corta-la-red) y deja pagos encendido. El disyuntor se abre igual, porque a la tienda le llega lo mismo en los dos casos, que es nada. Tampoco le hace falta distinguirlos, ya que solo decide si merece la pena llamar.',
          'A quien lleva la tienda sí le importa. Que salte un disyuntor suele avisar de algo más grave que está pasando detrás, y por eso cada cambio de estado se deja apuntado.{fowler «Circuit Breaker»}',
        ],
      },
    ],
  },

  'abierto/pausa': {
    apartados: [
      {
        parrafos: [
          'Son treinta segundos sin llamar, contados desde el último fallo. No los mide ningún temporizador. El disyuntor guarda la hora de ese fallo y, cuando alguien quiere cobrar, mira cuánto ha pasado.{fowler «Circuit Breaker»} Si nadie compra en toda la noche, la pausa se cumple y no ocurre nada hasta que llega el primer cliente de la mañana.',
        ],
      },
      {
        titulo: 'Seis segundos de avería, treinta de errores',
        parrafos: [
          '[Arregla pagos enseguida](caso:vuelve-antes), a los seis segundos de empezar la pausa. La tienda no se entera, y sigue diciendo que no durante los veinticuatro que faltan.{patron «Problems and considerations»} A veinte cobros por segundo, son 480 clientes que se van sin pagar cuando ya se podía.',
          'Con una pausa de cinco segundos no llegarían a cien. En cambio, si la avería dura diez minutos, a pagos habría que molestarlo más de cien veces, y con la de treinta bastan unas veinte.',
        ],
      },
      {
        titulo: 'Pausas que crecen',
        parrafos: [
          'Para no tener que elegir, se empieza por una de pocos segundos y se alarga hasta varios minutos si pagos no vuelve.{patron «Solution»} También se puede mandar cada poco una llamada pequeña que solo pregunte si está vivo, sin esperar a que venga ningún cliente.{patron «Problems and considerations»}',
          'Y si alguien sabe que ya está arreglado, tiene que poder cerrarlo a mano.{fowler «Circuit Breaker»}',
        ],
      },
    ],
  },

  'medio-abierto': {
    apartados: [
      {
        parrafos: [
          'Se ha acabado la pausa y nadie sabe si pagos ha vuelto, así que el disyuntor deja pasar una llamada para averiguarlo y a las demás les sigue dando el error. Si [contesta](caso:vuelve), se cierra y pasan todas. Si [no contesta](caso:recae), empieza otra pausa entera.{patron «Solution»}',
        ],
      },
      {
        titulo: 'Una llamada en lugar de quince',
        parrafos: [
          'Podría cerrarse sin más al acabar la pausa y volver a contar. Con pagos todavía caído harían falta otros cinco fallos, que son [otras quince llamadas perdidas](cerrado/umbral), y probando con una se pierde una.',
          'También se hace por pagos. Mientras se recupera puede con unas pocas, y si le llegan todas de golpe se cae otra vez.{patron «Solution»}',
        ],
      },
      {
        titulo: 'Cinco que preguntan en el mismo instante',
        parrafos: [
          'Los hilos de la tienda comparten este disyuntor, y al cumplirse la pausa [pueden llegar varios a la vez](caso:todos-a-la-vez). Si cada uno mira cómo está y decide por su cuenta, todos ven que toca probar y pasan todos.',
          'Para que pase uno solo, el primero que llega cambia la hora del último fallo por la de ahora. Los otros cuatro encuentran un fallo que acaba de ocurrir, y para ellos sigue abierto.',
        ],
      },
    ],
  },

  'medio-abierto/exitos': {
    apartados: [
      {
        parrafos: [
          'Con cuántas pruebas buenas se da a pagos por arreglado. A Fowler le basta con una.{fowler «Circuit Breaker»} En la guía de Microsoft hay que juntar unas cuantas seguidas, y si falla cualquiera de ellas vuelve a abrirse y la cuenta empieza de cero.{patron «Solution»}',
        ],
      },
      {
        titulo: 'Acertar de casualidad',
        parrafos: [
          'Imagina que pagos ha vuelto a medias y todavía pierde la mitad de las llamadas. Con una sola prueba, el disyuntor se cierra la mitad de las veces y tiene que volver a contar cinco fallos seguidos. Fallando una de cada dos, esa racha sale una vez de cada 32, así que la cuenta se borra 31 veces de media, y hasta que se abre de nuevo pasan 62 llamadas.',
          'Si se piden dos se cuela una de cada cuatro veces, y si se piden tres, una de cada ocho. [En este caso](caso:golpe-de-suerte) son dos. La primera sale bien, la segunda no, y se abre sin haber dejado entrar a nadie más.',
        ],
      },
      {
        titulo: 'El precio de asegurarse',
        parrafos: [
          'Mientras prueba, a los demás les sigue diciendo que no. Si pagos contesta en 100 ms y las pruebas van de una en una, pedir tres en lugar de una retrasa la vuelta 200 ms, que a este ritmo son cuatro clientes.',
        ],
      },
    ],
  },

  'quien-llama': {
    apartados: [
      {
        parrafos: [
          'La tienda le da el cobro al disyuntor y le puede volver la respuesta de pagos, un plazo vencido o un error que dice que está [abierto](abierto). Los dos últimos dejan la compra sin cerrar, pero no cuentan lo mismo. Si ha vencido el plazo, quizá el cobro se hizo y lo que se perdió fue la respuesta. Con el disyuntor abierto no ha salido ninguna llamada, así que seguro que no se ha cobrado.',
        ],
      },
      {
        titulo: 'Qué hacer con la compra',
        parrafos: [
          'Como sabe que no se ha cobrado, la tienda puede [apuntarla y cobrarla cuando se cierre](caso:a-la-cola).{fowler «Circuit Breaker»} Se arriesga a que la tarjeta no tenga dinero, y entonces habrá que escribir a alguien que ya creía tener su pedido.',
          'Si lo que se pedía era un dato, como los puntos que lleva acumulados el cliente, se enseña el último que se supo, que para una pantalla suele bastar.{fowler «Circuit Breaker»}',
        ],
      },
      {
        titulo: 'Con este error no se insiste',
        parrafos: [
          'Los reintentos sirven cuando la segunda vez puede salir bien. Aquí el segundo intento recibiría lo mismo un instante después, así que el código que reintenta tiene que reconocer este error y parar.{patron «Solution»}',
        ],
      },
    ],
  },

  servicio: {
    apartados: [
      {
        parrafos: [
          'Está al otro lado del cable y no sabe que hay un disyuntor. Lo que nota es que un cliente que le mandaba veinte cobros por segundo se calla de pronto y, treinta segundos más tarde, le manda uno solo.',
        ],
      },
      {
        titulo: 'Doscientas pruebas en el mismo segundo',
        parrafos: [
          'Una tienda grande se reparte en muchos servidores, y cada uno lleva su disyuntor sin contarles nada a los demás. Si son doscientos, se abren casi a la vez cuando pagos se cae y sus pausas se cumplen también casi a la vez, así que en vez de una llamada de prueba salen doscientas en el mismo segundo.',
          'Se arregla como con los reintentos, sumando a la pausa de cada uno un rato al azar.{reintentos p. 5}',
        ],
      },
      {
        titulo: 'Cuando es él quien lo pide',
        parrafos: [
          'Un servicio con más trabajo del que puede hacer no tiene por qué esperar a que lo den por caído. Puede contestar que está desbordado y cuánto rato necesita, y con una respuesta así el disyuntor se abre a la primera, sin contar hasta cinco.{patron «Problems and considerations»}',
        ],
      },
    ],
  },
};
