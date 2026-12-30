/**
 * Lo que se lee de cada pieza. Lo que hay en cada palabra, los tamaños, los límites y los errores están leídos y medidos en
 * CPython 3.14.4 con los programas de `pyobject/situaciones`.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  objeto: '09-2026-cpython-include-object',
  cuentas: '09-2026-cpython-include-refcount',
  destruye: '09-2026-cpython-objects-object',
  recolector: '09-2026-cpython-garbage-collector',
  sitios: 'cpython-2026-object-layout-3-14-4',
  tipos: 'cpython-2026-typeobject-c-3-14-4',
  campos: 'cpython-2026-dictobject-c-3-14-4',
  compila: 'cpython-2026-compile-c-3-14-4',
  instrucciones: 'cpython-2026-bytecodes-c-3-14-4',
  enteros: 'cpython-2026-longintrepr-h-3-14-4',
  sumas: 'cpython-2026-longobject-c-3-14-4',
  compartidos: 'shannon-2012-pep-0412-key-sharing-dictionary',
  inmortales: '09-2022-pep-0683-immortal-objects',
  finales: '09-2013-pep-0442-safe-object-finalization',
  datos: '08-guide-2026-python-datamodel',
  debiles: '09-2026-python-library-weakref',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  particula: {
    apartados: [
      {
        parrafos: [
          'Sale de una clase corriente, que en su `__init__` pone `self.x = 0.5` y `self.v = 3`. Cada listón es una palabra, o sea, ocho bytes de su memoria, y el número que tiene a la derecha dice a qué distancia está de la dirección que da `id(p)`. En el 0 está [el contador](contador), que es adonde llegan los nombres, y antes hay [cuatro palabras más](delante) con números negativos.',
        ],
      },
      {
        titulo: 'Lo que tiene alrededor',
        parrafos: [
          'A su izquierda están los nombres que llevan a ella y los objetos a los que lleva ella, cada uno a la altura de su palabra. A la derecha está [su clase](clase), y en la otra punta, para comparar, hay [un 5](cinco), que también es un objeto y empieza por una cabecera como la suya, aunque sea mucho más corto.',
        ],
      },
      {
        titulo: 'De 48 a 96 bytes',
        parrafos: [
          '`getsizeof` dice que ocupa 48, y si [se monta a trozos](caso:lo-que-mide) se ve de dónde sale esa cifra y qué le falta. El tipo contesta que sus objetos miden 16, porque solo cuenta la cabecera, y `getsizeof` le suma los 32 de delante. Los campos son otros 40, que nadie cuenta, y al final quedan 8 sin usar.',
        ],
      },
      {
        titulo: 'La misma partícula en C',
        parrafos: [
          'Una `struct` con un `double` y un `int` se queda en 16 bytes, contando los cuatro que se dejan vacíos para que el `double` de la siguiente empiece en un múltiplo de ocho. Un millón de partículas son entonces 16 MB en C y 96 en CPython, y ahí faltan los números, que en Python van aparte. Si cada una tiene una `x` distinta hay que añadir otros 32 MB, porque un `float` son 24 bytes y la memoria [se reparte de 16 en 16](relleno).',
        ],
      },
      {
        titulo: 'Ni se mueve ni crece',
        parrafos: [
          'Desde que se crea hasta que se destruye está en la misma dirección y mide lo mismo.{objeto comentario del principio} No tiene por dónde crecer, porque justo detrás puede empezar otro objeto, y si se mudara a un sitio mayor habría que ir a corregir la dirección en todos los que la tienen apuntada. Por eso al crearla se aparta [un hueco de más](valor-libre), y cuando los campos no caben [se van a otro sitio](caso:el-cuarto-campo) y ella se queda.',
        ],
      },
      {
        titulo: 'Con `__slots__` se queda en la mitad',
        parrafos: [
          "Una clase puede decir de antemano [qué campos va a haber](caso:con-slots), con `__slots__ = ('x', 'v')`. Sus valores van entonces detrás de la cabecera, casi todo lo demás sobra y el objeto son 48 bytes, esta vez de verdad. A cambio no se le pueden poner otros, y `p.masa = 1` contesta `'Particula' object has no attribute 'masa' and no __dict__ for setting new attributes`.",
        ],
      },
    ],
  },

  cabecera: {
    apartados: [
      {
        parrafos: [
          'En una misma lista puede haber un número, una función y una partícula, y el intérprete la recorre sin saber qué se va a encontrar. Puede hacerlo porque los 16 primeros bytes dicen lo mismo en todos los objetos. En los cuatro del principio está siempre [cuántas referencias hay](contador), y a ocho bytes de ellos, [de qué tipo es](puntero-al-tipo).',
        ],
      },
      {
        titulo: 'Un objeto que es solo esto',
        parrafos: [
          '`object()` son [estos 16 bytes y nada más](caso:lo-que-mide). No tiene campos ni se le pueden poner, pero mientras exista su dirección no la tiene ningún otro, y eso ya sirve de algo. Con `FALTA = object()` y `def busca(clave, si_no=FALTA)`, al preguntar `si_no is FALTA` se sabe si quien ha llamado se ha dejado el parámetro sin poner o ha pasado un `None`.',
        ],
      },
      {
        titulo: 'La primera palabra va partida en tres',
        parrafos: [
          'El contador usa cuatro bytes, y los otros cuatro se reparten entre [`ob_overflow`](desborde) y [las marcas](marcas), que en la partícula están a cero. La segunda palabra va entera para la dirección de la clase.',
        ],
      },
      {
        titulo: 'Detrás, cada tipo pone lo suyo',
        parrafos: [
          'En la partícula son [sus campos](valores), en el 5, [una etiqueta](etiqueta) y [un dígito](digito), y en la clase, [una fila de funciones](clase). Quien solo sepa leer la cabecera tiene que pasar por el tipo para llegar a cualquiera de esas cosas.',
        ],
      },
      {
        titulo: 'Cuánto pesa en un número',
        parrafos: [
          'En una lista de mil elementos, 16 bytes no se notan. En el 0.5 de la partícula sí, porque el número son ocho bytes y el objeto entero, 24, así que dos terceras partes de lo que ocupa son cabecera.',
        ],
      },
    ],
  },

  contador: {
    apartados: [
      {
        parrafos: [
          'Son cuatro bytes, y ahora dicen que a la partícula solo la tiene uno. Cuentan los nombres, las casillas de las listas y los campos de otros objetos, mientras que [una referencia débil](debiles) sabe dónde está y no cuenta.',
        ],
      },
      {
        titulo: 'Lo que escribe `q = p`',
        parrafos: [
          '[El igual](caso:una-referencia-mas) copia la dirección en `q` y viene hasta aquí a sumar uno. De los 96 bytes cambia uno solo, que pasa de `01` a `02` y con `del q` vuelve a ser `01`, pero para escribirlo el procesador tiene que traerse a la caché la línea en la que está, aunque el programa no vaya a mirar nada más de la partícula.',
        ],
      },
      {
        titulo: 'Un proceso que solo quería leer',
        parrafos: [
          'Un `fork` crea un proceso igual que el que lo pide, y los dos usan las mismas páginas de memoria mientras ninguno cambie nada. [En cuanto el hijo pasa por la partícula en un `for`](caso:un-proceso-que-lee) el contador sube a 2, y antes de dejarle escribir, el sistema copia los 4096 bytes de la página, en la que caben 42 partículas. Al acabar la vuelta el contador es otra vez 1 y las dos páginas dicen lo mismo, pero ya no vuelven a ser una.',
        ],
      },
      {
        titulo: 'Cuando llega a cero',
        parrafos: [
          'Ya no queda nadie que la pueda usar, y [se destruye en ese momento](caso:hasta-la-funcion), antes de que el programa pase a la línea siguiente.',
        ],
      },
      {
        titulo: 'Quién la tiene no lo sabe',
        parrafos: [
          'Si la partícula [se guarda a sí misma en un campo](caso:un-circulo), al borrar `p` todavía queda una referencia, la suya, y el contador se para en 1. La cuenta está bien, y aun así nadie puede llegar ya a la partícula. Para encontrar esos casos hay que saber de dónde sale cada referencia, y de eso se ocupa [el recolector](recorrer).',
        ],
      },
      {
        titulo: 'Con dos mil millones de referencias',
        parrafos: [
          'Un contador de 2³¹ o más quiere decir que el objeto es inmortal, que es como llama CPython a los que no va a destruir, y [el 5](contador-del-cinco) es uno. Una partícula corriente también puede llegar ahí si [una lista la tiene en todas sus casillas](caso:el-contador-lleno). Desde ese momento no se le vuelve a restar, ni siquiera al vaciar la lista, y en cambio se le sigue sumando hasta que llega a 3 · 2³⁰, el número del 5.{cuentas comentario sobre `_Py_IMMORTAL_INITIAL_REFCNT`} Hace falta una lista de 16 GiB para verlo, y lo peor que pasa es que la partícula se queda en la memoria hasta que acaba el programa.',
        ],
      },
    ],
  },

  desborde: {
    apartados: [
      {
        parrafos: [
          'Detrás del contador hay dos bytes que casi siempre están a cero. Su nombre viene de *overflow*, que es lo que le ocurre a un número cuando se le suma más de lo que cabe en su sitio.',
        ],
      },
      {
        titulo: 'A quién se le puede llenar',
        parrafos: [
          'El código de CPython mira el contador antes de sumar y, si es muy alto, lo deja quieto. Hay extensiones escritas en C que se compilan una vez y sirven para todas las versiones que salgan después, y las que se compilaron para la 3.11 o para otra anterior no conocen ese límite. Suman uno a los ocho bytes de la palabra, como si fueran un solo número.{inmortales «Stable ABI»} [Con el contador lleno](caso:sumar-sin-mirar), el uno que sobra cae en estos dos bytes.',
        ],
      },
      {
        titulo: 'Tres días sumando',
        parrafos: [
          'Para que el contador dé una vuelta entera hacen falta 2³² sumas, y aquí se pueden apuntar 65\u202f535 vueltas antes de que la siguiente llegue a [las marcas](marcas). En total son 2⁴⁸ sumas, y haciendo mil millones por segundo se tardaría algo más de tres días.',
        ],
      },
      {
        titulo: 'Con la partícula cuesta más',
        parrafos: [
          'Su contador empieza en 1, así que harían falta más de cuatro mil millones de sumas, sin ninguna resta, para que aquí cayera algo. [En un 5](desborde-del-cinco) bastan mil millones, porque su contador ya nace muy alto.',
        ],
      },
    ],
  },

  marcas: {
    apartados: [
      {
        parrafos: [
          'Cada bit es una pregunta de sí o no sobre el objeto, y en la partícula todas se contestan que no. Su memoria la ha dado el asignador, como la de casi todo lo que crea un programa, y cuando se quede sin referencias se podrá devolver.',
        ],
      },
      {
        titulo: 'Las que lleva un 5',
        parrafos: [
          '[En él hay dos puestas](marcas-del-cinco). Una vale 1 y dice que el objeto es inmortal, y la otra vale 4 y dice que venía dentro del ejecutable de Python.{cuentas `_Py_STATICALLY_ALLOCATED_FLAG`} Como cada una tiene su propio bit, se puede preguntar por una sin que estorbe la otra.',
        ],
      },
      {
        titulo: 'Sitio que ya estaba',
        parrafos: [
          'Al contador le basta con 32 bits, así que en la primera palabra sobraba la mitad. Ponerlas en una palabra nueva habría hecho crecer ocho bytes a todos los objetos, y en un programa con cien millones serían 800 MB.',
        ],
      },
      {
        titulo: 'Para contar no hacen falta',
        parrafos: [
          'Cuando hay que sumar o restar una referencia, CPython ya ha leído el contador, y en él mismo se ve [si el objeto es inmortal](contador-del-cinco). Venir también aquí sería mirar dos veces lo mismo. A una partícula [a la que le llega el contador a 2³¹](caso:el-contador-lleno) se la trata como a los inmortales, y en estos dos bytes sigue habiendo un 0.',
        ],
      },
    ],
  },

  'puntero-al-tipo': {
    apartados: [
      {
        parrafos: [
          'Los bytes de un objeto no dicen por sí solos qué significan. Con esta dirección se llega a [la clase](clase), que sabe que detrás de la cabecera hay unos campos y qué se puede hacer con ellos. Es lo que devuelve `type(p)`.',
        ],
      },
      {
        titulo: 'Por aquí pasa todo lo que se le hace',
        parrafos: [
          'Cuando el programa dice `p + p` o `p()`, el intérprete lee esta palabra, va a la clase y busca allí la función que le toca, y [al destruirla](caso:hasta-la-funcion) hace el mismo recorrido. Un compilador de C lo tiene resuelto antes de que el programa empiece, porque allí el tipo es de la variable y no cambia.',
        ],
      },
      {
        titulo: 'Cambiarla de clase',
        parrafos: [
          'Un comentario de CPython dice que el tipo de un objeto queda fijado al crearlo.{objeto comentario del principio} Con los números es verdad, pero a la partícula se le puede poner [otra clase](caso:otra-clase) con `p.__class__ = Otra`, siempre que las dos guarden las cosas en los mismos sitios. Los campos se van antes a un diccionario, porque los huecos seguían el orden de la clase vieja, y después cambia esta dirección, con lo que el contador de una clase baja y el de la otra sube.{tipos `object_set_class_world_stopped`}',
        ],
      },
      {
        titulo: 'Los unos que cambiaron de tipo',
        parrafos: [
          'Mientras se preparaba la 3.5 se dejó hacer eso mismo con más objetos, y poco antes de publicarla se vio lo que hacía `(1).__class__ = MiEntero`. Cambiaba de tipo a todos los unos del programa, también a los que aún no se habían escrito, porque [todos son el mismo objeto](cinco).{tipos `object_set_class_world_stopped`} Ahora contesta `__class__ assignment only supported for mutable types or ModuleType subclasses`.',
        ],
      },
      {
        titulo: 'También es una referencia',
        parrafos: [
          'Cada partícula tiene a su clase por esta palabra, y por eso [el contador de la clase](cabecera-de-la-clase) sube cuando se crea una y baja cuando se destruye.',
        ],
      },
    ],
  },

  clase: {
    apartados: [
      {
        parrafos: [
          'Al ejecutar `class Particula:` se crea un objeto más, y es este. Mide 1720 bytes, casi lo que dieciocho partículas, aunque aquí solo se ven su cabecera y las 22 palabras que van detrás.',
        ],
      },
      {
        titulo: 'A cada función, su sitio',
        parrafos: [
          'La que [destruye](destruir) está a 48 bytes del principio, la que se usa para [llamar](llamar), a 128, y la que dice [a quién se refiere](recorrer) un objeto, a 184. Es así en `Particula`, en `int` y en `list`, de manera que al intérprete le basta con sumar 48 a la dirección de cualquier clase para saber dónde está la función que destruye sus objetos.',
        ],
      },
      {
        titulo: 'Donde hay un cero, no se puede',
        parrafos: [
          'La clase `int` tiene un cero en el byte 184, porque un número no se refiere a nadie. `Particula` lo tiene en el 128, y [al escribir `p()`](caso:llamar-a-la-particula) el intérprete se lo encuentra y lanza un `TypeError`.',
        ],
      },
      {
        titulo: 'Tus métodos están en otra parte',
        parrafos: [
          'Un `def mueve(self)` va al diccionario `Particula.__dict__`, donde se busca por su nombre, y en esta fila no sale. Los que tienen un nombre reservado, como `__call__`, van también al diccionario, pero además CPython pone en su palabra una función suya, que cuando le toca busca la tuya y la llama.{tipos `slot_tp_call`}',
        ],
      },
      {
        titulo: 'Una para todas',
        parrafos: [
          'Un millón de partículas comparten estos 1720 bytes, y lo que paga cada una por saber hacer todo esto son [los ocho de su segunda palabra](puntero-al-tipo).',
        ],
      },
    ],
  },

  'cabecera-de-la-clase': {
    apartados: [
      {
        parrafos: [
          'Una clase es un objeto, así que empieza como los demás. Su tipo es `type`, y su contador vale 5, aunque en el programa solo haya un nombre y una partícula.',
        ],
      },
      {
        titulo: 'De quién son las otras tres',
        parrafos: [
          'De la propia clase. En Python un método se busca primero en la clase del objeto y después en aquellas de las que hereda, y la lista con ese orden, `Particula.__mro__`, empieza por ella misma. Las otras dos salen de un par de piezas que la clase crea para llegar a `__dict__` y a `__weakref__`, y que tienen apuntado a quién pertenecen.',
        ],
      },
      {
        titulo: 'Borrar el nombre no borra la clase',
        parrafos: [
          '[Con `del Particula`](caso:la-clase-sin-nombre) el contador baja a 4 y `type(p)` sigue contestando lo mismo. La partícula no se entera, porque para llegar a su clase usa [su segunda palabra](puntero-al-tipo), en la que hay una dirección y ningún nombre.',
        ],
      },
      {
        titulo: 'Por qué no llega sola a cero',
        parrafos: [
          'Cuando se va también la partícula quedan las tres de dentro, y esas no las va a soltar nadie, porque salen de la misma clase que habría que destruir. Hay que esperar a que pase [el recolector](siguiente), y si una función define una clase dentro y se la llama mil veces, mientras tanto se van juntando mil clases.',
        ],
      },
    ],
  },

  llamar: {
    apartados: [
      {
        parrafos: [
          "Para hacer `p()` el intérprete va a la clase, lee lo que hay a 128 bytes del principio y, como [se encuentra un cero](caso:llamar-a-la-particula), contesta `TypeError: 'Particula' object is not callable`. `callable(p)` mira esta misma palabra y dice `False`.{destruye `PyCallable_Check`}",
        ],
      },
      {
        titulo: 'Ponerla en la partícula no sirve',
        parrafos: [
          '`p.__call__ = f` crea un campo como los demás, y `p()` vuelve a fallar porque en la partícula no ha mirado nadie. Con `Particula.__call__ = f` el cero desaparece, y desde ese momento se puede llamar a esta y a todas las otras, también a las que ya estaban hechas.',
        ],
      },
      {
        titulo: 'Las clases también se llaman',
        parrafos: [
          'Al escribir `Particula()` el objeto al que se llama es la clase, así que hay que mirar en [la clase de la clase](cabecera-de-la-clase), que es `type`. Allí esta palabra está llena, con una función que crea el objeto y después llama a su `__init__`.{tipos `type_call`}',
        ],
      },
    ],
  },

  destruir: {
    apartados: [
      {
        parrafos: [
          'Cuando una resta deja [el contador](contador) a cero, CPython llama a la función que hay en esta palabra y le pasa la partícula.{destruye `_Py_Dealloc`} Es la misma para todas las clases escritas en Python. `list` tiene otra, que suelta sus elementos, y a la de `int` le queda poco que hacer, porque un número no guarda a nadie.',
        ],
      },
      {
        titulo: 'En qué orden lo hace',
        parrafos: [
          'Primero [saca a la partícula de la lista del recolector](caso:hasta-la-funcion), y si la clase tiene un `__del__`, lo llama. Después [vacía las referencias débiles](caso:una-referencia-debil), suelta los campos y devuelve los 96 bytes, y lo último que hace es quitarle a la clase la referencia que tenía esta partícula.{tipos `subtype_dealloc`} Como las débiles se vacían antes que los campos, nadie llega por ellas a una partícula a medio deshacer.',
        ],
      },
      {
        titulo: 'Salvarse en el último momento',
        parrafos: [
          'Un `__del__` puede [guardar la partícula en una lista](caso:guardarse-al-morir). Al volver, CPython mira otra vez el contador, ve que ya no es cero y la deja estar. Solo sirve una vez, porque `__del__` se llama una sola vez por objeto{finales «Predictability»}, y cuando el contador llegue de nuevo a cero la partícula se destruirá sin avisar.',
        ],
      },
      {
        titulo: 'Un millón de partículas en cadena',
        parrafos: [
          'Soltar un campo puede dejar a cero el contador de otro objeto, que también se destruye y suelta los suyos. Si un millón de partículas se guardan cada una en la siguiente, al soltar la última serían un millón de llamadas metidas unas dentro de otras, y no cabrían en la pila. CPython mira cuánta pila le queda, y cuando es poca deja el objeto en una cola y lo destruye más tarde.{destruye `py_dealloc`}',
        ],
      },
    ],
  },

  valores: {
    apartados: [
      {
        parrafos: [
          'Son cinco palabras. La primera dice [cuántos campos hay](cuantos), vienen después tres huecos, y la última guarda [el orden](orden) en que se pusieron. Al leer `p.x`, el intérprete averigua en [la clase](nombres) qué hueco le toca a `x` y va derecho a él.',
        ],
      },
      {
        titulo: 'Antes había un diccionario en cada objeto',
        parrafos: [
          'Hasta la 3.2 cada partícula llevaba el suyo, y en todos ellos volvían a estar apuntados los nombres `x` y `v`. La 3.3 pasó los nombres a la clase, y los programas con muchos objetos gastaron entre un 10 % y un 20 % menos de memoria.{compartidos «Memory Usage»} En la 3.11 el diccionario dejó de crearse mientras nadie lo pidiera, y desde la 3.13 los valores van dentro del propio objeto, donde llegar a ellos cuesta una lectura menos.{sitios «3.13»}',
        ],
      },
      {
        titulo: 'Dos viajes a la memoria',
        parrafos: [
          'En el hueco de `x` hay una dirección, y para conocer el número hay que ir [a donde lleva](valor-x). En C se llegaría con una sola lectura. La segunda de aquí puede salir cara, porque el 0.5 está donde hubiera sitio al crearlo, y no tiene por qué ser cerca.',
        ],
      },
      {
        titulo: 'Cuando se quedan sin usar',
        parrafos: [
          'Si los campos [pasan a un diccionario](caso:el-cuarto-campo), estas cinco palabras siguen aquí aunque ya no guarden nada, porque el objeto tampoco puede encoger.',
        ],
      },
    ],
  },

  'valor-x': {
    apartados: [
      {
        parrafos: [
          'Lo que hay en el byte 32 es una dirección, y en ella hay otro objeto, de 24 bytes, con [su cabecera](cabecera) y el número. La partícula no sabe si al otro lado hay un número, un texto o una lista.',
        ],
      },
      {
        titulo: 'Qué cambia con `p.x = 1.5`',
        parrafos: [
          '[Cambia la dirección](caso:cambiar-un-campo), y el 0.5 se queda como estaba o, si no lo tenía nadie más, se destruye. Con `p.x = p.x + 1` pasa igual, porque de la suma sale un número nuevo, y por eso un bucle que mueva un millón de partículas crea un millón de objetos en cada vuelta y se deshace de otros tantos.',
        ],
      },
      {
        titulo: 'Un campo borrado y un campo a `None`',
        parrafos: [
          "[`del p.x`](caso:borrar-un-campo) deja un cero en el hueco, y ese cero significa que no hay campo, así que al leerlo salta `AttributeError: 'Particula' object has no attribute 'x'`. Si el campo valiera `None`, aquí estaría la dirección de `None`, que es un objeto como otro cualquiera, y leerlo no daría ningún error.",
        ],
      },
      {
        titulo: 'Si la clase tiene otra `x`',
        parrafos: [
          'Un `x = 7` escrito en la clase, fuera de `__init__`, es de todas las partículas y está en el diccionario de la clase. Mientras esta tenga la suya no se ve, pero después de borrarla `p.x` da 7 en lugar de un error.',
        ],
      },
    ],
  },

  'valor-v': {
    apartados: [
      {
        parrafos: [
          'Está en el byte 24, antes que [`x`](valor-x), aunque `__init__` puso `x` primero. El sitio lo deciden [los nombres de la clase](nombres), que el compilador deja apuntados por orden alfabético antes de que exista ninguna partícula.{compila `_PyCompile_StaticAttributesAsTuple`}',
        ],
      },
      {
        titulo: 'El mismo 3 para todas',
        parrafos: [
          'CPython tiene hechos de antemano [los enteros pequeños](cinco), y en un millón de partículas con `v` a 3 este hueco lleva siempre al mismo objeto. A los números con decimales no los tiene, y en cuanto cada partícula calcule su `x` habrá un millón de ellos.',
        ],
      },
      {
        titulo: 'Leerlo no escribe en ninguna parte',
        parrafos: [
          'Para usar `p.x` hay que sumar uno en el contador del 0.5 y, al acabar, restarlo. Como el 3 [es inmortal](contador-del-cinco), leer `p.v` deja la memoria tal como estaba.',
        ],
      },
      {
        titulo: 'Nadie comprueba el tipo',
        parrafos: [
          '[`p.v = \'3\'`](caso:un-texto-en-v) escribe en estos ocho bytes la dirección de un texto, aunque en la clase ponga `v: int`. Ocurre a menudo con un número que se ha leído de un archivo y que nadie ha convertido. La partícula lo guarda igual que guardaba el otro, y el error vendrá más tarde, con un `p.v + 1` que dé `TypeError: can only concatenate str (not "int") to str`.',
        ],
      },
    ],
  },

  nombres: {
    apartados: [
      {
        parrafos: [
          'Dicen a qué campo corresponde cada hueco. El primero es `v`, el segundo es `x`, y el tercero está por decidir. Están en un trozo de memoria aparte, y la clase solo tiene su dirección.',
        ],
      },
      {
        titulo: 'Cómo se busca un campo',
        parrafos: [
          'Para [escribir en `p.x`](caso:cambiar-un-campo) hay que encontrar `x` entre los nombres, ver que es el segundo e ir al segundo hueco de la partícula. No se miran uno a uno, porque llevan una tabla de dispersión como la de cualquier diccionario.{compartidos «Implementation»} En una línea que se repite ni siquiera se busca, porque la instrucción se acuerda de la clase que vio la última vez y de en qué byte estaba el campo.{instrucciones `LOAD_ATTR_INSTANCE_VALUE`}',
        ],
      },
      {
        titulo: 'El tercero es del primero que llegue',
        parrafos: [
          '[Con `p.masa = 1`](caso:un-campo-mas) se apunta antes el nombre en la clase, y con eso se sabe que le toca el tercer hueco, en esta partícula y en todas las demás.{campos `store_instance_attr_lock_held`} Si [otra ha estrenado ya un `color`](caso:dos-terceros-campos), el sitio está dado y para `masa` no queda ninguno.',
        ],
      },
      {
        titulo: 'Mejor en `__init__`',
        parrafos: [
          'El compilador apunta los nombres que ve en un `self.algo =` dentro de la clase{datos §3.2.10.1}, y así las partículas nacen con un hueco para cada uno. A los que se añaden desde fuera les queda solo el que sobra.',
        ],
      },
      {
        titulo: 'Caben treinta',
        parrafos: [
          'Con 31 campos el último se queda sin hueco, y todos los objetos de esa clase nacen ya [con su diccionario](diccionario).{campos `_PyDict_NewKeysForClass`}',
        ],
      },
      {
        titulo: 'Un nombre no se quita',
        parrafos: [
          'Después de [`del p.x`](caso:borrar-un-campo) la `x` sigue en la lista, porque las demás partículas la están usando.{compartidos «Split-Table dictionaries»}',
        ],
      },
    ],
  },

  cuantos: {
    apartados: [
      {
        parrafos: [
          'De los ocho bytes se usan cuatro, y en ellos se lee `03 02 01 01`. Caben tres valores y hay dos. El tercer byte dice que están dentro del propio objeto, y el cuarto, que todavía valen.',
        ],
      },
      {
        titulo: 'De dónde sale el 3',
        parrafos: [
          'Son los campos que tiene la clase y uno más, por si alguien añade otro. A las primeras partículas se les aparta sitio para muchos, porque todavía no se sabe cuántos va a haber, y con cada una que se crea se recorta uno, hasta que [solo sobra el último](valor-libre).{campos `_PyObject_InitInlineValues`}',
        ],
      },
      {
        titulo: 'Un 1 que pasa a 0',
        parrafos: [
          'Con [un cuarto campo](caso:el-cuarto-campo) se van todos a un diccionario, y el último de los cuatro bytes se pone a cero. Quien lea después `p.x` lo ve y va [al diccionario](diccionario) a buscarlo, aunque los otros tres sigan diciendo que hay sitio para tres valores y que los tres están dentro.',
        ],
      },
    ],
  },

  'valor-libre': {
    apartados: [
      {
        parrafos: [
          'En Python se puede escribir `p.masa = 1` en cualquier parte del programa, sin que la clase haya dicho nada de una masa. Como la partícula no puede crecer, el sitio para ese campo tenía que estar hecho de antes, y es este.',
        ],
      },
      {
        titulo: 'Quién lo ocupa',
        parrafos: [
          '[El nombre va a la clase y la dirección del 1 viene aquí](caso:un-campo-mas). En el resto del objeto solo cambian [la cuenta](cuantos), que pasa a 3 de 3, y [el orden](orden).',
        ],
      },
      {
        titulo: 'Vacío, y aun así ocupado',
        parrafos: [
          'Un hueco es del mismo campo en todas las partículas. [Si el tercero ya se llama `color`](caso:dos-terceros-campos), `masa` no puede entrar, y los campos de esta se van a un diccionario con el hueco todavía a cero.',
        ],
      },
      {
        titulo: 'Un campo que lleva a ella misma',
        parrafos: [
          'Aquí cabe la dirección de cualquier objeto, también la de la partícula. [Con `p.yo = p`](caso:un-circulo) una de sus palabras lleva a su propia cabecera y el contador sube a 2, así que al borrar `p` todavía queda uno, y la partícula sigue ocupando sus 96 bytes sin que ningún nombre llegue a ella. Dos objetos que se guarden el uno al otro acaban igual.',
        ],
      },
    ],
  },

  orden: {
    apartados: [
      {
        parrafos: [
          'Se lee `01 00`, un byte por campo. Los huecos se cuentan desde cero, así que el primer campo que se puso está en el 1, que es el de `x`, y el segundo, en el 0, que es el de `v`.',
        ],
      },
      {
        titulo: 'Para qué hace falta',
        parrafos: [
          'Los huecos van en el orden de [los nombres de la clase](nombres), y un diccionario de Python tiene que dar las claves en el orden en que se añadieron.{datos §3.2.7.1} Sin estos bytes, en `p.__dict__` saldría `v` antes que `x`, y al guardar la partícula con `json.dumps(vars(p))`, también.',
        ],
      },
      {
        titulo: 'Quitar `x` y volver a ponerla',
        parrafos: [
          '[Al borrarla](caso:borrar-un-campo) desaparece su byte y queda el de `v`. Cuando vuelve va al hueco de siempre, pero su byte se añade al final, y en el diccionario saldrá la segunda. Si solo se le cambia el valor, sin borrarla, aquí no se toca nada.',
        ],
      },
    ],
  },

  relleno: {
    apartados: [
      {
        parrafos: [
          'La partícula necesita 88 bytes, y CPython reparte la memoria en trozos de 16, de 32, de 48 y así de 16 en 16. El más pequeño en el que cabe es el de 96, y [sobran ocho](caso:lo-que-mide).',
        ],
      },
      {
        titulo: 'El tercer campo no cuesta nada',
        parrafos: [
          'Una clase con tres campos aparta cuatro huecos, el último ocupa justo los ocho bytes que aquí sobran, y sus objetos miden los mismos 96. Con un campo son 80, y con cuatro o con cinco, 112. `getsizeof` contesta 48 en todos los casos.',
        ],
      },
      {
        titulo: 'Qué se gana con los múltiplos de 16',
        parrafos: [
          'Si todas las direcciones lo son, sus cuatro últimos bits valen siempre cero y se pueden usar para otra cosa. [Las dos palabras del recolector](anterior) guardan ahí sus marcas.',
        ],
      },
    ],
  },

  delante: {
    apartados: [
      {
        parrafos: [
          'La memoria de la partícula empieza 32 bytes antes de lo que dice `id(p)`, con cuatro direcciones que solo usan unas pocas partes de CPython. Quien las necesita coge la dirección de siempre y resta.',
        ],
      },
      {
        titulo: 'Qué lleva cada objeto',
        parrafos: [
          'Un número no lleva ninguna. Una lista lleva las dos del recolector, [`_gc_next`](siguiente) y [`_gc_prev`](anterior), y [con `__slots__`](caso:con-slots) a la partícula también le quedan solo esas. Las otras dos, [la de las referencias débiles](debiles) y [la del diccionario](diccionario), valen cero mientras nadie las necesite.',
        ],
      },
      {
        titulo: 'Detrás habrían estorbado',
        parrafos: [
          'A los 16 bytes del principio empieza lo propio de cada tipo, y hay mucho código escrito contando con eso. Puestas delante no mueven nada, y [el contador](contador) está siempre en el 0, lleve el objeto estas palabras o no.',
        ],
      },
      {
        titulo: 'Han ido llegando',
        parrafos: [
          'Hasta la 3.10 solo estaban las del recolector. La 3.11 puso delante el diccionario, para encontrarlo siempre a la misma distancia, y la 3.12, las referencias débiles.{sitios «Pre-header»}',
        ],
      },
    ],
  },

  debiles: {
    apartados: [
      {
        parrafos: [
          'A veces hace falta poder encontrar un objeto sin obligarlo a seguir vivo. [`w = weakref.ref(p)`](caso:una-referencia-debil) crea otro objeto, pequeño, que sabe dónde está la partícula, y la partícula apunta en esta palabra dónde está él. El contador no se mueve.',
        ],
      },
      {
        titulo: 'Por qué se apuntan el uno al otro',
        parrafos: [
          'Al borrar `p` la partícula se destruye, y en su sitio puede aparecer otra en la línea siguiente. Si `w` siguiera con la misma dirección, `w()` daría la nueva. Por eso [la función que la destruye](destruir) viene aquí antes de soltar los campos, encuentra la referencia y la vacía, y `w()` pasa a dar `None`.',
        ],
      },
      {
        titulo: 'Puede haber más de una',
        parrafos: [
          'Si se pide otra, `weakref.ref(p)` devuelve la misma. Si se le pasa además una función a la que avisar, crea una distinta cada vez, y todas quedan en una lista que empieza en esta palabra.',
        ],
      },
      {
        titulo: 'Quién no la admite',
        parrafos: [
          "`weakref.ref(5)` falla con `cannot create weak reference to 'int' object`, y con un `str`, una tupla, una lista o un diccionario ocurre lo mismo, porque no tienen esta palabra y sin ella no habría manera de avisar a nadie. [Con `__slots__`](caso:con-slots) tampoco la tiene la partícula.",
        ],
      },
      {
        titulo: 'Una caché que no estorbe',
        parrafos: [
          'Es uno de sus usos principales.{debiles principio} La caché guarda los objetos grandes por si alguien los vuelve a pedir, y deja que se vayan en cuanto no los usa nadie más.',
        ],
      },
    ],
  },

  diccionario: {
    apartados: [
      {
        parrafos: [
          'Los campos se leen y se escriben en [los huecos](valores), así que mientras nadie pida el diccionario no hay ninguno, y aquí se lee un cero.',
        ],
      },
      {
        titulo: 'Al escribir `p.__dict__`',
        parrafos: [
          "[Se crea en ese momento](caso:pedir-el-diccionario), y su dirección se queda apuntada en esta palabra. Los valores siguen en la partícula y el diccionario los usa desde allí, así que al escribir `p.__dict__['x'] = 7.5` cambia también `p.x`.",
        ],
      },
      {
        titulo: 'Lo que deja `vars(p)`',
        parrafos: [
          '`vars(p)` es otra manera de pedirlo. `getsizeof` le pone 88 bytes, pero cuenta también los tres huecos, que ya estaban, y de memoria nueva son 64. Como no se va hasta que se vaya la partícula, llamar una vez a `vars` con cada una de un millón, aunque sea para escribirlas en un archivo, deja 64 MB más ocupados.',
        ],
      },
      {
        titulo: 'Cuando se queda con todo',
        parrafos: [
          'En una partícula con tres huecos no cabe [un cuarto campo](caso:el-cuarto-campo), y los cuatro pasan entonces a un diccionario de 272 bytes. Aunque después se borren dos, los que quedan ya no vuelven a los huecos. [Al cambiarla de clase](caso:otra-clase) ocurre lo mismo.',
        ],
      },
      {
        titulo: 'Desde el programa no se nota',
        parrafos: [
          '`p.x` sigue dando 0.5 y `getsizeof(p)` sigue diciendo 48. Entre el objeto y su diccionario, esa partícula ocupa ahora 368 bytes, mientras que sus compañeras siguen en 96.',
        ],
      },
    ],
  },

  siguiente: {
    apartados: [
      {
        parrafos: [
          'El recolector tiene en una lista a todos los objetos que vigila, y la lista está hecha con ellos mismos. Desde aquí se va al siguiente, que en el dibujo es `b`, y desde [la palabra de al lado](anterior), al anterior, que es `a`.',
        ],
      },
      {
        titulo: 'Salir sin buscar',
        parrafos: [
          '[Antes de destruir la partícula](caso:salir-de-la-lista) hay que sacarla. Ella sabe quiénes son sus dos vecinos, y basta con escribir en ellos para que se unan, así que da igual que en la lista haya cien objetos o cien millones.',
        ],
      },
      {
        titulo: 'El cero dice que no está',
        parrafos: [
          'Es lo que mira `gc.is_tracked`. Una tupla de números tiene también estas dos palabras y las tiene a cero, porque con ella no se puede cerrar ningún círculo y no hace falta vigilarla.',
        ],
      },
      {
        titulo: 'Otra cola con la misma palabra',
        parrafos: [
          'Cuando [una cadena muy larga](destruir) se destruye poco a poco, los objetos que esperan su turno ya han salido de la lista. Como esta palabra les sobra, CPython los engancha por ella.{destruye `_PyTrash_thread_deposit_object`}',
        ],
      },
    ],
  },

  anterior: {
    apartados: [
      {
        parrafos: [
          'Lleva a `a`, el objeto que va antes en la lista. Para recorrerla bastaría con [`_gc_next`](siguiente), pero al sacar a la partícula hay que escribir en el de antes, y sin esta dirección habría que buscarlo desde el principio.',
        ],
      },
      {
        titulo: 'Una cuenta donde había una dirección',
        parrafos: [
          'Durante una recolección hace falta [una copia del contador](caso:buscar-el-circulo) en la que ir restando, y en lugar de pedir memoria para ella se escribe encima de esta dirección. Mientras tanto la lista solo se puede recorrer hacia delante, y al terminar se vuelven a poner las que había.{recolector «Optimization: reusing fields to save memory»}',
        ],
      },
      {
        titulo: 'Qué se sabe cuando queda un 0',
        parrafos: [
          'Que todas las referencias a la partícula salen de objetos que el recolector está mirando, y en este caso, de ella misma. Si fueran de otro habría que comprobar todavía que ese otro no esté vivo, porque entonces la partícula también lo estaría.',
        ],
      },
      {
        titulo: 'El bit de `__del__`',
        parrafos: [
          'En los dos últimos bits de esta palabra caben dos marcas. Una se pone al llamar al `__del__` del objeto, y con ella CPython sabe que [no tiene que llamarlo otra vez](caso:guardarse-al-morir).{recolector «Optimization: reusing fields to save memory»}',
        ],
      },
    ],
  },

  recorrer: {
    apartados: [
      {
        parrafos: [
          'Mirando los bytes de un objeto no se sabe cuáles son direcciones de otros. Esta función lo sabe, y los va nombrando. En la partícula son tres, el 3, el 0.5 y su clase, los mismos que devuelve `gc.get_referents(p)`.',
        ],
      },
      {
        titulo: 'Así se encuentra un círculo',
        parrafos: [
          '[El recolector la llama con cada objeto](caso:buscar-el-circulo), y por cada uno que nombra resta uno en [la copia de su contador](anterior). Como la partícula que se guarda a sí misma está entre los nombrados, su copia baja de 1 a 0, y con eso se sabe que desde fuera no la tiene nadie.',
        ],
      },
      {
        titulo: 'Si se olvida de alguno',
        parrafos: [
          'Una extensión escrita en C trae la suya. Si se calla una referencia, la cuenta se queda corta y parece que a ese objeto lo tiene alguien de fuera, así que el círculo no se recoge nunca. Nombrar de más es peor, porque se acaba destruyendo algo que todavía se usa.',
        ],
      },
      {
        titulo: 'En `int` hay un cero',
        parrafos: [
          'Un entero no se refiere a nadie, y como el recolector no tiene que vigilarlo, [el 5](cinco) no lleva nada delante.',
        ],
      },
    ],
  },

  cinco: {
    apartados: [
      {
        parrafos: [
          'Empieza por 16 bytes de cabecera, como la partícula, detrás van [una etiqueta](etiqueta) y [un dígito](digito), y delante no hay nada. Debajo está la cuenta de cuánto vale, con la etiqueta partida en los tres datos que lleva.',
        ],
      },
      {
        titulo: 'Siempre el mismo',
        parrafos: [
          'Los enteros de −5 a 256 están hechos desde que arranca Python, y en cualquier sitio del programa donde salga un 5 es este. [Una lista con un millón de cincos](caso:una-referencia-a-un-cinco) son ocho millones de bytes en direcciones, y todas llevan a los mismos 28.',
        ],
      },
      {
        titulo: 'El 257 se crea y se destruye',
        parrafos: [
          '[Nace con el contador a 1 y sin ninguna marca](caso:un-257), y cuando se queda sin nadie deja su sitio libre. Si entonces se crea un 258 puede caer en la misma dirección, y dos números distintos habrán tenido el mismo `id`, uno después del otro.',
        ],
      },
      {
        titulo: 'Cuánto es del número',
        parrafos: [
          'De los 28 bytes, 16 son cabecera y ocho, etiqueta. Al 5 le quedan cuatro, los mismos que tiene un `int` de C.',
        ],
      },
    ],
  },

  'contador-del-cinco': {
    apartados: [
      {
        parrafos: [
          'Nadie ha contado 3\u202f221\u202f225\u202f472 referencias. Es el número con el que nace un objeto que no se va a destruir, y CPython, cuando lee uno tan alto, ni suma ni resta. A los objetos así los llama inmortales.',
        ],
      },
      {
        titulo: 'Un millón de referencias más',
        parrafos: [
          '[Ligar un nombre o llenar una lista de cincos](caso:una-referencia-a-un-cinco) no cambia ni un byte de aquí. En [un 257](caso:un-257), que es un objeto corriente, cada nombre nuevo suma uno, igual que en [la partícula](contador).',
        ],
      },
      {
        titulo: 'Por qué tres veces 2³⁰',
        parrafos: [
          'Se toma por inmortal a todo el que llegue a 2³¹, y en cuatro bytes cabe algo menos de 2³². 3 · 2³⁰ está justo en medio, de manera que [una extensión antigua](caso:sumar-sin-mirar), que suma y resta sin mirar, puede equivocarse unos mil millones de veces en cualquiera de los dos sentidos antes de que se note.{cuentas comentario sobre `_Py_IMMORTAL_INITIAL_REFCNT`}',
        ],
      },
      {
        titulo: 'Lo dice un solo bit',
        parrafos: [
          'Los números de 2³¹ en adelante son los que tienen a 1 el primero de los 32 bits. Leídos como un entero con signo salen negativos, así que basta con preguntar si el contador es menor que cero.{cuentas `_Py_IsImmortal`}',
        ],
      },
    ],
  },

  'desborde-del-cinco': {
    apartados: [
      {
        parrafos: [
          'El contador de un 5 empieza ya a tres cuartas partes de lo que cabe, y a una extensión que sume sin mirar le bastan 2³⁰ sumas para darle la vuelta.',
        ],
      },
      {
        titulo: 'Lo que hace la última',
        parrafos: [
          '[Los cuatro bytes pasan de `ff ff ff ff` a `00 00 00 00`](caso:sumar-sin-mirar), y el uno que se lleva cae en el byte siguiente, que es el primero de estos dos. Si no estuvieran habría caído en [las marcas](marcas-del-cinco), que pasarían de 5 a 6, y el 5 dejaría de decir que es inmortal.',
        ],
      },
      {
        titulo: 'Con el contador a cero',
        parrafos: [
          'El 5 parece entonces un objeto corriente. El próximo que lo coja pondrá un 1, al soltarlo quedará otra vez un 0, y CPython irá a destruirlo. Lo que pasa después lo arregla [la función de `int`](marcas-del-cinco).',
        ],
      },
    ],
  },

  'marcas-del-cinco': {
    apartados: [
      {
        parrafos: [
          '5 es 101 en binario, así que hay dos bits puestos. El que vale 4 dice que el objeto venía dentro del ejecutable y que su memoria no se puede devolver, y el que vale 1, que es inmortal.{cuentas `_Py_STATICALLY_ALLOCATED_FLAG`}',
        ],
      },
      {
        titulo: 'Que también sea un 5 es casualidad',
        parrafos: ['En `None`, en el 3 y en `True` se lee el mismo número.'],
      },
      {
        titulo: 'Un 5 que vuelve a ser inmortal',
        parrafos: [
          'Si [una extensión ha dejado el contador a cero](caso:sumar-sin-mirar), el siguiente que coja el 5 y lo suelte pondrá en marcha [su destrucción](destruir). La función de `int` mira [la etiqueta](etiqueta), ve que es de los que vienen hechos y, en lugar de liberarlo, le pone otra vez el contador alto.{sumas `long_dealloc`} De las marcas vuelve solo la de inmortal, y donde había un 5 queda un 1.',
        ],
      },
    ],
  },

  'tipo-del-cinco': {
    apartados: [
      {
        parrafos: [
          'Lleva a `int`, que es otra clase, con [su cabecera](cabecera-de-la-clase) y su fila de funciones. Que los doce bytes que vienen después son un número solo se sabe por esta dirección.',
        ],
      },
      {
        titulo: '`True` es un 1 con otro tipo',
        parrafos: [
          '[En los bytes de `True`](caso:uno-y-true) se leen el mismo contador, las mismas marcas y el mismo dígito que en un 1, y aquí, la dirección de `bool`. Como `bool` hereda de `int` usa sus mismas funciones para sumar, y `True + True` da 2. En [la etiqueta](etiqueta) hay un 8 en vez de un 12, porque la señal de que un entero viene hecho solo la llevan los que son `int` y nada más.',
        ],
      },
      {
        titulo: 'El tipo va con el objeto',
        parrafos: [
          'Un nombre puede llevar ahora a un 5 y más tarde a un texto, porque en el nombre no pone de qué tipo es. Lo dice el objeto, y hay que venir a leerlo cada vez que se usa.',
        ],
      },
      {
        titulo: '`int` no cuenta a los suyos',
        parrafos: [
          'Cada [partícula](puntero-al-tipo) es una referencia más a su clase. `int` viene con el ejecutable y también es inmortal, así que crear un entero no escribe nada en ella.',
        ],
      },
    ],
  },

  etiqueta: {
    apartados: [
      {
        parrafos: [
          'Tres datos comparten esta palabra. Los dos bits de abajo dicen el signo, el tercero dice si es un entero de los que vienen hechos, y del cuarto en adelante está cuántos [dígitos](digito) tiene.{enteros «Long integer representation»}',
        ],
      },
      {
        titulo: 'De dónde sale el 12',
        parrafos: [
          'Un dígito son 8, porque ese 1 está en el cuarto bit. La marca de los que vienen hechos suma 4, y el signo positivo no suma nada. [En el −5](caso:el-signo) el signo suma 2 y la etiqueta es 14. El 0 no tiene ningún dígito y su signo se apunta con un 1, así que le sale un 5.',
        ],
      },
      {
        titulo: 'Para qué van juntos',
        parrafos: [
          'Si la etiqueta es menor que 16, el número tiene un dígito como mucho.{enteros `_PyLong_IsCompact`} Con esa comparación CPython sabe que puede sumar dos enteros con la suma del procesador, y deja la de dígito a dígito, con sus acarreos, para cuando alguno de los dos es más grande.{sumas `long_add`}',
        ],
      },
      {
        titulo: 'El dígito no tiene signo',
        parrafos: [
          'En el del −5 hay también un 5. Entre los dos objetos cambia un bit de esta palabra, y nada más.',
        ],
      },
    ],
  },

  digito: {
    apartados: [
      {
        parrafos: [
          'Aquí está el 5, en los cuatro bytes `05 00 00 00`, que son los que usaría un `int` de C. Con un número que no cabe, en C hay que buscar otro tipo, y aquí se pone otro dígito detrás y se apunta en [la etiqueta](etiqueta).',
        ],
      },
      {
        titulo: 'Treinta bits de treinta y dos',
        parrafos: [
          'Un dígito llega [hasta 2³⁰−1](caso:dos-elevado-a-treinta), y los dos bits de arriba se dejan libres. Al multiplicar dos dígitos sale un número de 60 bits como mucho, y en un registro de 64 queda sitio para sumarle lo que se llevaba de la cuenta anterior.{enteros «Parameters of the integer representation»}',
        ],
      },
      {
        titulo: 'Como nuestras cifras, en otra base',
        parrafos: [
          'Nosotros escribimos 1234 con cuatro cifras, y cada una vale diez veces más que la de su derecha. Aquí cada dígito vale 2³⁰ veces más que el anterior, y se guarda primero el pequeño, así que 2³⁰ son dos dígitos, un 0 y un 1. El objeto crece cuatro bytes, hasta 32.',
        ],
      },
      {
        titulo: 'Hasta dónde puede crecer',
        parrafos: [
          '2¹⁰⁰⁰ tiene 34 dígitos y ocupa 160 bytes. No hay un tope en el lenguaje, y un programa puede seguir mientras le quede memoria, con cuentas cada vez más lentas.',
        ],
      },
    ],
  },
};
