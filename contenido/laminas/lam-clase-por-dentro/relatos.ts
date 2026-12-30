import type { Relato } from '#dominio/anatomia/relato.ts';

export const OBRAS = {
  cpp23: '07-spec-2023-wg21-cpp23-n4950',
  itanium: '06-2026-itanium-cxx-abi',
  abi: 'system-v-2025-amd64-psabi',
  guia: '07-guide-2026-isocpp-core-guidelines',
  historia: '05-1993-stroustrup-hopl2-history-of-cpp-1979-1991',
  preguntas: '07-guide-2026-stroustrup-faq',
} as const;

export const RELATOS: Readonly<Record<string, Relato>> = {
  clase: {
    apartados: [
      {
        parrafos: [
          'Así escribe `Racion` quien programa. De cada una se guardan una fracción, unos gramos y si ya se ha servido, y en el mismo sitio está lo que se puede hacer con ella.',
          'En un programa de C, esas dos cosas van por separado, los datos en una `struct` y las funciones que los tocan en otra parte. Como cualquier línea puede cambiar los datos por su cuenta, el día que aparece una ración de 0 gramos hay que buscar por todo el programa quién ha sido.',
        ],
      },
      {
        titulo: 'Al compilar, cada línea acaba en un sitio',
        parrafos: [
          'De los miembros salen los bytes de [cada ración](objeto), mientras que las funciones y el contador van [al ejecutable](programa), una sola vez para todas. De `public` y `private` no sale nada, porque solo las lee el compilador. [Sigue cada línea](caso:que-queda) y verás dónde cae.',
        ],
      },
      {
        titulo: 'Quien la usa tiene que incluirla entera',
        parrafos: [
          'El compilador saca de aquí cuánto mide una ración y a qué distancia del principio está cada miembro. Lo primero le hace falta para reservar sitio, y lo segundo, para escribir [el 12](programa/servir) de una instrucción. Por eso la clase completa, con lo privado también, va en el archivo que incluyen los demás, aunque desde fuera no se pueda tocar.',
        ],
      },
      {
        titulo: 'Si cualquier valor vale, basta con una `struct`',
        parrafos: [
          'Un punto con una `x` y una `y` acepta cualquier pareja de números, así que no hay nada que prometer ni que esconder, y se escribe con todo a la vista.{guia C.2}',
        ],
      },
    ],
  },

  'clase/invariante': {
    apartados: [
      {
        parrafos: [
          'Es una promesa sobre los datos que se cumple desde que la ración existe hasta que muere. Dice que los gramos son más de 0 y que la fracción no tiene un 0 abajo, y a una promesa así se la llama invariante.{guia C.2}',
        ],
      },
      {
        titulo: 'Solo tres funciones pueden romperla',
        parrafos: [
          '[El constructor](clase/constructor) la deja puesta y [las otras dos](clase/funciones) la respetan. Como los miembros son privados, no hay que vigilar a nadie más, por grande que sea el programa.',
          'La mitad de la fracción llega ya cumplida, porque no se puede hacer una `Fraccion` con un 0 [abajo](objeto/parte/den), y así `Racion` solo tiene que mirar [los gramos](objeto/gramos).',
        ],
      },
      {
        titulo: 'Lo prometido no se vuelve a preguntar',
        parrafos: [
          'Una función que divida entre el denominador puede hacerlo sin mirar antes si es un 0. Si hay diez funciones así, son diez comprobaciones que no hay que escribir y que nadie se puede olvidar de poner.',
        ],
      },
      {
        titulo: 'El compilador no la lee',
        parrafos: [
          'Está en un comentario, y se lo salta. Lo que la hace cierta es el `if` del constructor, y si alguien [pone los dieciséis bytes a cero](caso:por-detras) sin pasar por él, lo que se lee aquí es mentira y `servir()` trabaja igual que antes, porque no lo mira.',
          'El fallo saldrá más tarde, en la primera división entre ese 0, lejos de la línea que borró los bytes.',
        ],
      },
    ],
  },

  'clase/acceso': {
    apartados: [
      {
        parrafos: [
          'Estas dos palabras reparten los nombres de la clase. Lo que hay debajo de `public:` se puede escribir en cualquier parte del programa, y lo que hay debajo de `private:`, solo dentro de la clase y en las funciones que ella haya nombrado como amigas.{cpp23 §11.8.1, párr. 1, p. 304}',
          'Sin ellas, [la promesa](clase/invariante) dependería de que nadie se equivocara en ninguna línea del programa. Con ellas basta con leer el [constructor](clase/constructor) y [dos funciones](clase/funciones).',
        ],
      },
      {
        titulo: 'Se mira al compilar, y después nunca más',
        parrafos: [
          'Cada vez que el compilador lee un nombre comprueba si desde ahí se puede usar, y por eso [`comida.gramos_ = 0;`](caso:por-detras) no compila si se escribe fuera de la clase. Una vez hecho el programa ya no lo comprueba nadie. [De estas dos palabras no sale ni un byte](caso:que-queda), así que quien llega con una dirección en vez de con un nombre escribe donde quiere.',
        ],
      },
      {
        titulo: 'El permiso es de la clase, y no de cada ración',
        parrafos: [
          'Una función de `Racion` puede leer los `gramos_` de cualquier otra ración que le pasen. Si solo pudiera leer los de la suya, no habría manera de escribir una que comparase dos.',
        ],
      },
      {
        titulo: 'Una `class` empieza privada, y una `struct`, pública',
        parrafos: [
          'Es lo que vale mientras no se escriba ninguna de las dos palabras.{cpp23 §11.8.1, párr. 3, p. 304} En qué orden se pongan le da igual al compilador, aunque se suele empezar por lo público, que es lo que busca quien va a usar la clase.{guia NL.16}',
        ],
      },
      {
        titulo: 'La idea viene de un ordenador de Cambridge',
        parrafos: [
          'Stroustrup había trabajado en sistemas operativos, y pensó `private` a partir de la protección que tenía aquella máquina, el CAP. La regla es que nadie puede darse permiso a sí mismo, porque solo lo da quien escribe la clase.{historia §2.4.7, p. 14}',
        ],
      },
    ],
  },

  'clase/constructor': {
    apartados: [
      {
        parrafos: [
          'Es la función que se ejecuta al crear una ración. Se llama como la clase y no devuelve nada.',
          'En C, una `struct` se puede declarar y usar sin haberla rellenado, con lo que hubiera antes en esa memoria. Para hacer una ración nueva, en cambio, el compilador obliga a pasar por aquí, y aquí se piden la fracción y los gramos.',
        ],
      },
      {
        titulo: 'Primero nacen los miembros',
        parrafos: [
          'Se hacen [uno a uno, en el orden en que están declarados](caso:nacer), y solo después se ejecuta lo que hay entre las llaves.{cpp23 §11.9.3, párr. 13, p. 317} Por eso, cuando el `if` mira los gramos, ya están guardados en [su sitio](objeto/gramos).',
        ],
      },
      {
        titulo: 'Con 0 gramos no llega a haber ración',
        parrafos: [
          '[El `if` lanza una excepción](caso:sin-gramos) y el constructor no termina. Como una ración empieza a existir cuando acaba su constructor,{cpp23 §6.7.3, párr. 1, p. 64} quien la pidió recibe la excepción y no se queda con ninguna a medias en la mano. La fracción sí estaba hecha, y se destruye por el camino.{cpp23 §14.3, párr. 3, p. 455}',
        ],
      },
      {
        titulo: 'Se comprueba una vez, y no en cada llamada',
        parrafos: [
          'El precio es una comparación por ración, mientras que [una función de C](en-c) que quisiera estar segura tendría que hacerla todas las veces que la llamaran.',
          'Que el constructor vaya antes que nada es de las primeras garantías que tuvo el lenguaje. En 1980 se llamaba `new()`, y ya se aseguraba que se ejecutaba antes que cualquier otro uso del objeto.{historia §2.3, p. 7}',
        ],
      },
    ],
  },

  'clase/funciones': {
    apartados: [
      {
        parrafos: [
          'Son lo que se le puede pedir a una ración. `servir()` la marca como servida y `servida()` dice si ya lo está, y desde fuera no hay otra manera de llegar a los miembros privados.',
        ],
      },
      {
        titulo: 'Hablan de la ración que va delante del punto',
        parrafos: [
          'Dentro solo pone `servida_`, sin decir de cuál. El compilador lo lee como `(*this).servida_`,{cpp23 §11.4.3, párr. 2, p. 275} y en [`comida.servir()`](caso:servir) ese `this` es la dirección de `comida`, que llega por [`rdi`](programa/rdi).',
        ],
      },
      {
        titulo: 'La del `const` promete no escribir',
        parrafos: [
          '[Preguntar](caso:preguntar) no cambia nada, y el compilador lo hace cumplir, porque con un `servida_ = false;` ahí dentro no compilaría. La promesa le sirve a quien tiene una ración que no se puede tocar. Con una `const Racion` se puede llamar a `servida()`, pero no a `servir()`.',
        ],
      },
      {
        titulo: 'Con un millón de raciones sigue habiendo dos',
        parrafos: [
          'Se guardan [aparte](programa), con el resto de las instrucciones, porque lo que hacen es igual para todas y lo único que cambia es sobre cuál lo hacen.',
        ],
      },
    ],
  },

  'clase/estatico': {
    apartados: [
      {
        parrafos: [
          'Cuántas raciones se han creado es un dato que ninguna de ellas puede llevar, porque si cada una guardara su cuenta habría que corregirlas todas cada vez que naciera otra. `static` dice que esta variable es de la clase, y que hay una sola.{cpp23 §11.4.9.3, párr. 1, p. 289}',
        ],
      },
      {
        titulo: 'Se escribe aquí y acaba en otra parte',
        parrafos: [
          'Va entre los miembros, pero en los dieciséis bytes de una ración no la vas a encontrar. [Sigue su línea](caso:que-queda) y llegas [a las variables globales](programa/creadas).',
          'El `inline` permite ponerle el 0 en este mismo sitio aunque la clase se incluya en muchos archivos. Sin él habría que escribir `int Racion::creadas_ = 0;` en uno solo de ellos.{cpp23 §11.4.9.3, párrs. 3 y 4, p. 290}',
        ],
      },
      {
        titulo: 'Las copias no cuentan',
        parrafos: [
          'El 1 lo suma la última línea del [constructor](clase/constructor), así que [si antes ha saltado la excepción](caso:sin-gramos) el número se queda como estaba. [Al copiar una ración](caso:una-copia) tampoco sube, porque de copiar se encarga otro constructor, que escribe el compilador y que va miembro a miembro sin sumar nada.{cpp23 §11.4.5.3, párr. 14, p. 280}',
          'Tampoco hay ninguna línea que reste 1 cuando una ración muere. Para saber cuántas quedan habría que sumar también las copias y descontar a cada una que se acaba.',
        ],
      },
    ],
  },

  objeto: {
    apartados: [
      {
        parrafos: [
          'Una ración de verdad, con sus números, son dieciséis bytes seguidos. La [fracción](objeto/parte) son dos `int` de cuatro bytes, que hacen ocho, y con los cuatro de los [gramos](objeto/gramos) y el del [`bool`](objeto/servida) van trece. Los tres que faltan son [relleno](objeto/relleno).',
        ],
      },
      {
        titulo: 'Antes del constructor solo hay sitio',
        parrafos: [
          'Los dieciséis bytes están reservados [desde antes de que empiece](caso:nacer), con lo que hubiera ahí, y no son una ración hasta que termina.{cpp23 §6.7.3, párr. 1, p. 64}',
        ],
      },
      {
        titulo: 'Servir una no cambia la otra',
        parrafos: [
          '[La cena](caso:otra-racion) tiene sus propios dieciséis bytes en otra dirección. Da igual que una ración esté en la pila, entre las variables globales, en la memoria que da `new` o dentro de otro objeto, porque en los cuatro sitios se reparte de la misma manera.',
        ],
      },
      {
        titulo: 'En los bytes no pone de qué clase son',
        parrafos: [
          'Tampoco cuáles son privados. Eso lo sabía el compilador y se quedó en [la clase](clase), así que [quien escriba aquí a mano](caso:por-detras) no encuentra ninguna puerta.',
        ],
      },
    ],
  },

  'objeto/parte': {
    apartados: [
      {
        parrafos: [
          'Los ocho primeros bytes son una `Fraccion` entera, los mismos que ocuparía suelta, metida dentro de la ración. A un objeto que está dentro de otro se le llama subobjeto.{cpp23 §6.7.2, párr. 2, p. 62}',
        ],
      },
      {
        titulo: 'No hay ningún puntero de por medio',
        parrafos: [
          'En Java, un campo así guardaría una referencia, y para leer la fracción habría que ir a buscarla a otro sitio de la memoria. Como aquí está dentro de la ración, quien tiene una tiene la otra.',
        ],
      },
      {
        titulo: 'Las dos empiezan en el mismo byte',
        parrafos: [
          'Es el primer miembro, así que un `Racion*` y un `Fraccion*` pueden llevar el mismo número y señalar a dos cosas distintas. Las distingue el tipo, que dice cuántos bytes hay que mirar.',
          'Los miembros se colocan en el orden en que se declaran, cada uno más adelante que el anterior.{cpp23 §11.4.1, párr. 20, p. 273} Con [`gramos_`](objeto/gramos) escrito antes, la fracción empezaría en el byte 4.',
        ],
      },
      {
        titulo: 'Llega ya comprobada',
        parrafos: [
          '[Nace la primera](caso:nacer), copiada de una `Fraccion` que ya pasó por su propio constructor, y por eso `Racion` no vuelve a mirar el [número de abajo](objeto/parte/den).',
        ],
      },
    ],
  },

  'objeto/parte/num': {
    apartados: [
      {
        parrafos: [
          'Es el número de arriba de la fracción, un 3. En un `int` ocupa cuatro bytes, `03 00 00 00`, porque un x86-64 guarda primero el byte que menos vale, y como el 3 cabe entero en ese, los otros tres son ceros.',
        ],
      },
      {
        titulo: 'Para leerlo no hay que sumar nada',
        parrafos: [
          'Va al principio de la fracción, que va al principio de la ración, así que está justo en la dirección que llega en [`rdi`](programa/rdi).',
        ],
      },
      {
        titulo: 'Arriba sí puede haber un 0',
        parrafos: [
          'Una fracción con un 0 arriba es correcta y vale 0. La promesa solo habla del [número de abajo](objeto/parte/den), y arriba cabe cualquier `int`. [En la cena](caso:otra-racion), que es 1/2, hay un 1.',
        ],
      },
    ],
  },

  'objeto/parte/den': {
    apartados: [
      {
        parrafos: [
          'Es el número de abajo, otro `int`, a 4 bytes del principio. Aquí no puede haber un 0, porque 3 entre 0 no es ningún número.',
        ],
      },
      {
        titulo: 'Lo mira una vez el constructor de la fracción',
        parrafos: [
          '[Al de `Racion`](clase/constructor) le llega la fracción ya hecha y se fía, porque si hay una `Fraccion` es que alguien comprobó este número al crearla.',
        ],
      },
      {
        titulo: 'A la memoria le da igual que sea un 0',
        parrafos: [
          '[Un `memset`](caso:por-detras) lo pone, y compila. GCC avisa con `-Wall` de que se está borrando un objeto de una clase, aunque Clang no dice nada, y las guías piden que nadie rellene objetos así.{guia C.90}',
          'A partir de ahí, la primera división entre este número es comportamiento indefinido,{cpp23 §7.6.5, párr. 4, p. 145} y en un x86-64 el programa se para.',
        ],
      },
    ],
  },

  'objeto/gramos': {
    apartados: [
      {
        parrafos: [
          'Guarda cuántos gramos hay que repartir. Es un `int` y está a 8 bytes del principio, justo detrás de la [fracción](objeto/parte).',
        ],
      },
      {
        titulo: 'Un 250 cabe en un byte, y un 400 ya no',
        parrafos: [
          'En hexadecimal, 250 es `fa`, 15 × 16 + 10, y los otros tres bytes son ceros. [Los 400 de la cena](caso:otra-racion) se escriben `90 01`, con 144 en el primer byte y un 1 en el segundo, que vale por 256.',
        ],
      },
      {
        titulo: 'Con `unsigned`, un −3 pasaría por bueno',
        parrafos: [
          'De que haya más de 0 se ocupa la propia `Racion`, y [con un 0 no llega a haber ración](caso:sin-gramos). Declararlos `unsigned` parece que lo arregla y lo empeora, porque un −3 se convertiría en 4 294 967 293, que es más de 0, y [la comprobación](clase/constructor) lo daría por bueno.',
        ],
      },
      {
        titulo: 'Después de nacer solo los cambia otra ración entera',
        parrafos: [
          '[El constructor](caso:nacer) los escribe y ninguna función de `Racion` los vuelve a tocar por separado. Con `comida = cena;` sí pasan de 250 a 400, porque el compilador ha puesto por su cuenta una función que copia una ración entera sobre otra. La promesa sigue en pie, ya que la cena también la cumplía, y para comprobarlo no ha hecho falta mirar el resto del programa.',
        ],
      },
    ],
  },

  'objeto/servida': {
    apartados: [
      {
        parrafos: [
          'Dice si la ración ya ha salido a la mesa. Es un `bool`, ocupa el byte 12 y guarda un 0 o un 1.',
          'Con un bit bastaría, pero a un `bool` se le tiene que poder señalar con un puntero, y en la memoria quien tiene dirección es el byte.{cpp23 §6.7.1, párr. 1, p. 61}',
        ],
      },
      {
        titulo: 'El primer 0 se pone solo',
        parrafos: [
          'Está escrito en su declaración, `bool servida_ = false;`, y se guarda [al nacer la ración](caso:nacer) sin que el constructor lo nombre.',
        ],
      },
      {
        titulo: 'Servirla dos veces no se nota',
        parrafos: [
          '[`servir()`](caso:servir) escribe un 1 y [`servida()`](caso:preguntar) lo lee. La segunda vez, el 1 cae encima de otro 1, así que aquí no se puede leer cuántas veces se ha servido.',
        ],
      },
      {
        titulo: 'Si cambia de sitio, hay que volver a compilar',
        parrafos: [
          'El 12 está escrito dentro de [las instrucciones](programa/servir) de quien usa este byte. Si mañana se añade otro `int` delante pasará a ser el 16, y un archivo que se quede sin compilar seguirá escribiendo en el 12, que entonces será del `int` nuevo.',
        ],
      },
    ],
  },

  'objeto/relleno': {
    apartados: [
      {
        parrafos: [
          'Detrás del [`bool`](objeto/servida) quedan tres bytes que no son de nadie. No tienen nombre, y ninguna línea de la clase los pide.',
        ],
      },
      {
        titulo: 'Están para la ración siguiente',
        parrafos: [
          'En un array [van una detrás de otra](caso:la-siguiente). Si cada una midiera 13 bytes, la segunda empezaría en el 13, y ahí no puede empezar un `int`, que tiene que estar en un múltiplo de 4. Con tres más empieza en el 16.',
          'La regla dice que un objeto mide siempre un múltiplo de lo que pide el más exigente de sus miembros,{abi §3.1.2, p. 19} y en la ración son los `int`, que piden 4.',
        ],
      },
      {
        titulo: 'En un millón de raciones son 3 MB',
        parrafos: [
          'Tres de cada dieciséis bytes se guardan y se leen para nada. Subir `servida_` al principio no los quita, porque harían falta justo detrás del `bool` para que la [fracción](objeto/parte) empezara en el 4.',
        ],
      },
      {
        titulo: 'Dentro puede haber cualquier cosa',
        parrafos: [
          'Nadie promete lo que guardan,{abi §3.1.2, p. 19} y por eso no vale comparar dos raciones con `memcmp`. Aunque todos los miembros lleven los mismos números, estos tres bytes pueden ser distintos.',
        ],
      },
    ],
  },

  programa: {
    apartados: [
      {
        parrafos: [
          'En el ejecutable está lo que no cambia de una ración a otra. [Las funciones](programa/servir) son las mismas para todas, y [el contador](programa/creadas) es de todas.',
        ],
      },
      {
        titulo: 'Diez bytes sirven para un millón de raciones',
        parrafos: [
          'Cada función son cinco bytes, cuatro de la primera instrucción y uno del `retq`. Si cada ración llevara las dos dentro, un millón de raciones tendrían diez millones de bytes de instrucciones repetidas.',
        ],
      },
      {
        titulo: 'A cambio, hay que decirles para cuál trabajan',
        parrafos: [
          'Una función que es de todas no puede saber quién la ha llamado, así que en cada llamada se le pasa la dirección de la ración. Para eso está [`rdi`](programa/rdi).',
        ],
      },
      {
        titulo: 'Con el punto parece que la función está dentro',
        parrafos: [
          'A `comida.servir()` se llega con el mismo punto que a un dato de un `struct`, y es fácil creer que cada ración lleva la suya. [Sirve la cena](caso:otra-racion) y mira las instrucciones, que son las mismas y en el mismo sitio.',
        ],
      },
    ],
  },

  'programa/creadas': {
    apartados: [
      {
        parrafos: [
          'Es el contador que se declaró [en la clase](clase/estatico), cuatro bytes entre las variables globales que empiezan en 0, en una zona que se llama `.bss`. En el archivo no ocupan sitio, porque como valen 0 basta con apuntar cuántos hacen falta, y el sistema da esa memoria ya a cero cuando arranca el programa.',
        ],
      },
      {
        titulo: 'Existe aunque no haya ninguna ración',
        parrafos: [
          'Está desde que el programa arranca,{cpp23 §11.4.9.3, nota 2, p. 290} mientras que un [`servida_`](objeto/servida) no existe hasta que hay una ración donde ponerlo.',
        ],
      },
      {
        titulo: 'Sube justo antes de que acabe el constructor',
        parrafos: [
          '[Es lo último que se hace](caso:nacer), y por eso [si lanza](caso:sin-gramos) el número se queda igual. [Con una copia](caso:una-copia) tampoco cambia, porque no pasa por ese constructor.',
        ],
      },
      {
        titulo: 'Con dos hilos se puede perder una cuenta',
        parrafos: [
          'Estos cuatro bytes los comparten raciones que no tienen nada que ver entre sí. Si dos hilos crean una cada uno a la vez, puede que los dos lean el mismo número, le sumen 1 y escriban lo mismo, y entonces hay dos raciones más y el contador solo ha subido una.',
        ],
      },
    ],
  },

  'programa/rdi': {
    apartados: [
      {
        parrafos: [
          'Es un registro del procesador, una casilla de 8 bytes. En Linux, quien llama a una función deja en ella el primer argumento.{abi §3.2.3, p. 26}',
          'En `comida.servir()` no hay nada entre los paréntesis, y aun así [viaja una dirección](caso:servir), la de `comida`, porque el ABI de C++ la pasa como si fuera el primer parámetro.{itanium §3.1.2.1} Dentro de la función se llama `this`.',
        ],
      },
      {
        titulo: 'Entre la comida y la cena solo cambia este número',
        parrafos: [
          '[Al servir la cena](caso:otra-racion), la llamada se compila igual y [la función](programa/servir) es la misma. Lo que hay en esta casilla es lo que decide en qué ración cae el 1.',
        ],
      },
      {
        titulo: 'Con un puntero nulo se entra, y falla dentro',
        parrafos: [
          '[Un puntero nulo](caso:con-un-nulo) es un 0, y con un 0 en esta casilla el salto se hace igual. Sin optimizar, el programa se para al escribir el 1. Con `-O1`, GCC ve que nadie va a leerlo y quita la escritura, así que acaba como si hubiera servido algo. Las dos cosas valen, porque una función miembro solo se puede llamar para un objeto de su clase{cpp23 §11.4.3, párr. 1, p. 275} y sin él la norma no promete nada.',
        ],
      },
      {
        titulo: '`this` es más viejo que las referencias',
        parrafos: [
          'Por eso es un puntero y se usa con una flecha. Cuando Stroustrup lo puso, el lenguaje todavía no las tenía, y el nombre lo tomó de Simula.{preguntas «Why is this not a reference?»}',
        ],
      },
    ],
  },

  'programa/servir': {
    apartados: [
      {
        parrafos: [
          'De `servida_ = true;` quedan dos instrucciones. `movb $0x1,0xc(%rdi)` escribe un 1 en la dirección de [`rdi`](programa/rdi) más 12, y `retq` vuelve.',
          'El 12, que en hexadecimal es `0xc`, es el sitio de [`servida_`](objeto/servida). El compilador lo ha contado al leer la clase y lo deja escrito en la instrucción.',
        ],
      },
      {
        titulo: 'De los dieciséis bytes toca uno',
        parrafos: [
          '[Llega la dirección, se le suman 12](caso:servir) y el 1 cae en ese byte, sin leer ninguno de los otros quince.',
        ],
      },
      {
        titulo: 'Un fallo en la dirección 12 delata un puntero nulo',
        parrafos: [
          '[Con un 0 en `rdi`](caso:con-un-nulo), 0 más 12 es 12. Esa dirección no es de nadie, el sistema para el programa y LLDB, el depurador de Clang, dice que ha fallado al escribir en `0xc`. Un número tan pequeño viene casi siempre de un puntero nulo, y además dice a qué miembro se iba.',
        ],
      },
      {
        titulo: 'En su nombre va también el de la clase',
        parrafos: [
          'Puede haber un `servir` en cada clase, pero el enlazador solo compara nombres sueltos, así que el compilador mete la clase dentro del nombre y [se lee por trozos](caso:los-nombres). `6Racion` son seis letras, `6servir`, otras seis, y la `v` dice que no recibe nada.{itanium §5.1.2}',
        ],
      },
      {
        titulo: 'Al optimizar, la llamada puede desaparecer',
        parrafos: [
          'Si el cuerpo está a la vista, el compilador suele poner la instrucción en el sitio de la llamada, con el 12 ya sumado, y no se salta a ninguna parte.',
        ],
      },
    ],
  },

  'programa/servida': {
    apartados: [
      {
        parrafos: [
          'De `return servida_;` queda una instrucción que lee el byte 12 y lo deja en `eax`, que es donde se recoge lo que devuelve una función.{abi §3.2.3, p. 28} Detrás va el mismo `retq` para volver.',
        ],
      },
      {
        titulo: 'Lee un byte y entrega cuatro',
        parrafos: [
          '[Entra una dirección y sale un 1](caso:preguntar), sin que en [la ración](objeto/servida) cambie nada. Como `eax` tiene cuatro bytes y el `bool`, uno, `movzbl` copia ese y pone a cero los otros tres, para que no quede nada de lo que hubiera antes.',
        ],
      },
      {
        titulo: 'Del `const` solo queda una letra',
        parrafos: [
          'El que hay [en la clase](clase/funciones) ha llegado hasta el nombre, donde es [la `K`](caso:los-nombres), y en las instrucciones no está. Que dentro no se escribe se comprobó al compilar, así que no hace falta volver a mirarlo.',
        ],
      },
    ],
  },

  'en-c': {
    apartados: [
      {
        parrafos: [
          '`void racion_servir(struct racion *esta)` hace lo mismo que [`servir()`](programa/servir), con la dirección de la ración a la vista, como primer parámetro.',
        ],
      },
      {
        titulo: 'Que sea una clase no ha añadido ninguna instrucción',
        parrafos: [
          '[Ponlas una al lado de la otra](caso:en-c). Son las mismas dos, con el mismo 12, porque lo que C++ pone en [`rdi`](programa/rdi) sin decirlo, C lo escribe.',
        ],
      },
      {
        titulo: 'Nadie impide servir una ración de 0 gramos',
        parrafos: [
          'Tampoco una `struct` que no se ha rellenado. Se puede escribir una función `racion_crear` que lo mire, pero habrá que acordarse de usarla siempre, y [el constructor](clase/constructor) no se puede saltar.',
        ],
      },
      {
        titulo: 'Las primeras clases se traducían a C',
        parrafos: [
          'En 1979 las leía un preprocesador llamado Cpre, que las convertía en C, y eso era lo que se compilaba.{historia §2, p. 4}',
        ],
      },
    ],
  },
};
