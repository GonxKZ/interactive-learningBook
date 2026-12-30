/** Lo que se lee de cada pieza. La historia de Ana y Bea es la de la demostración de Gilbert y Lynch. */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  cap: '16_pap_2002_gilbert_lynch_brewers_conjecture_cap',
  brewer: '16_pap_2012_brewer_cap_twelve_years_later',
  kleppmann: '16_lib_2021_kleppmann_distributed_systems_cambridge_notes',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  norte: {
    apartados: [
      {
        parrafos: [
          'Son unas cuantas máquinas que se oyen entre ellas. Los hilos de cobre van de cada una a [la copia](norte/copia) que guarda el dato, un número que se llama `x` y que al empezar vale 0.',
          'Con las del [otro grupo](sur) solo las une un [cable](red), y está partido. Por lo demás, aquí funciona todo.',
        ],
      },
      {
        titulo: 'Desde dentro no se ve el corte',
        parrafos: [
          'Lo único que se nota es que las del sur no contestan, y eso también pasaría si fueran lentas o si estuvieran apagadas. Lo que hace un programa es esperar un rato y, cuando se cansa, darlo por cortado.{brewer «Cap-latency connection»}',
        ],
      },
      {
        titulo: 'Cuántas hay en cada lado',
        parrafos: [
          'Con una vale. La demostración parte el sistema en dos grupos, los que sean, con tal de que ninguno esté vacío{cap teorema 1, pp. 4-5}, y como dentro de un grupo se pueden preguntar todo, cada uno es para ella una sola máquina.',
          'Hay sistemas en los que sí importa, porque para leer o escribir piden el visto bueno de más de la mitad de las máquinas. [Con tres en cada lado](caso:la-mayoria) se paran los dos, y con cuatro y dos sigue trabajando el de cuatro.{brewer «Managing partitions»} Allí no se lee nada viejo, porque entre seis máquinas no caben dos grupos de cuatro que no tengan alguna en común.',
        ],
      },
    ],
  },

  'norte/copia': {
    apartados: [
      {
        parrafos: [
          'Aquí está guardado el dato en este lado. La ficha de arriba dice cuánto vale `x` ahora, y la de cartón que tiene debajo, cuánto valía antes. Vale 1 porque lo acaba de escribir [Ana](ana), y en [la copia del sur](sur/copia) sigue poniendo 0.',
        ],
      },
      {
        titulo: 'Por qué hay más de una',
        parrafos: [
          'Así cada persona tiene una cerca, y si se rompe una máquina no se pierde el dato. Con una sola no podría haber dos copias diciendo cosas distintas, pero en un corte como este los que estuvieran en el otro lado no podrían ni leer.',
        ],
      },
      {
        titulo: 'Cómo se mantienen iguales',
        parrafos: [
          '[Con el cable entero](caso:con-la-red-entera), el norte guarda el 1, manda [el aviso](red/aviso) y espera a que el sur diga que lo tiene. Hasta entonces no le contesta a Ana, y por eso quien pregunte después de ese «hecho» encontrará un 1 en los dos lados.',
        ],
      },
      {
        titulo: 'Cuando el otro no contesta',
        parrafos: [
          'Puede decirle a Ana que está hecho sin esperar más, y [el sur se queda atrás](caso:contestar). O puede [no decirle nada](caso:espera-el-norte) hasta que el sur lo tenga, que con el cable partido puede ser mañana. Insistir sirve para ganar tiempo, pero si el corte dura habrá que elegir igual.{brewer «Cap-latency connection»}',
        ],
      },
    ],
    seVeEn: 'sur/copia',
  },

  sur: {
    apartados: [
      {
        parrafos: [
          'En este lado no se ha caído nadie. Las máquinas están encendidas, se oyen entre ellas y tienen [su propia copia](sur/copia). Lo que les pasa es que del [norte](norte) no llega nada.',
        ],
      },
      {
        titulo: 'Lo que se le pide a una máquina que funciona',
        parrafos: [
          'En este teorema, un sistema está disponible si toda petición que le llega a una de ellas acaba teniendo respuesta, aunque no dice en cuánto tiempo.{cap §2.2, p. 3} A una máquina [parada](caso:se-para-la-copia) no le pide nada.',
        ],
      },
      {
        titulo: 'Solo ha oído a Bea',
        parrafos: [
          '[Quita la escritura de Ana y vuelve a ponerla](caso:nadie-escribe). El norte cambia y el sur se queda como estaba, y como lo único que le ha llegado es la pregunta de [Bea](bea), va a contestar lo mismo las dos veces.',
          'La demostración es esto. Si nadie ha escrito tiene que contestar 0, y si ha escrito Ana tendría que contestar 1. No distingue un caso del otro, así que en alguno de los dos se equivoca.{cap teorema 1, p. 5}',
        ],
      },
      {
        titulo: 'Con un reloj se gana algo',
        parrafos: [
          'En la demostración, el sur no puede medir el tiempo. Si tuviera un reloj y supiera lo que tarda como mucho un mensaje, podría preguntar al norte y esperar lo que duran la ida, la respuesta y la vuelta. Con 50 milisegundos por viaje y 10 para responder son 110. Si pasa ese rato y no ha llegado nada es que se ha perdido algún mensaje, y entonces contesta con lo que tiene.{cap §4.3, p. 8}',
          'Así acierta siempre que la red no pierda nada, y [sin reloj ni eso se podía](sur/copia). En un corte dirá 0 igual que antes, porque el reloj no le cuenta si alguien ha escrito.{cap teorema 2, p. 7}',
        ],
      },
    ],
  },

  'sur/copia': {
    apartados: [
      {
        parrafos: [
          'Vale 0, lo mismo que antes del corte, porque Ana escribió en [la otra copia](norte/copia) y hasta aquí no ha llegado nada.',
        ],
      },
      {
        titulo: 'Contestar o callarse',
        parrafos: [
          'Si [contesta con lo que tiene](caso:contestar), Bea leerá un 0 que ya es viejo. Si [no dice nada](caso:callarse) hasta que consiga hablar con el norte, Bea esperará lo que dure el corte.',
          'Las dos cosas están bien en algún sitio. Para enseñar cuántas visitas tiene una página sirve un número de hace un rato. Para decir si un nombre de usuario está libre es mejor callarse, porque durante el corte se lo podrían quedar dos personas, una en cada lado.',
        ],
      },
      {
        titulo: 'Un aviso perdido y uno que tarda',
        parrafos: [
          'Desde aquí [se ven igual](caso:solo-tarda). Por eso, si no hay relojes, tampoco se puede hacer un sistema que conteste siempre y que acierte al menos los días en que la red no pierde nada, porque tendría que saber qué día es, y no hay manera.{cap corolario 1.1, p. 5} [Con uno](sur) sí se puede.',
        ],
      },
      {
        titulo: 'El día que arreglan el cable',
        parrafos: [
          '[Llega el aviso](caso:vuelve-la-red), la copia se pone en 1 y las dos vuelven a decir lo mismo. Lo que Bea leyó antes no cambia. Si compró algo fiándose de aquel 0, la compra está hecha.',
        ],
      },
      {
        titulo: 'Cuando la que falla es ella',
        parrafos: [
          '[Párala](caso:se-para-la-copia) con el cable entero y Bea se quedará sin respuesta, igual que cuando el sur se calla. Lo distinto viene al arrancar, porque puede pedirle al norte lo que se ha perdido.',
        ],
      },
    ],
    seVeEn: 'norte/copia',
  },

  red: {
    apartados: [
      {
        parrafos: [
          'Por este cable se hablan los dos grupos. Está partido por la mitad, y [lo que se mande](red/aviso) no llega al otro lado.',
        ],
      },
      {
        titulo: 'Cómo se corta una red',
        parrafos: [
          'Alguien desenchufa el cable que no era. En el fondo del mar los muerden los tiburones, y en tierra los han pisado las vacas.{kleppmann p. 17} Al teorema le da igual la causa, porque permite que la red pierda todos los mensajes que quiera de un grupo al otro, y lo que pide es que el sistema lo aguante.{cap §2.3, p. 3}',
        ],
      },
      {
        titulo: 'No hace falta que se rompa nada',
        parrafos: [
          'Prueba [con el cable entero y un aviso lento](caso:solo-tarda). Bea recibe la misma respuesta que con el cable partido, porque quien está esperando no puede saber si un mensaje se ha perdido o si viene de camino.{cap corolario 1.1, p. 5}',
        ],
      },
      {
        titulo: 'Lo de elegir dos de tres',
        parrafos: [
          'Se suele contar que un sistema puede tener el dato siempre al día, contestar siempre y aguantar un corte, y que de las tres cosas hay que elegir dos. Pero los cortes no los elige nadie. Un [día sin cortes](caso:con-la-red-entera) se tienen las otras dos{cap §3.2.2, p. 6}, y lo que hay que decidir es a cuál se renuncia mientras dura uno.',
        ],
      },
    ],
  },

  'red/aviso': {
    apartados: [
      {
        parrafos: [
          'Es un mensaje de una copia a la otra, y dice que `x` vale 1. Lo mandó [el norte](norte/copia) cuando Ana escribió, y ha acabado en el agua.',
        ],
      },
      {
        titulo: 'Mandado y sin respuesta',
        parrafos: [
          'Quien lo mandó no sabe nada más. A lo mejor [se ha perdido el aviso](caso:espera-el-norte), o a lo mejor llegó, el sur lo guardó y [lo que se ha perdido es la contestación](caso:se-pierde-la-vuelta). Desde el norte las dos cosas son iguales.',
        ],
      },
      {
        titulo: 'Mandarlo dos veces',
        parrafos: [
          'Repetir este aviso no estropea nada, porque poner `x` a 1 dos veces lo deja en 1. Si el mensaje dijera «súmale uno», al repetirlo se sumaría dos veces, y quien lo recibe tendría que acordarse de cuáles ha contado ya.',
          'Hay que tener cuidado con la repetición que llega tarde. Si Ana ha puesto después un 3, un aviso de los de antes devolvería la copia al 1. Se evita numerando las escrituras y tirando el aviso que traiga un número menor que el último.',
          'Mientras el cable siga partido, todos [acaban en el mismo sitio](caso:espera-el-norte).',
        ],
      },
      {
        titulo: 'Cuando por fin pasa',
        parrafos: [
          'En cuanto [arreglan el cable](caso:vuelve-la-red) basta con que llegue uno para que las copias se igualen. Si durante el corte [han escrito las dos](caso:escriben-las-dos), se cruzan dos avisos con valores distintos, y ya no basta.',
        ],
      },
    ],
  },

  ana: {
    apartados: [
      {
        parrafos: [
          'Ana está en el norte y escribe `x=1`. Le contestan «hecho» cuando su reloj marca las tres, y para ella ya ha terminado.',
        ],
      },
      {
        titulo: 'Por qué le tienen que contestar',
        parrafos: [
          'Su petición ha llegado a una máquina que funciona. Si el sistema es de los que siempre contestan, la escritura tiene que acabar aunque nadie pueda hablar con el [sur](sur).{cap §2.2, p. 3}',
        ],
      },
      {
        titulo: 'Qué le prometen con ese «hecho»',
        parrafos: [
          'Desde ahora, cualquiera que lea verá un 1, o algo escrito después. Es lo que pasaría con una sola copia que hiciera las cosas de una en una, y en este teorema se llama consistencia.{cap §2.1, p. 3} Con dos copias y el cable partido, el norte no puede cumplirlo él solo.',
        ],
      },
      {
        titulo: 'Esperar sin saber',
        parrafos: [
          'Mientras no le digan nada, la escritura no ha acabado, y [quien lea un 0](caso:espera-el-norte) no está leyendo nada malo, porque cuando algo está a medias vale que se vea y vale que no. Quien sale perdiendo es Ana, que no sabe si su cambio se ha guardado, y si cierra la página no se enterará.',
        ],
      },
      {
        titulo: 'Bea también ha escrito',
        parrafos: [
          'Desde el sur [pone un 2](caso:escriben-las-dos), y también le dicen «hecho». Cuando vuelve la red solo puede quedar uno. Quedarse con el de la hora más alta es fácil de programar y pierde el otro.{brewer «Compensating for mistakes»} Se pueden guardar los dos y preguntar, si hay alguien a quien preguntar.',
        ],
      },
    ],
    seVeEn: 'bea',
  },

  bea: {
    apartados: [
      {
        parrafos: [
          'Bea está en el sur y pregunta cuánto vale `x`. Le dicen 0. En su reloj son las cuatro, una hora después de que a [Ana](ana) le dijeran «hecho».',
        ],
      },
      {
        titulo: 'Qué tiene de malo ese 0',
        parrafos: [
          'Con una sola copia le habrían dicho 1, porque la escritura acabó antes de que ella preguntara. [Si Ana no hubiera escrito](caso:nadie-escribe), ese mismo 0 sería la respuesta buena.',
        ],
      },
      {
        titulo: 'No puede darse cuenta',
        parrafos: [
          'Es un valor corriente, y `x` lo ha tenido. Se enteraría si llamara a Ana por teléfono, o si [volviera a preguntar](caso:vuelve-la-red) cuando hayan arreglado el cable y viera un 1.',
        ],
      },
      {
        titulo: 'Con el sur callado',
        parrafos: [
          '[No la engaña nadie](caso:callarse). Pero esperar para siempre no es posible, así que al cabo de un rato su programa da un error, y lo que ella ve es que la página no funciona.',
        ],
      },
      {
        titulo: 'Cumplir la mitad es fácil',
        parrafos: [
          'Un sistema que no contestara nunca a nadie no diría jamás nada viejo{cap §3.2.1, p. 6}, y uno que contestara siempre 0, sin mirar, estaría siempre disponible y aguantaría cualquier corte.{cap §3.2.3, p. 6} Los dos cumplen lo que prometen y no sirven para nada.',
        ],
      },
    ],
  },
};
