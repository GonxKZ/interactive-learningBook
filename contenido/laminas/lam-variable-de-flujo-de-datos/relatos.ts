/**
 * Lo que se lee de cada pieza, en el orden en que se explica. El programa es el del capítulo: `base` vale 200, el impuesto
 * es el 21 %, que son 42, y la suma da 242. Lo que se cuenta que pasa en cada caso se ha provocado en Python.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  vanroy: '09-2009-van-roy-programming-paradigms-for-dummies',
  avisar: '03-libro-2023-ostep-30-threads-cv',
  bloqueos: '03-libro-2023-ostep-32-threads-bugs',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  variable: {
    apartados: [
      {
        parrafos: [
          'Nace vacía, recibe un valor una sola vez y ya no cambia, y quien intenta leerla antes de tiempo se queda esperando a que lo tenga.{vanroy §6.2, pp. 37 y 38} En el programa hay tres, `base`, `impuesto` y `total`. Como por dentro son iguales, la única que se desmonta aquí es `base`.',
          'Una variable corriente siempre tiene algo dentro y cualquiera puede cambiarlo, así que cuando dos hilos usan la misma, lo que lee uno depende de cuánto haya corrido el otro. De `base` solo se puede leer un 200, sea ahora o dentro de una hora, y por eso da igual quién llegue antes.',
        ],
      },
      {
        titulo: 'Seis órdenes y un solo resultado',
        parrafos: [
          'Tres hilos se pueden arrancar en seis órdenes. Cuando `suma` va la primera [tiene que pararse dos veces](caso:suma-la-primera), y cuando arranca detrás de las otras dos, si han ido en su orden, [no espera nadie](caso:suma-la-ultima). Los demás quedan entre uno y otro, y en los seis sale 242. A que todos los órdenes den lo mismo Van Roy lo llama confluencia.{vanroy §6.2, p. 37}',
        ],
      },
      {
        titulo: 'De qué está hecha',
        parrafos: [
          'Tiene [un hueco](hueco) para el valor, [una bandera](aviso) que dice si ya está y [un turno](turno) para que solo pueda dárselo uno, y en la clase de Python son un atributo, un `Event` y un `Lock`. En el lenguaje de los ejemplos de Van Roy no hay que montar nada, porque estas variables vienen hechas, con tres operaciones: crear una, darle valor y esperar a que lo tenga.{vanroy §6.2, p. 38}',
        ],
      },
    ],
  },

  hueco: {
    apartados: [
      {
        parrafos: [
          'Aquí va a estar el 200. Hasta que alguien lo deje no hay nada, y tiene que notarse que no hay nada, porque lo primero que a uno se le ocurre poner en un hueco vacío es un 0.',
        ],
      },
      {
        titulo: 'Un 0 parece una respuesta',
        parrafos: [
          'Pon [un 0 en cada hueco y que nadie espere](caso:con-un-cero). `suma` llega la primera, lee 0 y 0, y deja un 0 en `total`, y el programa lo imprime y acaba sin protestar. Si ese día hubiera arrancado antes `base`, y detrás `impuesto`, habría impreso 242.',
          'Habría sido mucho mejor un error. Nadie mira dos veces una cuenta que ha terminado bien, y esta puede pasarse semanas dando 242 antes de dar el primer 0.',
        ],
      },
      {
        titulo: 'Cómo se escribe que no hay nada',
        parrafos: [
          'Con algo que no se pueda confundir con un dato. En la clase del capítulo el atributo `valor` ni siquiera existe hasta que alguien llama a `da`, y leerlo antes es un error. También se puede empezar con `None`, siempre que se esté seguro de que nunca hará falta dar un `None` como valor.',
        ],
      },
      {
        titulo: 'Quien lo ha leído puede fiarse',
        parrafos: [
          'Como nadie vuelve a escribir aquí, no hace falta guardarse una copia por si el 200 cambia a mitad de la cuenta. De que [un segundo valor](caso:dos-valores) no entre se encarga [el turno](turno), y de que nadie mire antes de tiempo, [la bandera](aviso).',
        ],
      },
    ],
  },

  'hilo-suma': {
    apartados: [
      {
        parrafos: [
          'Necesita `base` e `impuesto`, los pide por ese orden y deja la suma en `total`. De los tres es quien peor lo tiene si llega pronto, porque en su primera línea [no hay nada que leer](caso:suma-la-primera) y ahí se queda.',
        ],
      },
      {
        titulo: 'Parado a mitad de una línea',
        parrafos: [
          'El sistema lo quita de entre los que pueden usar el procesador y pone a otro, pero sus variables y todo lo que llevaba hecho siguen en su pila. Cuando despierta continúa donde estaba, y para su código es como si aquella lectura hubiera tardado mucho.',
          'Con el 200 en la mano pasa a la línea siguiente y pide el impuesto, y si tampoco está se para otra vez. Pedirlos al revés no cambiaría nada, ya que para sumar le hacen falta los dos.',
        ],
      },
      {
        titulo: 'Lo que gasta mientras espera',
        parrafos: [
          'Procesador, nada, pero memoria sí. En las medidas del capítulo de los hilos, uno dormido ocupaba unos 10 KiB de su pila y el núcleo del sistema guardaba otros 26 de él. Con mil hilos esperando son unos 35 MiB, y con cien mil, más de 3 GiB que no hacen nada, y por eso hay lenguajes con hilos mucho más ligeros.',
        ],
      },
      {
        titulo: 'Cuando llega después de todos',
        parrafos: [
          'Ni se entera de que podía haber esperado. Encuentra las dos banderas arriba, [coge los dos valores y suma](caso:suma-la-ultima), y lo hace con el mismo programa, sin un `if` para cada situación.',
        ],
      },
    ],
  },

  espera: {
    apartados: [
      {
        parrafos: [
          'De cada hilo parado sale un cordel hasta la bandera a la que espera. En la memoria está apuntado al revés, porque es cada bandera la que lleva una lista con los hilos a los que tiene que despertar cuando suba.{avisar p. 2}',
          'En el papel hay tres cordeles. `impuesto` y `suma` esperan a `base`, y el programa principal, a `total`, así que los dos primeros [se sueltan a la vez](caso:suma-la-primera) y el tercero, cuando todo lo demás ha terminado.',
        ],
      },
      {
        titulo: 'Un cordel que vuelve al principio',
        parrafos: [
          'Cambia la cuenta. El impuesto se saca de `base`, como siempre, y ahora `base` se saca del impuesto, de modo que [`base` espera a `impuesto` e `impuesto` espera a `base`](caso:se-esperan). Cada uno tendría que subir la bandera que necesita el otro, y para eso tendría que haber pasado de una línea en la que está parado.',
          'Se llama espera circular, y es una de las cuatro condiciones que tienen que darse para que unos hilos se bloqueen entre sí.{bloqueos p. 7} No sale ningún error. El programa se queda quieto, sin gastar procesador, y los hilos que esperaban a esos dos se quedan quietos detrás.',
        ],
      },
      {
        titulo: 'Aquí el bloqueo no depende de la suerte',
        parrafos: [
          'Con cerrojos, dos hilos pueden estar meses cruzándose sin problema y bloquearse el día en que cada uno coge uno y pide el otro a la vez. Dos cuentas que se necesitan la una a la otra se paran siempre, arranquen en el orden que arranquen, y te enteras la primera vez que ejecutas el programa.',
        ],
      },
    ],
  },

  aviso: {
    apartados: [
      {
        parrafos: [
          'Dice si en [el hueco](hueco) ya hay algo. Empieza bajada, sube una vez y no vuelve a bajar, y en Python es un `Event`, con `wait` para esperar a que suba y `set` para subirla.',
        ],
      },
      {
        titulo: 'Mirar, o que te avisen',
        parrafos: [
          'Sin ella habría que [mirar el hueco una y otra vez](caso:mirar-sin-parar), y eso funciona casi siempre, pero gasta un procesador en no hacer nada.{avisar pp. 1 y 2} A 3 GHz, una décima de segundo mirando son 300 millones de ciclos, y puede que ese procesador sea justo el que necesita `base` para acabar. Con la bandera, el que espera se duerme y es el sistema quien lo despierta.',
        ],
      },
      {
        titulo: 'El valor antes que la bandera',
        parrafos: [
          'Suponte que se hace [al revés](caso:la-bandera-antes). Durante un momento la bandera dice que sí y el hueco está vacío, y entonces `impuesto`, que despierta enseguida, no encuentra nada y falla. `suma` tarda un poco más y ve el 200 como si todo fuera bien. Otro día será `impuesto` el que tarde, y ese día el programa funcionará.',
          'En C++ no basta con escribirlo en el orden bueno, porque el compilador y el procesador pueden cambiar de orden dos escrituras y hay que pedirles que no lo hagan. En Python ya se encarga el `Event`.',
        ],
      },
      {
        titulo: 'Para uno o para mil',
        parrafos: [
          'Cuando sube despierta a todos los que haya, y quien llegue después la ve arriba y no se para. Con una variable de condición no se puede estar tan tranquilo, porque entre el aviso y el momento en que el hilo despierta puede haber dejado de ser verdad lo que se avisaba, y hay que volver a mirar.{avisar p. 9} Lo que dice esta bandera, una vez arriba, es verdad para siempre.',
        ],
      },
    ],
  },

  'hilo-base': {
    apartados: [
      {
        parrafos: [
          'Es el único que no espera a nadie. Tiene el 200, lo deja en el hueco, sube la bandera y se acaba, sin saber si lo va a leer alguien, ni cuántos, ni si ya están esperando. [A veces no hay nadie](caso:suma-la-ultima), y él hace exactamente lo mismo.',
        ],
      },
      {
        titulo: 'El archivo que no estaba',
        parrafos: [
          'Ese 200 podría venir de un archivo, y [el archivo no estar](caso:base-falla). Entonces el hilo se acaba con un error antes de subir la bandera, y los que la esperaban seguirán ahí para siempre. En la pantalla saldrá, como mucho, el error de `base`, y nada dirá que hay otros tres parados por su culpa. Es fácil que se escape, porque las pruebas se hacen con el archivo en su sitio.',
          'Se arregla dando también los errores. Se deja el error en el hueco y se sube la bandera, y los que esperaban despiertan, ven que no es un número y lo pasan en lugar de su resultado, hasta que llega a quien pidió la cuenta. Las promesas de JavaScript funcionan así, y pueden acabar con un valor o con un error.',
        ],
      },
      {
        titulo: 'Otro que también quiere dar el valor',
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
          'Hay una ficha por variable, y quien va a dar el valor la coge antes, de modo que mientras la tiene no puede darlo otro. En Python es un `Lock`.',
        ],
      },
      {
        titulo: 'Dos pasos que tienen que ir juntos',
        parrafos: [
          'Dar un valor es mirar si la bandera está abajo y, si lo está, escribir, y [con la ficha](caso:dos-valores) no se cuela nadie entre una cosa y la otra. En el dibujo es el programa principal quien llega con un 300. Coge la ficha cuando `base` ya la ha devuelto, ve la bandera arriba y recibe un error que dice «ya valía 200», sin haber tocado el hueco.',
          'Un segundo 200 también sería un error. `da` no mira si el valor es el mismo, solo si ya había uno.',
        ],
      },
      {
        titulo: 'Los mismos hilos, sin la ficha',
        parrafos: [
          '[Los dos miran antes de que escriba ninguno](caso:sin-el-turno), ven la bandera abajo y los dos escriben. `impuesto` se ha llevado el 200, y `suma`, que llega más tarde, lee el 300 que ha caído encima, así que salen 342.',
          'Con 200 tenían que ser 242, y con 300, 300 más 63 de impuesto, 363. El 342 no es el resultado de ninguno de los dos, y por más que se lea el programa no se encuentra una línea que esté mal.',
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
          'Hace los dos papeles, porque primero espera a `base`, como [`suma`](hilo-suma), y después da un valor, como [`base`](hilo-base). Multiplica 200 por 21, que son 4200, divide entre 100 y le salen 42.',
        ],
      },
      {
        titulo: 'El orden sale solo',
        parrafos: [
          'En ninguna línea del programa pone que el impuesto vaya antes que la suma. `suma` necesita algo que hace `impuesto`, y [con eso basta para que lo espere](caso:suma-la-primera). Si mañana hay que restar un descuento, se escribe otro hilo que lea lo que necesite, y él mismo se pone en su sitio.',
        ],
      },
      {
        titulo: 'Tres eslabones, y ninguno se adelanta',
        parrafos: [
          '`impuesto` no empieza su cuenta hasta que acaba `base`, y `suma` no empieza la suya hasta que acaba `impuesto`, así que ni con mil procesadores se tardaría menos que haciendo las tres seguidas. Un descuento calculado con `base` sí podría hacerse a la vez que el impuesto, porque ninguno de los dos necesita al otro.',
        ],
      },
      {
        titulo: 'La cuenta que se rompe por el medio',
        parrafos: [
          'Cuando es `impuesto` quien falla, `suma` ya tiene el 200 y no le sirve de nada. Se queda [esperando un impuesto que no va a dar nadie](caso:la-bandera-antes), y detrás de ella, el programa principal.',
        ],
      },
    ],
  },

  'variable-impuesto': {
    apartados: [
      {
        parrafos: [
          'Tiene su hueco, su bandera y su turno, como `base`, pero lo que guarda es un resultado de en medio. A quien pidió la cuenta le interesa el 242, y este 42 solo hacía falta para llegar a él.',
        ],
      },
      {
        titulo: 'Hasta cuándo dura el 42',
        parrafos: [
          '`suma` lo ha leído y no lo va a leer nadie más, y aun así el 42 sigue ahí, porque la variable no sabe cuántos quedan por venir. Se conserva mientras algún hilo pueda llegar hasta ella, y en Python eso termina cuando `cuenta` devuelve el resultado y ya no queda nada que apunte a la variable.',
          'Con un número no importa. Si por aquí pasaran imágenes de 50 MB, una detrás de otra, convendría no ir guardando las variables en una lista que no se vacía nunca.',
        ],
      },
      {
        titulo: 'Un solo uso',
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
          'Es la última en llenarse. [`suma`](hilo-suma) deja en ella el 242, que es lo que quería quien pidió la cuenta.',
        ],
      },
      {
        titulo: 'Entregarla vacía',
        parrafos: [
          'La función del capítulo acaba con `return total.lee()`, así que quien la llama espera a que esté todo hecho. Si acabara con `return total`, devolvería la variable al momento, vacía todavía, y quien la recibe podría seguir con otra cosa, meterla en una lista o pasársela a otra función. Solo se para el que quiera leerla, y si para entonces ya está, ni ese.',
          'Es como un resguardo, que te lo dan antes de que lo tuyo esté listo y con él puedes recogerlo cuando te haga falta. En muchos lenguajes se llama futuro o promesa.',
        ],
      },
      {
        titulo: 'Vacía por ahora, o vacía para siempre',
        parrafos: [
          'Quien tiene el resguardo se fía de que alguien la va a llenar. Una variable a la que todavía le falta un rato y otra que no se va a llenar nunca, porque [quien tenía que hacerlo ha fallado](caso:base-falla), se ven igual desde fuera.',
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
          'Cuando se usan hilos, lo habitual es esperar a que terminen, con `join`, y leer después lo que hayan dejado. Este programa espera al valor, y si `suma` siguiera trabajando después de darlo, no le importaría.',
        ],
      },
      {
        titulo: 'Tres hilos para una suma',
        parrafos: [
          'Para sumar 200 y 42 no salía a cuenta. En el capítulo de los hilos, crear uno costaba unos cien microsegundos con el portátil a 1,4 GHz, que son 140 000 ciclos, y una suma es uno. Se gana cuando cada parte tarda por su cuenta. Si `base` y un descuento vinieran de dos servidores que tardan 80 ms cada uno, pedidos a la vez llegarían en 80 y no en 160.',
        ],
      },
      {
        titulo: 'O 242, o nada',
        parrafos: [
          'Este programa puede imprimir 242 o quedarse esperando, pero nunca un 0, ni un 342, ni una cosa el lunes y otra el martes. Y cuando se queda esperando [porque dos cuentas se necesitan la una a la otra](caso:se-esperan), se queda así siempre, arranquen como arranquen.',
        ],
      },
    ],
  },
};
