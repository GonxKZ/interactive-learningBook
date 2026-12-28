/**
 * Lo que se lee de cada pieza, en el orden en que se explica. El programa es el del capítulo: `base` vale 200, el impuesto
 * es el 21 %, que son 42, y la suma da 242. Lo que se cuenta que pasa en cada caso se ha provocado en Python.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  vanroy: '09-2009-van-roy-programming-paradigms-for-dummies',
  avisar: 'ostep-2023-ch30',
  bloqueos: 'ostep-2023-ch32',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  variable: {
    apartados: [
      {
        parrafos: [
          'Un sitio con nombre que nace vacío, recibe un valor una sola vez y ya no cambia. Quien intenta leerlo antes de que lo tenga se queda esperando.{vanroy §6.2, pp. 37 y 38} En el programa hay tres, `base`, `impuesto` y `total`. Por dentro son iguales, y la que se desmonta aquí es `base`.',
          'Una variable corriente siempre tiene algo dentro, y cualquiera puede cambiarlo. Cuando dos hilos usan la misma, lo que lee uno depende de cuánto haya corrido el otro. De `base` solo se puede leer un 200, ahora o dentro de una hora, así que da igual quién llegue antes.',
        ],
      },
      {
        titulo: 'Da igual quién arranque primero',
        parrafos: [
          'Los tres hilos se pueden arrancar en seis órdenes. Si `suma` va la primera, [tiene que pararse dos veces](caso:suma-la-primera). Si arranca después de las otras dos, y en su orden, [no espera nadie](caso:suma-la-ultima). Los demás quedan entre uno y otro, y en los seis sale 242. Van Roy llama confluencia a que todos los órdenes den lo mismo.{vanroy §6.2, p. 37}',
        ],
      },
      {
        titulo: 'De qué está hecha',
        parrafos: [
          'De [un hueco](hueco) para el valor, [una bandera](aviso) que dice si ya está y [un turno](turno) para que solo pueda dárselo uno. En la clase de Python son un atributo, un `Event` y un `Lock`. El lenguaje de los ejemplos de Van Roy las trae hechas, con tres operaciones: crear una, darle valor y esperar a que lo tenga.{vanroy §6.2, p. 38}',
        ],
      },
    ],
  },

  hueco: {
    apartados: [
      {
        parrafos: [
          'Donde va a estar el 200. Hasta que alguien lo deje aquí no hay nada, y tiene que notarse que no hay nada.',
        ],
      },
      {
        titulo: 'Por qué no vale un 0',
        parrafos: [
          'Porque un 0 es un número como los demás. Pon [un 0 en cada hueco y que nadie espere](caso:con-un-cero). `suma` llega la primera, lee 0 y 0, y deja un 0 en `total`. El programa acaba, imprime 0 y no protesta. Si ese día hubiera arrancado antes `base`, y detrás `impuesto`, habría impreso 242.',
          'Un error habría sido mucho mejor. Ese 0 parece una respuesta, y nadie va a mirar dos veces una cuenta que ha terminado bien.',
        ],
      },
      {
        titulo: 'Cómo se escribe que no hay nada',
        parrafos: [
          'Con algo que no se pueda confundir con un dato. En la clase del capítulo, el atributo `valor` no existe hasta que alguien llama a `da`, y leerlo antes de tiempo es un error. Otra manera es empezar con `None`, y entonces hay que estar seguro de que nunca hará falta dar un `None` como valor.',
        ],
      },
      {
        titulo: 'Se llena una vez',
        parrafos: [
          'Después nadie lo toca, y por eso quien lo ha leído no necesita guardarse una copia por si acaso. [Un segundo valor](caso:dos-valores) no entra. De eso se encarga [el turno](turno), y de que nadie mire antes de tiempo, [la bandera](aviso).',
        ],
      },
    ],
  },

  'hilo-suma': {
    apartados: [
      {
        parrafos: [
          'Necesita `base` e `impuesto`, los pide por ese orden y deja la suma en `total`. Es quien peor lo tiene si llega pronto. En su primera línea [no hay nada que leer](caso:suma-la-primera), y se queda ahí.',
        ],
      },
      {
        titulo: 'Qué es estar parado',
        parrafos: [
          'Estar a mitad de una línea. El sistema lo quita de entre los que pueden usar el procesador y pone a otro. Sus variables y todo lo que llevaba hecho siguen en su pila. Al despertar continúa donde estaba, y para su código es como si la lectura hubiera tardado mucho.',
          'Con el 200 en la mano pasa a la línea siguiente y pide el impuesto. Si tampoco está, se para otra vez. Pedirlos al revés no cambiaría nada, porque para sumar le hacen falta los dos.',
        ],
      },
      {
        titulo: 'Lo que gasta un hilo que espera',
        parrafos: [
          'Procesador, nada. Memoria, sí. En las medidas del capítulo de los hilos, uno dormido ocupaba unos 10 KiB de su pila, y el núcleo del sistema guardaba otros 26 de él. Con mil hilos esperando son unos 35 MiB, y con cien mil, más de 3 GiB que no hacen nada. Por eso hay lenguajes con hilos mucho más ligeros.',
        ],
      },
      {
        titulo: 'Si llega tarde',
        parrafos: [
          'Ni se entera de que podía haber esperado. Encuentra las dos banderas arriba, [coge los dos valores y suma](caso:suma-la-ultima). El programa es el mismo, sin un `if` para cada situación.',
        ],
      },
    ],
  },

  espera: {
    apartados: [
      {
        parrafos: [
          'En el dibujo, de cada hilo parado sale un cordel hasta la bandera a la que espera. En la memoria es una lista que lleva cada bandera, con los hilos a los que hay que despertar cuando suba.{avisar p. 2}',
          'En el papel hay tres. `impuesto` y `suma` esperan a `base`, y el programa principal, a `total`. Los dos primeros [se sueltan a la vez](caso:suma-la-primera), y el tercero, cuando todo lo demás ha terminado.',
        ],
      },
      {
        titulo: 'Si siguiéndolos se vuelve al principio',
        parrafos: [
          'Cambia la cuenta. El impuesto se saca de `base`, como siempre, y `base` se saca del impuesto. [`base` espera a `impuesto` e `impuesto` espera a `base`](caso:se-esperan). Cada uno tendría que subir la bandera que necesita el otro, y para eso tendría que haber pasado de una línea en la que está parado.',
          'Se llama espera circular, y es una de las cuatro condiciones que tienen que darse para que unos hilos se bloqueen entre sí.{bloqueos p. 7} No sale ningún error. El programa se queda quieto, sin gastar procesador, y los hilos que esperan detrás se quedan también.',
        ],
      },
      {
        titulo: 'Un bloqueo que no depende de la suerte',
        parrafos: [
          'Con cerrojos, dos hilos pueden estar meses cruzándose sin problema y bloquearse un día, cuando cada uno coge uno y pide el otro a la vez. Aquí no hay días malos. Si dos cuentas se necesitan la una a la otra, se paran en todos los órdenes, y te enteras la primera vez que lo ejecutas.',
        ],
      },
    ],
  },

  aviso: {
    apartados: [
      {
        parrafos: [
          'Dice si en [el hueco](hueco) ya hay algo. Empieza bajada, sube una vez y no vuelve a bajar. En Python es un `Event`, con `wait` para esperar a que suba y `set` para subirla.',
        ],
      },
      {
        titulo: 'Mirar, o que te avisen',
        parrafos: [
          'Sin ella habría que [mirar el hueco una y otra vez](caso:mirar-sin-parar). Funciona casi siempre, y gasta un procesador en no hacer nada.{avisar pp. 1 y 2} A 3 GHz, una décima de segundo mirando son 300 millones de ciclos. Y puede que ese procesador sea el que necesita `base` para acabar.',
          'Con la bandera, el que espera se duerme y es el sistema quien lo despierta.',
        ],
      },
      {
        titulo: 'El valor antes que la bandera',
        parrafos: [
          'Suponte que se hace [al revés](caso:la-bandera-antes). Durante un momento la bandera dice que sí y el hueco está vacío. `impuesto`, que despierta enseguida, no encuentra nada y falla. `suma` tarda un poco más y ve el 200 como si todo fuera bien. Otro día será `impuesto` el que tarde, y ese día el programa funcionará.',
          'En C++ no basta con escribirlo en el orden bueno, porque el compilador y el procesador pueden cambiar el orden de dos escrituras. Hay que pedir que no lo hagan. En Python ya lo hace el `Event`.',
        ],
      },
      {
        titulo: 'Para uno o para mil',
        parrafos: [
          'Sube una vez y despierta a todos los que haya. Quien llegue después la ve arriba y no se para. Si volviera a bajar habría que preguntarse quién la vio a tiempo y quién no, y aquí esa pregunta no existe.',
        ],
      },
    ],
  },

  'hilo-base': {
    apartados: [
      {
        parrafos: [
          'El único que no espera a nadie. Tiene el 200, lo deja en el hueco, sube la bandera y se acaba. No sabe si lo va a leer alguien, ni cuántos, ni si ya están esperando. [A veces no hay nadie](caso:suma-la-ultima), y él hace exactamente lo mismo.',
        ],
      },
      {
        titulo: 'Si falla antes de darlo',
        parrafos: [
          'El 200 podría venir de un archivo, y [el archivo no estar](caso:base-falla). El hilo se acaba con un error, la bandera se queda abajo, y los que esperaban seguirán ahí para siempre. En la pantalla saldrá, como mucho, el error de `base`. Que hay otros tres parados por su culpa no lo dice nadie.',
          'Es fácil que se escape, porque las pruebas se hacen con el archivo en su sitio. Se arregla dando también los errores. Se deja el error en el hueco y se sube la bandera. Los que esperan despiertan, ven que no es un número y lo pasan en lugar de su resultado, hasta que llega a quien pidió la cuenta. Las promesas de JavaScript funcionan así, y pueden acabar con un valor o con un error.',
        ],
      },
      {
        titulo: 'Si hubiera dos como él',
        parrafos: [
          'Uno trae un 200 y el otro un 300, y no pueden entrar los dos. Para eso está [el turno](turno).',
        ],
      },
    ],
  },

  turno: {
    apartados: [
      {
        parrafos: [
          'Una ficha por variable. Quien va a dar el valor la coge antes, y mientras la tiene no puede hacerlo otro. En Python es un `Lock`.',
        ],
      },
      {
        titulo: 'Dos pasos que tienen que ir juntos',
        parrafos: [
          'Dar un valor es mirar si la bandera está abajo y, si lo está, escribir. [Con la ficha](caso:dos-valores), entre una cosa y la otra no se cuela nadie. En el dibujo es el programa principal quien llega con un 300. Coge la ficha cuando `base` ya la ha devuelto, ve la bandera arriba y recibe un error que dice «ya valía 200». El hueco no lo ha tocado.',
          'Aquí un segundo 200 también es un error. `da` no mira si el valor es el mismo, solo si ya había uno.',
        ],
      },
      {
        titulo: 'Los mismos hilos, sin la ficha',
        parrafos: [
          '[Los dos miran antes de que escriba ninguno](caso:sin-el-turno). Ven la bandera abajo, y los dos escriben. `impuesto` se ha llevado el 200, y `suma`, que llega más tarde, lee el 300 que ha caído encima. Salen 342.',
          'Con 200 tenían que ser 242, y con 300, 300 más 63 de impuesto, 363. El 342 no es el resultado de ninguno de los dos, y no hay ninguna línea del programa que esté mal.',
        ],
      },
      {
        titulo: 'Quien lee no la pide',
        parrafos: [
          'Solo hace falta para escribir, y se escribe una vez. Con la bandera arriba el valor ya no va a cambiar, así que pueden leerlo mil hilos a la vez sin ponerse de acuerdo.',
        ],
      },
    ],
  },

  'hilo-impuesto': {
    apartados: [
      {
        parrafos: [
          'Hace los dos papeles. Espera a `base`, como [`suma`](hilo-suma), y después da un valor, como [`base`](hilo-base). Multiplica 200 por 21, que son 4200, divide entre 100 y le salen 42.',
        ],
      },
      {
        titulo: 'Quién ha dicho que vaya antes que la suma',
        parrafos: [
          'Nadie. En el programa no pone en qué orden van. `suma` necesita algo que hace `impuesto`, y [con eso basta para que lo espere](caso:suma-la-primera). Si mañana hay que restar un descuento, se escribe otro hilo que lea lo que necesite, y su sitio en el orden sale solo.',
        ],
      },
      {
        titulo: 'Lo que no puede ir a la vez',
        parrafos: [
          '`impuesto` no empieza su cuenta hasta que acaba `base`, y `suma` no empieza la suya hasta que acaba `impuesto`. Son tres eslabones, y ni con mil procesadores se tardaría menos que haciéndolos uno detrás de otro. Un descuento calculado con `base` sí podría hacerse a la vez que el impuesto, porque ninguno de los dos necesita al otro.',
        ],
      },
      {
        titulo: 'Si se cae el de en medio',
        parrafos: [
          'Los dos valores que tenía que juntar `suma` ya no llegarán. Aunque `base` esté y se vea, `suma` se queda [esperando un impuesto que no va a dar nadie](caso:la-bandera-antes), y detrás de ella, el programa principal.',
        ],
      },
    ],
  },

  'variable-impuesto': {
    apartados: [
      {
        parrafos: [
          'Como `base`, con su hueco, su bandera y su turno. Lo que guarda es un resultado de en medio. A quien pidió la cuenta le interesa el 242, y este 42 solo hacía falta para llegar a él.',
        ],
      },
      {
        titulo: 'Hasta cuándo dura el 42',
        parrafos: [
          '`suma` lo ha leído y no lo va a leer nadie más. El 42 sigue ahí de todas formas, porque la variable no sabe cuántos quedan por venir. Se conserva mientras haya algún hilo que pueda llegar hasta ella. En Python eso termina cuando `cuenta` devuelve el resultado y ya no queda nada que apunte a la variable.',
          'Con un número no importa. Si por aquí pasara una imagen de 50 MB, y otra, y otra, conviene no guardar la variable en una lista que no se vacía nunca.',
        ],
      },
      {
        titulo: 'Y no se puede aprovechar',
        parrafos: [
          'Para otra cuenta hace falta otra variable. Una corriente se podría vaciar y volver a usar, pero entonces alguien que llegara tarde leería lo de la cuenta siguiente creyendo que es lo de esta.',
        ],
      },
    ],
  },

  'variable-total': {
    apartados: [
      {
        parrafos: [
          'La última en llenarse. [`suma`](hilo-suma) deja en ella el 242, y es lo que quería quien pidió la cuenta.',
        ],
      },
      {
        titulo: 'Entregarla vacía',
        parrafos: [
          'La función del capítulo acaba con `return total.lee()`, así que quien la llama espera a que esté todo hecho. Podría acabar con `return total`, y entonces devolvería la variable al momento, vacía todavía. Quien la recibe puede seguir con otra cosa, meterla en una lista o pasársela a otra función. Solo se para el que quiera leerla, y si para entonces ya está, ni ese.',
          'Es como un resguardo. Te lo dan antes de que lo tuyo esté listo, y con él puedes recogerlo cuando te haga falta. En muchos lenguajes se llama futuro o promesa.',
        ],
      },
      {
        titulo: 'Lo que hay que saber para fiarse',
        parrafos: [
          'Que alguien la va a llenar. Una variable vacía a la que todavía le falta un rato y una que no se va a llenar nunca, porque [quien tenía que hacerlo ha fallado](caso:base-falla), se ven igual desde fuera.',
        ],
      },
    ],
  },

  principal: {
    apartados: [
      {
        parrafos: [
          'Arranca los tres hilos, lee `total` y lo imprime. Es un lector como los demás, y [también se para](caso:suma-la-primera) si llega antes que el valor, que es lo normal.',
        ],
      },
      {
        titulo: 'Espera al dato',
        parrafos: [
          'Lo habitual cuando se usan hilos es esperar a que terminen, con `join`, y luego leer lo que hayan dejado. Aquí se espera al valor. Si `suma` siguiera trabajando después de darlo, al programa principal no le importaría.',
        ],
      },
      {
        titulo: 'Si salía a cuenta',
        parrafos: [
          'Para sumar 200 y 42, no. Crear un hilo costaba unos cien microsegundos en las medidas del capítulo de los hilos, que a 3 GHz son 300 000 ciclos, y una suma es uno. Se gana cuando cada parte tarda por su cuenta. Si `base` y un descuento vinieran de dos servidores que tardan 80 ms cada uno, pedidos a la vez llegarían en 80 y no en 160.',
        ],
      },
      {
        titulo: 'Las dos cosas que puede hacer',
        parrafos: [
          'Imprimir 242 o quedarse esperando. No puede imprimir 0, ni 342, ni una cosa el lunes y otra el martes. Y si se queda esperando [porque dos cuentas se necesitan la una a la otra](caso:se-esperan), se quedará así siempre, arranquen como arranquen.',
        ],
      },
    ],
  },
};
