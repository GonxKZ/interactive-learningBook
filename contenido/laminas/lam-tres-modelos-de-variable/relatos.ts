/**
 * Lo que se lee de cada pieza. Los tres programas están en `nombres-en-python/tres-modelos`, y lo que cambia en cada caso, en
 * `cambios`, a su lado, con sus bytes, sus errores y el 5 forzado. Los tamaños de Java salen de `objetos-en-java`.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  c23: '04-especificacion-2024-wg14-c23-n3220',
  ritchie: '05-1993-ritchie-hopl2-development-of-c-language-pdf',
  jls: '09-2026-jls27',
  blanco: '05-1996-gosling-mcgilton-java-wp-02-simple-familiar',
  resumen: '09-2021-shipilev-quark-26-identity-hash-code',
  alineados: '09-2019-shipilev-quark-24-object-alignment',
  ejecucion: '09-2026-python-executionmodel',
  datos: '08-guide-2026-python-datamodel',
  cambios: 'python-2025-registro-de-cambios-3-15-0a1',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  c: {
    apartados: [
      {
        parrafos: [
          'Una variable de C es un sitio de la memoria con el valor escrito en él. Por eso aquí hay cuatro cajas con los números dentro, y de ninguna sale una flecha.',
        ],
      },
      {
        titulo: 'Lo que hacen los tres programas',
        parrafos: [
          'Crean una partícula `p` con dos campos, `x` a 0 y `v` a 3, escriben `q = p` y después `q.x = 9`. Si entonces se mira `p.x`, en C sigue habiendo un 0, mientras que en [Java](java) y en [Python](python) hay un 9. Luego hacen algo parecido con dos números, y ahí los tres contestan lo mismo, un 5 y un 6.',
        ],
      },
      {
        titulo: 'La memoria se sabe de antemano',
        parrafos: [
          'Un `int` son 4 bytes y la partícula tiene dos, así que [`p`](p-c) y [`q`](q-c) ocupan 8 cada una, y [`n`](n-c) y [`m`](m-c), 4. En total son 24. El compilador hace esta cuenta mirando los tipos, y cuando el programa entra en la función ya hay sitio para todas.',
        ],
      },
      {
        titulo: 'Qué hace el igual',
        parrafos: [
          'Toma el valor de la derecha y lo escribe en el sitio de la izquierda, encima de lo que hubiera.{c23 §6.5.17.2, párr. 2, p. 92} Con [un número](caso:un-numero-en-c) copia 4 bytes y con [una partícula](caso:dos-particulas), 8, y en cuanto termina las dos variables valen lo mismo pero no queda nada que las una.',
        ],
      },
      {
        titulo: 'En 1978 no copiaba estructuras',
        parrafos: [
          'El libro de Kernighan y Ritchie, que salió ese año, explicaba un C en el que una estructura no se podía copiar entera ni pasársela a una función, y había que ir campo por campo. Avisaba de que eso iba a cambiar, y cambió cuando el libro ya se había publicado.{ritchie p. 10}',
        ],
      },
      {
        titulo: 'Las flechas hay que pedirlas',
        parrafos: [
          'Para que dos variables lleven a la misma partícula, una de ellas tiene que ser [un puntero](caso:c-con-un-puntero). Se declara con un `*`, y la dirección que va dentro se pide con un `&`. En los otros dos lenguajes es lo que ocurre cuando no se dice nada.',
        ],
      },
    ],
  },

  'p-c': {
    apartados: [
      {
        parrafos: [
          'La partícula son los ocho bytes que empiezan en `&p`. Recién creada, en esta máquina, se leen `00 00 00 00 03 00 00 00`, donde los cuatro primeros son `x` y los otros cuatro, `v`, en el orden en que los escribe la estructura.{c23 §6.7.3.2, párr. 17, p. 107}',
        ],
      },
      {
        titulo: 'Cómo se llega a un campo',
        parrafos: [
          'Desde el principio de `p` hasta `p.v` hay 4 bytes. El compilador mete ese 4 en la propia instrucción que lee el campo, y así se llega a él de una vez. Cuando la partícula es un objeto hay que hacer antes otra parada, en [la referencia](p-java).',
        ],
      },
      {
        titulo: 'Quién la puede cambiar',
        parrafos: [
          '[Copiarla en `q`](caso:dos-particulas) no le hace nada. Mientras nadie tenga su dirección, cualquier línea que la cambie tiene que nombrarla, así que para saber cuánto vale `p.x` basta con leer las líneas en las que sale `p`. [En cuanto alguien escribe `&p`](caso:c-con-un-puntero) eso ya no sirve, porque el 9 puede llegar por otra variable, o desde otra función.',
        ],
      },
      {
        titulo: 'Al pasarla a una función',
        parrafos: [
          'Con `mueve(p)` se copian los ocho bytes en el parámetro, y lo que la función cambie se queda en su copia. Ocho bytes no se notan, pero una estructura con mil `int` son 4000 en cada llamada, y por eso a las grandes se las suele pasar con un puntero.',
        ],
      },
      {
        titulo: 'Dura lo que su función',
        parrafos: [
          'Cuando la función acaba, su sitio queda libre para la siguiente, y quien se haya guardado la dirección la sigue teniendo, aunque allí puede haber ya otra cosa. Si la función termina en `return &p;` el compilador avisa. En casos menos claros no dice nada.',
        ],
      },
    ],
  },

  'q-c': {
    apartados: [
      {
        parrafos: [
          'Al declararla con `struct particula q = p;` se apartan otros ocho bytes, que [nacen con los números de `p`](caso:dos-particulas).{c23 §6.7.11, párr. 14, p. 138} El 9 llega después, y de los dieciséis bytes que hay entre las dos cambia solo uno, el primero de `q`, que pasa de `00` a `09`.',
        ],
      },
      {
        titulo: 'Con un array no se puede',
        parrafos: [
          'Si `a` y `b` son dos arrays, `b = a` no compila, y GCC contesta `assignment to expression with array type`. La norma no admite un array a la izquierda del igual.{c23 §6.3.2.1, párr. 1, p. 50} Lo raro es que si ese mismo array está dentro de una estructura, al copiar la estructura se copia él también.',
        ],
      },
      {
        titulo: 'Los punteros se copian como números',
        parrafos: [
          'Supón que la partícula tuviera además un puntero a su nombre. Al copiarla, `q` se quedaría con la misma dirección y el nombre sería uno para las dos, porque el igual copia lo que hay en la estructura y no va a mirar qué hay al final de cada flecha. A [la copia de Python](caso:python-una-copia) le pasa lo mismo.',
        ],
      },
      {
        titulo: 'Si `q` es un puntero',
        parrafos: [
          'Se declara con `struct particula *q = &p;`, y entonces lo que hay en su caja son 8 bytes que dicen dónde está `p`. Al escribir [`q->x = 9`](caso:c-con-un-puntero) se va hasta allí y se cambia la partícula de `p`, y eso es lo más parecido que tiene C a [la `q` de Java](q-java).',
        ],
      },
    ],
  },

  'n-c': {
    apartados: [
      {
        parrafos: [
          'Son cuatro bytes, `05 00 00 00`, y en ninguno pone que formen un entero. Eso lo sabe el compilador, que elige con ese dato las instrucciones de sumar enteros, y si se leyeran como un `float`, de los mismos cuatro bytes saldría un 7 detrás de una coma y cuarenta y cuatro ceros. [El 5 de Python](cinco) sí lleva escrito de qué tipo es.',
        ],
      },
      {
        titulo: 'La caja está llena desde el principio',
        parrafos: [
          'Con `int n;`, sin darle ningún valor, los cuatro bytes ya están ahí, con lo que hubiera antes en ese sitio. La norma lo llama una representación indeterminada{c23 §6.7.11, párr. 11, p. 137}, y un programa que la lea está mal aunque alguna vez acierte. GCC avisa si se le pide con `-Wall`, Java ni siquiera lo compila, y en Python [un nombre que no está atado a nada](caso:quitar-los-nombres) no existe.',
        ],
      },
      {
        titulo: 'A veces no está en la memoria',
        parrafos: [
          'El dibujo sigue la norma, y el compilador puede tomar un atajo mientras el resultado sea el mismo. Si a GCC se le pide que optimice [este trozo](caso:un-numero-en-c), no aparta sitio ni para `n` ni para [`m`](m-c), y pone el 5 y el 6 directamente en los registros con los que se llama a `printf`.',
        ],
      },
    ],
  },

  'm-c': {
    apartados: [
      {
        parrafos: [
          '`int m = n;` [copia el 5 en otros cuatro bytes](caso:un-numero-en-c) y `m = 6` escribe encima. Que [`n`](n-c) siga valiendo 5 no le extraña a nadie, y con [la partícula](caso:dos-particulas) había ocurrido lo mismo, porque C no tiene una regla para los números y otra para lo demás.',
        ],
      },
      {
        titulo: 'Una caja para enteros',
        parrafos: [
          'El tipo se decide al declararla y ya no cambia. Con `m = 3.9` queda dentro un 3, porque C convierte el valor al tipo de la variable antes de guardarlo{c23 §6.5.17.2, párr. 2, p. 92}, y `m = "seis"` ni siquiera compila con un GCC de ahora. [En Python esa línea funciona](caso:a-un-texto).',
        ],
      },
      {
        titulo: 'Lo que Java deja igual',
        parrafos: [
          'En [Java](java), un `int` se copia y se cambia como aquí. Con la partícula, en cambio, el mismo igual ya no hace dos.',
        ],
      },
    ],
  },

  java: {
    apartados: [
      {
        parrafos: [
          'Lo que hay en una variable de Java depende del tipo con el que se declare. Si es uno de los ocho primitivos, como `int`, `double` o `boolean`, dentro está el valor, y si es cualquier otro hay una referencia, que lleva a un objeto.{jls §4.12, p. 98}',
        ],
      },
      {
        titulo: 'Punteros con menos permisos',
        parrafos: [
          'Quienes hicieron Java anunciaban que ya no tenía punteros, porque en C eran una de las mayores fuentes de errores{blanco §2.2.9}, y sin embargo la especificación dice que las referencias son punteros a los objetos.{jls §4.3.1, p. 68} Las dos cosas tienen sentido. Una referencia se copia, se compara y puede ser `null`, pero no se le puede sumar 1 ni fabricarla a partir de un número, así que no hay manera de que acabe a mitad de un objeto o en un sitio que no es de nadie.',
        ],
      },
      {
        titulo: 'Declarar no crea nada',
        parrafos: [
          'Quien viene de [C](c) espera que `Particula p;` sea ya una partícula, y es solo el sitio para una referencia. [El objeto](objeto-java) aparece cuando se ejecuta un `new`.',
        ],
      },
      {
        titulo: 'Una partícula de 24 bytes',
        parrafos: [
          '[En C](p-c) eran 8. Aquí el objeto lleva delante una cabecera de 12, y como HotSpot, la máquina de Java más usada, redondea cada objeto al siguiente múltiplo de 8, los 20 que suman acaban siendo 24.{alineados «Theory»} Aparte van las dos referencias que llevan a él.',
        ],
      },
      {
        titulo: 'Las dos maneras, juntas',
        parrafos: [
          '[Con la partícula](caso:una-en-java) se copia la referencia, y con [`n`](n-java) y [`m`](m-java), el número. En los dos casos el igual copia lo que hay en la caja, de modo que para saber qué va a pasar hay que fijarse en el tipo.',
        ],
      },
    ],
  },

  'p-java': {
    apartados: [
      {
        parrafos: [
          '`new Particula()` crea el objeto en el montón, la zona de la memoria en la que viven todos, y devuelve una referencia. En `p` se guarda eso, el camino hasta [la partícula](objeto-java).',
        ],
      },
      {
        titulo: 'Dos lecturas para un campo',
        parrafos: [
          'Para saber cuánto vale `p.x` se lee `p` y después el sitio al que lleva, que puede estar en cualquier parte, cuando [en C](p-c) bastaba con una lectura. Y en un array de mil partículas lo que está seguido en la memoria son las mil referencias, con cada partícula donde le haya tocado.',
        ],
      },
      {
        titulo: 'No enseña la dirección',
        parrafos: [
          'Al imprimir `p` sale algo como `Particula@355da254`, y lo de detrás de la arroba se toma a menudo por el sitio en el que está. Es un número sorteado que el objeto conserva mientras vive. La dirección no serviría para eso, porque el recolector mueve los objetos, y cuando mueve este pone al día la referencia de `p` sin que el programa se entere.{resumen «Theory» y nota 1}',
        ],
      },
      {
        titulo: 'Si se le pasa a una función',
        parrafos: [
          'Con `mueve(p)` se copia la referencia en el parámetro.{jls §8.4.1, p. 291} La función llega a la misma partícula y puede cambiarle los campos, pero si hace `p = new Particula()` cambia solo su copia, igual que [cuando aquí se le da otra a `q`](caso:java-otro-new).',
        ],
      },
    ],
  },

  'q-java': {
    apartados: [
      {
        parrafos: [
          'El igual ha copiado [lo que había en la caja de `p`](p-java), y como era una referencia, [las dos llevan al mismo sitio](caso:una-en-java). Lo que se le cambie a la partícula por una se verá por la otra.{jls §4.3.1, p. 69}',
        ],
      },
      {
        titulo: 'Con punto o sin punto',
        parrafos: [
          '`q.x = 9` va hasta el objeto y cambia uno de sus campos, y `q` se queda como estaba. `q = new Particula()` hace lo contrario, porque cambia `q` y el objeto que tenía no se entera. [Con una detrás de otra](caso:java-otro-new), la primera partícula conserva su 0 y el 9 cae en la nueva.',
        ],
      },
      {
        titulo: 'Puede no llevar a ninguna parte',
        parrafos: [
          'Después de [`q = null`](caso:java-null) la partícula sigue en su sitio, porque la tiene `p`. Lo malo es querer cambiarle luego un campo, porque no hay objeto al que ir y salta una `NullPointerException`. Las versiones de ahora explican además qué ha pasado. Si se ha compilado con `javac -g`, que guarda cómo se llaman las variables, el mensaje es `Cannot assign field "x" because "q" is null`, y si no, en el sitio de `q` pone algo como `<local2>`. En C, un programa que sigue un puntero sin destino no está obligado a avisar de nada.{c23 §6.5.4.2, párr. 4, p. 82}',
        ],
      },
      {
        titulo: 'Preguntar si son la misma',
        parrafos: [
          '`p == q` compara las dos referencias y da `true`. Con dos partículas creadas por separado da `false` aunque tengan los mismos números, y para comparar los números hay que escribir un método, que por costumbre se llama `equals`.',
        ],
      },
    ],
  },

  'objeto-java': {
    apartados: [
      {
        parrafos: [
          'En el programa hay un solo `new`, y por tanto una sola partícula. Como sus dos campos son de tipo `int`, los números están dentro de ella.',
        ],
      },
      {
        titulo: 'No sabe quién la tiene',
        parrafos: [
          'En sus 24 bytes hay una cabecera y dos números, y en ningún sitio pone cuántas variables llevan a ella. Tampoco distingue si [el 9](caso:una-en-java) ha llegado por [`q`](q-java) o por `p`. Cualquiera que pueda llegar la puede cambiar.',
        ],
      },
      {
        titulo: 'Para tener dos, otro `new`',
        parrafos: [
          'Ningún igual de Java copia un objeto. Si hacen falta dos, [se crea otro](caso:java-otro-new) y se le ponen los números, o se llama a un método que haga las dos cosas. Es fácil olvidarlo, y entonces dos partes del programa cambian la misma partícula creyendo que cada una tiene la suya.',
        ],
      },
      {
        titulo: 'Sobrevive a quien la creó',
        parrafos: [
          '[La de C](p-c) desaparecía con su función. Esta sigue en el montón mientras se pueda llegar a ella [desde alguna variable del programa](caso:java-null), así que una función puede crearla, devolverla y terminar, y la partícula continúa ahí. De recuperar su sitio se encarga el recolector, algún tiempo después de que la hayan soltado todas.',
        ],
      },
    ],
  },

  'n-java': {
    apartados: [
      {
        parrafos: [
          'El 5 está en la propia variable, en 32 bits. [En C](n-c) el tamaño de un `int` lo decide cada compilador, y aquí lo fija la especificación, de modo que en cualquier máquina va de −2 147 483 648 a 2 147 483 647.{jls §4.2.1, p. 59}',
        ],
      },
      {
        titulo: 'Siempre tiene un número',
        parrafos: [
          'Una variable de tipo `int` no puede ser `null` ni guardar otra cosa.{jls §4.12.1, p. 98} El peligro está en darle un `Integer` que no lleva a nada. Con `Integer m = null;`, la línea `int n = m;` compila y al ejecutarla salta una `NullPointerException`, porque Java intenta sacar el número de un objeto que no existe.',
        ],
      },
      {
        titulo: 'El mismo 5, en un objeto',
        parrafos: [
          '`Integer` es una clase con un `int` dentro, y está para los sitios en los que solo caben [referencias](q-java), como las listas. [Con `Integer n = 5;`](caso:java-con-integer) el 5 sale de la caja y se va al montón, a un objeto de 16 bytes. Una lista de un millón gasta además 4 en cada referencia, y son 20 MB, cuando un array de `int` ocuparía 4.',
        ],
      },
    ],
  },

  'm-java': {
    apartados: [
      {
        parrafos: [
          'Recibe una copia del 5 y después un 6 encima, y [`n`](n-java) no cambia. Paso a paso es [lo mismo que en C](caso:un-numero-en-c).',
        ],
      },
      {
        titulo: 'Con `Integer` sale igual, por otro camino',
        parrafos: [
          'Los dos acaban también en 5 y en 6, pero [`m = n` ha copiado una referencia y `m = 6` la ha cambiado por la de otro objeto](caso:java-con-integer). Si a un `Integer` se le pudiera cambiar el número que lleva, `n` valdría ahora 6. Como no se puede, da igual que los dos hayan estado compartiéndolo.',
        ],
      },
      {
        titulo: 'Dos 127 son iguales y dos 128 no',
        parrafos: [
          'Entre dos `int`, `==` compara los números, y entre dos `Integer`, las referencias. Con `Integer a = 127, b = 127;` da `true` y con 128 da `false`, porque la especificación obliga a que dos constantes iguales entre −128 y 127 acaben en el mismo objeto y de lo demás no promete nada.{jls §5.1.7, p. 127} Quien no quiera sorpresas los compara con `equals`.',
        ],
      },
      {
        titulo: 'Lo que Python deja fuera',
        parrafos: [
          '[Python](python) no tiene nada parecido a un `int` de Java. Allí un 5 es siempre un objeto, y el igual solo tiene una cosa que hacer.',
        ],
      },
    ],
  },

  python: {
    apartados: [
      {
        parrafos: [
          'No hay ninguna caja. Hay objetos, y nombres atados a ellos con un cordel, que es lo que se llama ligar un nombre. La referencia del lenguaje lo resume en una frase, *names refer to objects*, los nombres se refieren a objetos{ejecucion §4.2.1}, y sirve para todo, porque aquí un número también es un objeto.',
        ],
      },
      {
        titulo: 'Un solo igual',
        parrafos: [
          '`q = p` y `m = n` hacen lo mismo. Buscan el objeto que tiene el nombre de la derecha y le atan otro más, sin mirar si es [una partícula](caso:una-en-python) o [un 5](caso:un-numero-en-python).',
        ],
      },
      {
        titulo: 'Por qué el número parece distinto',
        parrafos: [
          'Al final [`p`](p-python) ve el 9 y [`n`](n-python) no ve el 6, y de ahí se saca a veces que los números se copian y los objetos no. Lo que cambia es la tercera línea. Con la partícula es `q.x = 9`, que toca algo de dentro del objeto, y con el número es `m = 6`, que lleva un nombre a otra parte. Para que las dos hicieran lo mismo habría que cambiar el 5 por dentro, y [eso Python no lo permite](caso:el-cinco-forzado).',
        ],
      },
      {
        titulo: 'Lo que se paga por ello',
        parrafos: [
          'En CPython, el intérprete más usado, los nombres de una función son punteros de 8 bytes y un 5 son otros 28, cuando en [C](c) eran 4 en total. A cambio, en una misma lista caben un número, un texto y una función, y todos se manejan igual.',
        ],
      },
    ],
  },

  'p-python': {
    apartados: [
      {
        parrafos: [
          'La línea `p = Particula()` se hace de derecha a izquierda. Primero se crea [la partícula](objeto-python), que durante un momento no se llama de ninguna manera, y [después se le ata este nombre](caso:una-en-python).',
        ],
      },
      {
        titulo: 'El objeto no se lo sabe',
        parrafos: [
          'No hay forma de preguntarle a la partícula cómo la llaman. Puede tener un nombre, veinte o ninguno, que es lo que les pasa a las que están solo dentro de una lista.',
        ],
      },
      {
        titulo: '`del` borra el nombre',
        parrafos: [
          "Después de [`del p`](caso:quitar-los-nombres) la partícula sigue ahí, y por [`q`](q-python) se llega a ella. Lo que ya no existe es `p`, y quien lo escriba recibe `NameError: name 'p' is not defined`, como si nunca lo hubiera habido.",
        ],
      },
    ],
  },

  'q-python': {
    apartados: [
      {
        parrafos: [
          'Es [otro nombre para la partícula de `p`](caso:una-en-python), un alias. `q is p` da `True`, y lo que se le cambie por uno se ve por el otro, como ocurría en [Java](q-java).',
        ],
      },
      {
        titulo: 'Se puede llevar a otro sitio',
        parrafos: [
          'Con `q = Particula()` [se suelta de la primera y se ata a una nueva](caso:python-otra-particula). [`p`](p-python) no se mueve, porque lo que se haga con un nombre no llega a los otros que tenga el objeto.',
        ],
      },
      {
        titulo: 'La copia se pide aparte',
        parrafos: [
          'A quien viene de [C](q-c), donde `q = p` ya copiaba, esto le da algún disgusto. Para tener dos hay que escribir [`q = copy.copy(p)`](caso:python-una-copia), y entonces el 9 se queda en la segunda.',
        ],
      },
      {
        titulo: 'Un parámetro es lo mismo',
        parrafos: [
          'Al llamar a `mueve(p)`, la función trabaja con un nombre más de la misma partícula. Si le cambia un campo, el cambio sigue ahí cuando termina, y si ata su nombre a otra cosa, fuera no se nota.',
        ],
      },
    ],
  },

  'objeto-python': {
    apartados: [
      {
        parrafos: [
          'Tampoco ella tiene números dentro. Sus campos son nombres, cada uno con su cordel, y al crearla quedan atados al 0 y al [3](tres).',
        ],
      },
      {
        titulo: 'Qué cambia con `q.x = 9`',
        parrafos: [
          '[El campo `x` se suelta del 0 y se ata al 9](caso:una-en-python). La partícula sigue siendo la misma, con el mismo `id`, y como los dos nombres llevan a ella, por los dos se lee un 9.',
        ],
      },
      {
        titulo: 'Le caben campos nuevos',
        parrafos: [
          '`q.color = "rojo"` le añade uno sobre la marcha, y `p.color` da `rojo` aunque en la clase no ponga nada de colores. En C y en Java los campos son los que se escribieron en la estructura o en la clase, y esa línea no compilaría.',
        ],
      },
      {
        titulo: 'Cuando la sueltan todos',
        parrafos: [
          '[Al quitarle el primer nombre no pasa nada, y al quitarle el segundo desaparece](caso:quitar-los-nombres). CPython lleva en cada objeto la cuenta de cuántos lo tienen y, si llega a cero, lo libera en ese momento. El lenguaje no lo garantiza, así que otro intérprete puede dejarlo para más tarde o no hacerlo.{datos §3.1}',
        ],
      },
    ],
  },

  nueve: {
    apartados: [
      {
        parrafos: [
          'El campo `x` de [la partícula](objeto-python) va a este objeto, de tipo `int`, en cuanto [se escribe `q.x = 9`](caso:una-en-python).',
        ],
      },
      {
        titulo: 'El 0 no se ha convertido en 9',
        parrafos: [
          'Sigue en su bandeja, sin que lo use nadie de este programa. En [C](caso:dos-particulas) y en [Java](caso:una-en-java) el 9 se escribe encima del 0, que deja de existir, y en Python se mueve el cordel del campo y los dos números quedan como estaban.',
        ],
      },
      {
        titulo: 'Estaba hecho de antes',
        parrafos: [
          'Los números pequeños salen tanto que CPython 3.14 trae ya creados los del −5 al 256, y cuando un programa necesita un 9 le da siempre ese. Un 900 sí habría que crearlo. En la versión 3.15 llegan hasta el 1024.{cambios gh-133059}',
        ],
      },
    ],
  },

  tres: {
    apartados: [
      {
        parrafos: [
          'Es el valor del campo `v`, que en este programa no toca nadie. En él se ve hasta dónde llega una copia de Python.',
        ],
      },
      {
        titulo: 'Un 3 para las dos',
        parrafos: [
          '[`copy.copy(p)`](caso:python-una-copia) crea una partícula vacía, sin pasar por su `__init__`, y le pone los cordeles que tenía la primera. Acaba habiendo dos partículas y un solo 3, y `q.v is p.v` da `True`, pero eso no trae problemas, porque a un número no se le puede cambiar nada.',
        ],
      },
      {
        titulo: 'Si fuera una lista, sí los traería',
        parrafos: [
          'Con la velocidad guardada como `[3, 0]`, la copia y [la primera](objeto-python) tendrían la misma lista, y `q.v.append(1)` se vería desde `p`. Para separar también lo que cuelga de los campos está `copy.deepcopy`, que tarda más cuanto más haya colgando.',
        ],
      },
      {
        titulo: 'No se va con la partícula',
        parrafos: [
          'Cuando [CPython se la lleva](caso:quitar-los-nombres), los cordeles de sus campos se sueltan y el 3 se queda para el siguiente que lo pida, como [el 9](nueve).',
        ],
      },
    ],
  },

  'n-python': {
    apartados: [
      {
        parrafos: [
          'Va [atado al 5](caso:un-numero-en-python) de la misma manera que [`p`](p-python) va atado a su partícula, porque Python no mira si lo que hay a la derecha del igual es un número.',
        ],
      },
      {
        titulo: 'Para sumar hay que ir hasta el objeto',
        parrafos: [
          'Con `n + 1`, CPython sigue el cordel, comprueba de qué tipo es lo que hay allí, suma y da otro objeto con el resultado. [En C](n-c) es una instrucción que suma dos números. Por eso, cuando en Python hay que hacer millones de cuentas, se usan bibliotecas que guardan los números seguidos, como los guardaría C.',
        ],
      },
      {
        titulo: 'Solo lo mueve quien lo nombra',
        parrafos: [
          'Ninguna línea que hable de [`m`](m-python) puede cambiar a dónde va `n`. Para que valiera otra cosa sin nombrarlo habría que [estropear el propio 5](caso:el-cinco-forzado).',
        ],
      },
    ],
  },

  'm-python': {
    apartados: [
      {
        parrafos: [
          'Con `m = n` es un segundo nombre del 5, y [con `m = 6` se va con el 6](caso:un-numero-en-python). El 5 no se entera, y [`n`](n-python), tampoco.',
        ],
      },
      {
        titulo: 'Luego puede ser un texto',
        parrafos: [
          'El tipo lo lleva el objeto, así que [`m = "seis"`](caso:a-un-texto) vale igual que `m = 6`. [La `m` de C](m-c) no admitía esa línea. Aquí el problema aparece más tarde, si alguien escribe `m + 1` pensando que es un número y Python contesta `TypeError: can only concatenate str (not "int") to str`.',
        ],
      },
      {
        titulo: 'Decir el tipo no obliga',
        parrafos: [
          'Se puede escribir `m: int = 5`, y Python se lo apunta pero no lo comprueba nunca, de modo que después `m = "seis"` sigue funcionando. Las que protestan son otras herramientas, que leen el programa antes de ejecutarlo.',
        ],
      },
    ],
  },

  cinco: {
    apartados: [
      {
        parrafos: [
          'Es un objeto, como [la partícula](objeto-python), y en CPython 3.14 ocupa 28 bytes. Los 8 primeros son para contar cuántos lo tienen, los 8 siguientes dicen de qué tipo es y otros 8, cuántas cifras lleva y con qué signo. El 5 está en los 4 últimos, que son los únicos que gastaba [C](n-c).',
        ],
      },
      {
        titulo: 'Se comparte porque no cambia',
        parrafos: [
          'Tiene [dos nombres después de `m = n`](caso:un-numero-en-python), y en un programa grande puede tener miles, además de los que le ponga el propio CPython. Nadie lo nota, porque un `int` no tiene ninguna operación que lo cambie por dentro. Todas dan otro.',
        ],
      },
      {
        titulo: 'Qué pasaría si cambiara',
        parrafos: [
          'Se puede probar con `ctypes`, una biblioteca que deja escribir en cualquier dirección. [Con un 6 en esos 4 últimos bytes](caso:el-cinco-forzado), `n` y `m` valen 6, y `2 + 3` también, porque CPython da como resultado este mismo objeto. Lo más gracioso es que no se arregla escribiendo un 5 encima, porque el 5 que pone en el programa es también este, y ahora vale 6.',
        ],
      },
      {
        titulo: 'No cuentes con que sea uno',
        parrafos: [
          'La referencia de Python dice que dos 5 pueden ser el mismo objeto o no serlo, y que depende del intérprete.{datos §3.1} Los números se comparan con `==`, que mira cuánto valen, igual que con [los `Integer` de Java](m-java) había que usar `equals`.',
        ],
      },
    ],
  },

  seis: {
    apartados: [
      {
        parrafos: [
          'Para que `m` valga 6 [hace falta un 6](caso:un-numero-en-python), y es otro objeto. Como también estaba hecho de antes, en esa línea no se crea nada y solo se mueve [un nombre](m-python).',
        ],
      },
      {
        titulo: 'Java también lo hace',
        parrafos: [
          'Cuando [el número va en un `Integer`](caso:java-con-integer) hay dos objetos, el 5 y el 6, y `m` pasa de uno a otro. La diferencia es que en Java se puede elegir, porque también está `int`, y en Python todos los números son así.',
        ],
      },
      {
        titulo: 'Cuántas partículas había',
        parrafos: [
          'En [C](caso:dos-particulas), dos, y el 9 está solo en `q`. En [Java](caso:una-en-java) y en [Python](caso:una-en-python), una, y el 9 se ve por las dos variables. Con los números los tres programas escriben 5 y 6, pero C y Java lo consiguen copiando el 5, y Python, dejándolo quieto y llevándose el nombre.',
        ],
      },
    ],
  },
};
