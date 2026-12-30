/**
 * Lo que se lee de cada pieza, en el orden en que se explica. Los dos grafos son los del capítulo, `cuadrado(3 + 4)` y
 * `primero(2 * 8, 1 / 0)`. Las veces que se suma y se multiplica en cada caso las cuenta la prueba de la lámina, que hace
 * los cálculos de verdad, y las que se dan aquí de más salen del programa `grafo.py` del capítulo.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  libro: '09-1987-peyton-jones-implementation-of-functional-programming-languages',
  stg: '09-1992-peyton-jones-spineless-tagless-g-machine',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  'quien-pide': {
    apartados: [
      {
        parrafos: [
          'En casi todos los lenguajes, una línea se ejecuta cuando le toca, sirva o no para algo. En uno perezoso, escribir `cuadrado(3 + 4)` deja en la memoria los dos nodos de la izquierda y nada más, y así se pueden quedar para siempre si nadie quiere saber cuánto vale.',
          'Lo que pone las cosas en marcha es un `print`, que no puede escribir un número mientras no lo tenga y por eso pide el valor de [la raíz](raiz).{libro §11.2.1, p. 196} [Pídelo](caso:tres-pasos) y mira cómo se llega al 49 con una suma y un producto. Después [no lo pidas](caso:nadie-la-pide), y verás en qué acaban las dos cuentas cuando termina la función que las había guardado.',
        ],
      },
      {
        titulo: 'Cada escalón espera al de más abajo',
        parrafos: [
          'Un cuadrado es una multiplicación, que necesita dos números, y al ir a por el primero se encuentra con una suma. Entonces se apunta en un escalón de la pila y espera a la suma, que al acabar le entrega el 7 para que siga por donde iba. Así funcionan también las llamadas a funciones de cualquier lenguaje.',
          'La pila crece un escalón por cada cuenta que está esperando a otra. [Con cuatro sumas en fila](caso:cuatro-que-esperan) son tres, porque la primera ya se puede hacer, y con cien mil serían casi cien mil. De antemano no hay manera de saber hasta dónde va a llegar,{libro §11.6, p. 203} así que el lenguaje le reserva un sitio y, si se llena, el programa acaba con un error. A [una suma que se necesita a sí misma](caso:se-necesita-a-si-misma) no le basta ninguno.',
        ],
      },
      {
        titulo: 'Nadie va adelantando trabajo',
        parrafos: [
          'Un programa perezoso puede preparar en un momento una cuenta enorme y quedarse parado un minuto en la línea que escribe el resultado, porque las cuentas se hacen cuando alguien las pide, y ese alguien espera.',
        ],
      },
      {
        titulo: 'Una lista se pide por partes',
        parrafos: [
          'Si lo que sale es un número, el `print` lo escribe y ha terminado. Si es una lista, pide el primer elemento, lo escribe, y luego pide el resto y vuelve a empezar.{libro §11.2.1, p. 196} Gracias a eso puede ir enseñando [una lista que no se acaba nunca](caso:lista-de-unos), siempre que alguien lo pare cuando haya visto bastante.',
        ],
      },
    ],
  },

  raiz: {
    apartados: [
      {
        parrafos: [
          'La raíz es el nodo cuyo valor ha pedido alguien, y los demás están en el dibujo porque hacen falta para calcularlo. Este empieza siendo una llamada a `cuadrado`, luego es [una multiplicación](multiplicacion) y al final un 49. En la mesa se dejan las tres fichas, una delante de otra, para que puedas ver por dónde ha pasado, pero en la memoria cada una ha borrado a la anterior.',
        ],
      },
      {
        titulo: 'Qué hay en un nodo',
        parrafos: [
          'Un trozo pequeño de memoria, con algo que dice de qué clase es y unos cuantos campos detrás.{libro §10.3, p. 187} En la versión en C que viene después en el capítulo son 24 bytes. Mientras es una cuenta, los campos llevan las direcciones de los nodos que necesita, y cuando ya es un valor, el número se pone en el sitio de esas direcciones, que han dejado de hacer falta.',
        ],
      },
      {
        titulo: 'El resultado se deja donde lo van a buscar',
        parrafos: [
          'Un nodo no sabe quién lo señala, y pueden ser muchos. Si el 49 se guardara en otra parte habría que encontrar a todos los que tienen esta dirección para darles la nueva, mientras que escribiéndolo aquí nadie tiene que enterarse. Quien llegue antes de tiempo se encuentra la cuenta, y quien llegue después, el número.{libro §12.1.2, p. 209}',
        ],
      },
      {
        titulo: 'Se empieza por fuera',
        parrafos: [
          'Lo primero que se hace es aplicar `cuadrado`, aunque su argumento siga siendo una suma. [Con un cuadrado dentro de otro](caso:cuadrado-de-cuadrado) se nota más, porque se aplica el de fuera, después el de dentro, y a la suma no se llega hasta que una multiplicación la pide. En C y en Python se va al revés, [del argumento hacia la función](caso:por-valor). Con esta cuenta sale lo mismo y en los mismos pasos, y la ventaja de empezar por fuera está en las funciones que no llegan a usar su argumento, porque nadie habrá perdido el tiempo en él.{libro §11.1.3, p. 195}',
          'Cada cuadrado que se ponga encima son dos pasos más, uno para aplicarlo y otro para multiplicar, y con cinco se llega a 11. Si en vez de señalar el argumento se copiara, habría que hacer dos veces todo lo que hay dentro. Un cuadrado solo serían 4 pasos, dos serían 10, y los cinco, 94.',
        ],
      },
    ],
  },

  multiplicacion: {
    apartados: [
      {
        parrafos: [
          '`cuadrado` está definida como `x * x`. Aplicarla consiste en escribir eso en el sitio de la llamada, poniendo en cada `x` una flecha al argumento, y es lo primero que ocurre cuando [alguien pide el valor](caso:tres-pasos). Todavía no se ha calculado nada. La función se queda como estaba, porque lo que se escribe es una copia de su cuerpo, y cada llamada tendrá la suya.{libro §12.1.3, p. 209}',
        ],
      },
      {
        titulo: 'Con ella ya no se puede esperar más',
        parrafos: [
          'A `cuadrado` le daba igual lo que le llegara, y a la multiplicación no, porque con una suma sin hacer no se puede multiplicar. Va a ver qué hay al final de [su primera flecha](flecha-izquierda), se encuentra con que no es un número y se queda en la pila hasta que lo sea. Lo que en un programa perezoso obliga a calcular son las operaciones como esta, junto con el `print` del principio.',
          'Necesita los dos números siempre.{libro §11.4, p. 200} Aunque del primero saliera un 0 y el resultado ya se supiera, el programa del capítulo va también a por el segundo, y ahí la pereza no ahorra nada.',
        ],
      },
      {
        titulo: 'Aquí se decide si habrá una suma o dos',
        parrafos: [
          'Depende de con qué se rellenen las `x`. Con dos flechas al mismo nodo hay una sola suma, mientras que [copiando el argumento en cada hueco](caso:copiada) hay dos, y habrá que hacer las dos aunque digan lo mismo. El resultado es igual de correcto. Lo único que cambia es cuánto se trabaja, y por eso un fallo así puede pasar mucho tiempo sin que nadie lo vea.',
        ],
      },
    ],
  },

  'flecha-izquierda': {
    apartados: [
      {
        parrafos: [
          'Una flecha es una dirección, 8 bytes que dicen en qué parte de la memoria está [la suma](suma). Da igual lo que haya al final, y si el argumento fuera una cuenta de un millón de nodos, aplicar la función costaría lo mismo que ahora.',
        ],
      },
      {
        titulo: 'La idea de no copiar',
        parrafos: [
          'Copiar el argumento gasta memoria en tener la misma cosa dos veces y, lo que es peor, copia también el trabajo que quedaba por hacer. Poner una flecha en su lugar es una idea de la tesis de C. P. Wadsworth, de 1971, y según Peyton Jones es la que convirtió esta manera de calcular en algo que se puede usar.{libro §12.1.1, p. 208}',
        ],
      },
      {
        titulo: 'El trabajo lo hace quien llega primero',
        parrafos: [
          'Al multiplicar se sigue antes esta flecha que la otra, y como en el nodo hay una suma sin hacer, toca hacerla. Cuando se siga la segunda ya no habrá que esperar. Leer una variable puede costar entonces mucho o casi nada, según si alguien la había leído antes, y mirando solo la línea que la usa no hay forma de saberlo.',
        ],
      },
      {
        titulo: 'Con señalar no basta',
        parrafos: [
          '[Usa el 7 sin apuntarlo en el nodo](caso:sin-escribirlo) y verás que sigue habiendo una sola suma, y que aun así se hace dos veces. Es lo que ocurría en ALGOL 60, donde la función tenía la dirección de la cuenta y la rehacía entera cada vez que aparecía el parámetro.{stg p. 11} Lo que falta para no repetir el trabajo es [escribir el resultado](siete) donde lo vayan a encontrar.',
        ],
      },
    ],
  },

  'flecha-derecha': {
    apartados: [
      {
        parrafos: [
          'Lleva la misma dirección que [la otra](flecha-izquierda), y con eso el dibujo ha dejado de ser un árbol. En un árbol, a cada nodo le llega una flecha como mucho, y a esta suma le llegan dos.{libro §10.2, p. 187} Cuando le toca el turno [encuentra un 7 ya puesto](caso:tres-pasos), así que solo cuesta leerlo.',
        ],
      },
      {
        titulo: 'Dos cuentas iguales siguen siendo dos',
        parrafos: [
          'La suma se hace una vez porque hay un solo nodo, y no porque las dos `x` digan lo mismo. Nadie va comparando nodos para ver si alguno está repetido. Si en lugar de `cuadrado(3 + 4)` se escribe `(3 + 4) * (3 + 4)`, hay dos sumas en el programa y dos nodos en la memoria, y se suma dos veces, igual que [cuando se copia el argumento](caso:copiada).',
        ],
      },
      {
        titulo: 'Hasta su propio nodo',
        parrafos: [
          'Una flecha puede ir a cualquier sitio, y también volver al nodo del que sale. [Haz un nodo con un 1 y una flecha que vuelva a él](caso:lista-de-unos). Si el 1 es el primer elemento de una lista y la flecha lleva al resto, lo que tienes es una lista en la que todos los elementos son 1 y que no se termina. Se le pueden pedir tres o un millón, y sigue ocupando lo que ocupa un nodo.',
          'El problema llega al liberarla. Una manera sencilla de saber si un nodo sobra es contar cuántas flechas le llegan, y a este siempre le llega la suya, de modo que contando parece que está en uso aunque ya no lo quiera nadie.{libro §12.5, p. 219}',
        ],
      },
    ],
  },

  suma: {
    apartados: [
      {
        parrafos: [
          'En este nodo pone qué hay que sumar y dónde están los dos números, y nadie lo ha hecho todavía. A una cuenta guardada así se la llama *thunk*. Se puede pasar a una función, meter en una lista o tener en dos sitios a la vez, y a quien la recibe le da igual que sea esto o [un 7](siete), salvo porque la primera vez que la use tardará más.',
        ],
      },
      {
        titulo: 'Dejarla para luego cuesta más que hacerla',
        parrafos: [
          'Un procesador suma 3 y 4 con una instrucción. Para dejarlo pendiente hay que pedir memoria, escribir en ella la operación y las dos direcciones, y más tarde volver a leerlo todo y acabar sumando igual. Con cuentas tan pequeñas se sale perdiendo, y Peyton Jones, que es partidario de la pereza, admite que se paga en velocidad.{libro §11.1.2, p. 194} Por eso los compiladores buscan qué argumentos se van a usar seguro, para calcularlos antes de llamar y no crear el nodo.{stg p. 8}',
        ],
      },
      {
        titulo: 'Lo que guarda mientras espera',
        parrafos: [
          'Un nodo pendiente no deja que se libere nada de lo que va a necesitar. Aquí son un 3 y un 4, pero si un bucle va sumando números a un total y nadie mira el total, [cada vuelta deja una suma que guarda la anterior](caso:cuatro-que-esperan). No sobra ninguna, porque para saber la última hacen falta todas, y el día que alguien la pide hay que ir bajando hasta la primera.',
        ],
      },
      {
        titulo: 'Si para sumar hace falta el resultado',
        parrafos: [
          'En un lenguaje perezoso se puede escribir `a = 1 + a`, y lo que sale es [un nodo cuya flecha vuelve a él](caso:se-necesita-a-si-misma). Para sumar hay que saber cuánto vale `a`, que es justo lo que se estaba calculando, y la pila se llena sin haber hecho ninguna suma.',
          'Se puede detectar con una marca. Al empezar una cuenta se escribe en su nodo que ya se está en ello, y si alguien vuelve a entrar antes de que acabe es que se necesita a sí misma, y se puede dar un error que lo explique en vez de llenar la pila.{stg p. 59}',
        ],
      },
    ],
  },

  siete: {
    apartados: [
      {
        parrafos: [
          'Sigue siendo el nodo de la suma, en la misma dirección, con un número donde estaba la cuenta. No ha habido que avisar a nadie. La multiplicación, que lo estaba esperando, recoge el 7 y continúa, y [el segundo `x`](flecha-derecha) lo encuentra hecho cuando llega.{libro §12.1.2, p. 209} [Quita solo esto](caso:sin-escribirlo) y volverás a sumar una vez por cada `x`.',
        ],
      },
      {
        titulo: 'Por qué vale para siempre',
        parrafos: [
          'Porque 3 + 4 va a seguir siendo 7. Si la cuenta leyera una variable que otra parte del programa cambia, lo que diera dependería del momento en que se hizo, y esa es una de las razones por las que los lenguajes en los que las variables cambian casi nunca trabajan así.{libro §11.1, p. 193}',
        ],
      },
      {
        titulo: 'Lo que tenía la suma ya se puede liberar',
        parrafos: [
          'Con el 7 escrito dejan de hacer falta el 3, el 4 y la propia suma. Si la cuenta hubiera sido la longitud de una lista de un millón de números, al escribir el resultado se soltaría la lista entera, y el recolector podría llevársela si no la usa nadie más.{libro §12.1.2, p. 209} En [la fila de cuatro sumas](caso:cuatro-que-esperan), cada número que se escribe hace que sobre el nodo de antes.',
          'El 7 cabe donde estaba la suma. Un valor más grande que la cuenta no cabría, y entonces en el nodo se escribe [dónde está](indireccion).{stg p. 12}',
        ],
      },
      {
        titulo: 'Si llegan dos hilos a la vez',
        parrafos: [
          'El segundo encuentra la suma sin hacer, porque el primero todavía no ha terminado, y se puede poner a hacerla él también. Nada se estropea, ya que a los dos les sale 7, pero se trabaja el doble. Con la marca de que alguien está en ello, el segundo se queda en una cola del propio nodo y sigue cuando aparece el número.{stg p. 13}',
        ],
      },
      {
        titulo: 'Guardarlo también puede salir caro',
        parrafos: [
          'Un resultado no se puede liberar mientras quede una flecha que lleve a él, aunque sea enorme. Peyton Jones pone el ejemplo de una función que da todas las listas que salen de otra quitándole elementos. Con veinte números, usa dos veces las que salen de los diecinueve últimos, y entre un uso y otro tiene guardadas más de medio millón de listas. Si se escribe para que las calcule dos veces tarda más, pero la memoria que necesita ya no crece.{libro §23.4.2, p. 405}',
        ],
      },
    ],
  },

  primero: {
    apartados: [
      {
        parrafos: [
          '`primero(x, y)` da su primer argumento tal como le ha llegado, y el segundo ni lo mira. [Pide su valor](caso:por-la-indireccion) y sigue a los dos, que entran sin calcular. Uno se hará cuando haya que imprimirlo, y el otro se quedará sin hacer.',
        ],
      },
      {
        titulo: 'No tiene nada suyo que escribir',
        parrafos: [
          'Aplicar `cuadrado` daba una multiplicación recién escrita, que no tenía nadie más, y se podía poner en la raíz sin pensarlo. Lo que da `primero` es [una cuenta que ya tenía su nodo](cuenta) antes de empezar, y puede que la esté usando otro.{libro §12.4.2, p. 215} Lo mismo le pasa a un `if`, que da una de sus dos ramas, y a la función que da el primer elemento de una lista.{libro §12.4.2, p. 216}',
        ],
      },
      {
        titulo: 'Qué se deja entonces en la raíz',
        parrafos: [
          'Se puede dejar [la dirección de la cuenta](caso:por-la-indireccion), se puede [copiar la cuenta](caso:la-cuenta-copiada) y se puede [hacer la cuenta antes y copiar el número](caso:primero-se-calcula). Copiándola sin hacer, si la usa alguien más habrá que multiplicar dos veces. Las otras dos multiplican una, y lo que las distingue es si en la raíz queda un salto o un 16.',
        ],
      },
      {
        titulo: 'En la pila no la verás esperar',
        parrafos: [
          '`cuadrado` acaba en una multiplicación, que tiene que volver a por su número y ocupa un escalón mientras tanto. `primero` ha terminado en cuanto dice cuál de los dos argumentos es, y a partir de ahí quien espera a la cuenta es el `print`. [Si se calcula todo antes de entrar](caso:por-valor) sí aparece en la pila, porque la llamada no puede empezar hasta que estén los dos.',
        ],
      },
    ],
  },

  indireccion: {
    apartados: [
      {
        parrafos: [
          'Es un nodo con un solo campo, la dirección de otro.{libro §12.4.1, p. 214} Dice que la raíz vale lo que valga [esa cuenta](cuenta), y quien venga a buscar el valor tiene que dar un salto más para encontrarlo.',
        ],
      },
      {
        titulo: 'Con una copia habría dos trabajos',
        parrafos: [
          'Si en la raíz se copiara la multiplicación, habría una aquí y otra en su sitio, y de lo que se calculara en una no se enteraría la otra. [Cópiala cuando la necesita también `y + 1`](caso:la-cuenta-copiada) y el marcador llegará a dos productos. Con la indirección sigue habiendo un nodo solo, y el 16 que deje quien llegue primero le sirve al siguiente.{libro §12.4.2, p. 215}',
        ],
      },
      {
        titulo: 'Hay que estar siempre preguntando',
        parrafos: [
          'El salto cuesta poco. Sale más caro que pueda haber una en cualquier parte, porque cada vez que se llega a un nodo hay que comprobar si es una indirección antes de usarlo. Para Peyton Jones es el único argumento en contra, y le parece de peso.{libro §12.4.4, p. 218} La máquina que diseñó después se lo ahorra, porque en ella cada nodo lleva la dirección del código que hay que ejecutar al llegar, y el de una indirección es saltar al otro nodo.{stg p. 12}',
        ],
      },
      {
        titulo: 'Cómo se quitan',
        parrafos: [
          'Un `primero` dentro de otro deja [una indirección que lleva a otra](caso:dos-seguidas), y en un programa largo la cadena puede crecer hasta estorbar.{libro §12.4.2, p. 216} No llega a formarse si [se hace la cuenta antes de tocar la raíz](caso:primero-se-calcula), porque entonces lo que se escribe ya es un valor. Las que haya las quita el recolector, que de todos modos tiene que recorrer los nodos que están en uso, y al pasar deja cada flecha apuntando directamente al valor.{stg p. 48}',
        ],
      },
    ],
  },

  cuenta: {
    apartados: [
      {
        parrafos: [
          '`2 * 8` entra en `primero` sin hacer y sale igual que ha entrado. En C o en Python eso no pasa, porque antes de llamar a una función se calcula lo que se le da. Aquí lo que se pasa es la dirección de este nodo, y el 16 no existe hasta que [el `print` sigue la flecha](caso:por-la-indireccion) y lo necesita.',
        ],
      },
      {
        titulo: 'Quien la escribe no es quien la hace',
        parrafos: [
          'La escribió quien llamó a `primero`, `primero` la ha pasado sin mirarla y la ha acabado haciendo el `print`, y los tres pueden estar en archivos distintos. Por eso cuesta más leer un programa perezoso cuando algo va lento. La línea en la que se queda parado es la primera que ha pedido el valor, y la cuenta que tarda puede venir de muy lejos.',
        ],
      },
      {
        titulo: 'Cuándo se puede adelantar sin riesgo',
        parrafos: [
          'Si alguien ha pedido la raíz, y la raíz va a valer lo que valga esta cuenta, habrá que hacerla de todas formas. [Hacerla antes de escribir nada](caso:primero-se-calcula) no es trabajar de más, y en la raíz queda el 16 en lugar de una indirección.{libro §12.4.3, p. 216} Con [la división](division) no se puede hacer lo mismo, porque nadie ha pedido nada que dependa de ella.',
        ],
      },
    ],
  },

  division: {
    apartados: [
      {
        parrafos: [
          '`1 / 0` no se puede calcular, pero mientras nadie lo intente es un nodo como los demás, con su operación y sus dos números. [`primero`](primero) no lo necesita, así que [el programa escribe un 16 y acaba bien](caso:por-la-indireccion), sin saber que llevaba dentro una cuenta imposible.',
        ],
      },
      {
        titulo: 'En Python este programa falla',
        parrafos: [
          '[Si se calculan los argumentos antes de entrar](caso:por-valor), hay que tener los dos, y el programa se para por uno que no iba a servir para nada. Tampoco terminaría si en lugar de un error fuera una cuenta que no acaba nunca. Peyton Jones usa ese ejemplo para explicar por qué se empieza por la función, que es la única que sabe si va a mirar su argumento.{libro §11.1.3, p. 195}',
        ],
      },
      {
        titulo: 'El error no ha desaparecido',
        parrafos: [
          'Está esperando a que alguien pida el valor. [Llama a `segundo` en lugar de a `primero`](caso:pedir-la-division) y saldrá en la línea que imprime, que puede estar muy lejos de la que escribió la división. Quien hubiera preparado algo para atraparlo allí, donde se escribió, no lo atrapará, porque el error ocurre cuando de aquella función ya se ha salido.',
        ],
      },
      {
        titulo: 'Se libera sin haberla mirado',
        parrafos: [
          'Al aplicar `primero` desaparece la única flecha que le llegaba, y desde entonces no se puede llegar a ella desde ningún sitio. El recolector libera el nodo sin enterarse de lo que ponía, y si la cuenta hubiera estado guardando una lista muy larga, se iría también la lista. [Cuando no se pide ninguno de los dos valores](caso:nadie-la-pide), los cinco nodos acaban así.',
        ],
      },
    ],
  },
};
