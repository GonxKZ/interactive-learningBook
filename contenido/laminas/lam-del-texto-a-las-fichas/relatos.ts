/**
 * Lo que se lee de cada pieza de la línea. Los cortes, los estados y las consultas salen de los pasos `camina`,
 * `camina-corta` y `casillas` de `ejemplos/gramaticas/de-l`, y lo que dice L de cada error, de L. Una prueba lo compara.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  nystrom: '06-2021-nystrom-crafting-interpreters-04-scanning',
  pfenning: '06-2014-cmu-15411-pfenning-07-lexical-analysis',
  mogensen: '06-2010-mogensen-basics-of-compiler-design',
  cs143: '06-2012-stanford-cs143-04-lexical-analysis',
  hoare: '05-1973-hoare-hints-on-programming-language-design',
  holub: '06-1990-holub-compiler-design-in-c',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  texto: {
    apartados: [
      {
        parrafos: [
          'Quien sabe L lee aquí que, si la partícula está por debajo del suelo y sigue bajando, hay que hacer algo. En el archivo no pone eso. Hay 31 números, uno por carácter, y ninguno dice si con él empieza una palabra o se acaba. La `s` es un 115, la `i` es un 105 y cada espacio es un 32.',
          'Partir la línea es averiguar dónde van los cortes. Lo hace [el autómata](automata) [leyendo los caracteres de uno en uno](caso:cortar-la-linea), de izquierda a derecha, y sin saber nada de partículas ni de suelos.',
        ],
      },
      {
        titulo: 'Con las palabras cambiadas de sitio',
        parrafos: [
          'Para cortar da igual que la línea diga algo. [Barajando las palabras](caso:revueltas) queda `{p < si 0.0 .vy y 0.0 y. <p`, que no quiere decir nada, y salen las mismas trece fichas sin una sola queja. Las quejas empiezan en la etapa siguiente, que es la que mira en qué orden están.',
        ],
      },
      {
        titulo: 'Un carácter que L no usa',
        parrafos: [
          'Quien viene de C puede escribir [`n & m`](caso:nadie-la-conoce). En L no hay ninguna ficha que empiece por una `&`, de modo que ahí no se puede cortar nada y tampoco hay a qué volver.',
          'Lo más fácil sería parar ahí. L prefiere apuntar el error, saltarse ese carácter y seguir por el siguiente, y así, si en la línea de abajo hay un `$`, salen los dos a la vez. Tiene su riesgo, porque quien se salta un carácter a ciegas puede acabar protestando de otros que estaban bien.{mogensen §2.9, p. 40}',
        ],
      },
      {
        titulo: 'La comilla que falta',
        parrafos: [
          'Detrás de unas comillas todo es texto hasta que vienen otras. Si [las segundas se olvidan](caso:comillas-sin-cerrar), el `;` también es texto, y lo sería el resto del programa si L no obligara a acabar cada texto en su línea. Gracias a eso el descuido se queda en un renglón. El error señala la comilla que abre, que es la única que se sabe dónde está, y para poder seguir se supone que la otra iba justo antes del `;`.',
        ],
      },
    ],
  },

  huecos: {
    apartados: [
      {
        parrafos: [
          'De los 31 caracteres, doce son espacios. Cuatro van delante, y los otros ocho, entre una palabra y otra. Se leen como los demás, con la misma tabla, y encajan con la última regla del léxico, que es la única de la que no salen fichas.',
          'Se tiran aquí para que nadie se tenga que acordar de ellos después.{pfenning p. L7.1} Para la gramática, una comparación es una suma, un `<` y otra suma. Si los espacios llegaran hasta ella tendría que ser una suma, puede que un hueco, un `<`, puede que otro hueco y otra suma, y lo mismo pasaría con las demás reglas.',
        ],
      },
      {
        titulo: 'Cuáles se pueden quitar',
        parrafos: [
          'Los de [alrededor de cada `<` y el de delante de la `{`](caso:los-que-sobran) están para que se lea mejor. Son cinco, y sin ellos salen las mismas trece fichas, solo que en otra columna. Los cuatro del sangrado tampoco hacen falta.',
          'Los otros tres separan palabras. [Sin el de detrás de `si`](caso:sin-ninguno), la `p` es una letra más y sale un nombre de tres, `sip`. A la segunda `y` le pasa lo mismo con la `p` que tiene al lado. Son once fichas, todas bien cortadas, y el programa ya no dice lo que decía.',
          'El de delante de esa `y` es un caso raro. La tabla no lo necesita, porque un número no puede seguir con una `y`, pero L sí lo pide. Ante un `0.0y` contesta que eso no es un número ni un nombre, y pregunta si se quería multiplicar.',
        ],
      },
      {
        titulo: 'Un comentario es otro hueco',
        parrafos: [
          'Con [una `#` delante](caso:comentada) la línea entera encaja con esa misma regla, los 31 caracteres de una vez. No sale ninguna ficha, y para las etapas siguientes es como si no estuviera escrita.',
          'También desaparece la `{` del final, y eso es fácil de olvidar. La `}` que cerraba el `si`, dos líneas más abajo, pasa a cerrar la función, y es ahí donde L da el error.',
        ],
      },
      {
        titulo: 'Cuando no separaban nada',
        parrafos: [
          'En el primer FORTRAN los espacios no contaban en ningún sitio, y se podía escribir `D I M E N S I O N`.{cs143 p. 13} Un bucle empezaba con `DO 17 I = 1, 10`. Si se olvidaba la coma, lo que leía el compilador era `DO17I = 110`, que guarda un 110 en una variable que nadie había mencionado antes, y el bucle desaparecía sin que nadie protestara.{hoare §13.5, p. 11}',
        ],
      },
    ],
  },

  automata: {
    apartados: [
      {
        parrafos: [
          'L tiene siete reglas para formar fichas, y en cada sitio de la línea podría valer cualquiera. Probarlas una detrás de otra sería leer lo mismo siete veces. En vez de eso se juntan todas en una tabla que las va siguiendo a la vez, y a una tabla así se la llama autómata finito.{mogensen §2.9, p. 36}',
          'La tabla tiene 57 filas, que se llaman estados y aquí son los bloques del fondo. Los 47 más altos son los que valen, es decir, que si se para en uno de ellos lo leído es una ficha o un hueco. En los otros diez, todavía no.',
        ],
      },
      {
        titulo: 'Leer una letra es mirar una casilla',
        parrafos: [
          'Todo empieza en la fila 0. [Con `si`](caso:letra-a-letra), la `s` lleva a la 20, y la `i`, de la 20 a la 37. Después viene un espacio, y en la 37 esa casilla está vacía. No hay por dónde seguir, y ahí se corta.',
          'Cada carácter cuesta una consulta, por complicadas que sean las reglas. El que obliga a parar se mira dos veces, porque luego vuelve a leerse como principio de lo siguiente. La línea se parte en 22 trozos, trece fichas y nueve huecos, y con todos menos el último se mira un carácter de más. Son 31 y otras 21, que hacen 52 consultas.',
        ],
      },
      {
        titulo: 'De lo leído no queda nada apuntado',
        parrafos: [
          'La `n` de `sino` lleva al estado 17, y la de `no` también. [Desde ahí las dos palabras siguen igual](caso:el-mismo-sitio), porque a las dos les falta una `o`. Que en una se hubieran leído tres letras y en la otra una sola no está escrito en ninguna parte.',
          'Esa falta de memoria es lo que lo hace tan rápido, y también le pone un límite. Para saber si cada paréntesis abierto tiene el suyo cerrado hay que llevar la cuenta, y con un número fijo de estados no se puede contar hasta donde haga falta. De eso se encarga la gramática.',
        ],
      },
      {
        titulo: 'La mayor parte es de las palabras reservadas',
        parrafos: [
          'Además de las 57 filas hay 91 columnas, una por cada tramo del alfabeto que las reglas no parten. Son 5187 casillas, y solo 1842 tienen algo. Muchas columnas son iguales de arriba abajo, porque para cortar da lo mismo una `b` que una `h` o una `ñ`. Un programa que genere estas tablas puede juntarlas, y de las 91 quedarían 35.{holub §2.4.6, pp. 65 y 67}',
          'Si se quita la regla de las palabras reservadas, que son catorce y se siguen letra a letra, la tabla baja a 23 filas y 72 columnas. En los lenguajes que tienen muchas se suele hacer eso. Se cortan como un nombre cualquiera, y después se mira en una lista si el nombre es una de ellas.{mogensen §2.9.1, pp. 41 y 42}',
        ],
      },
      {
        titulo: 'Sin tabla también se puede',
        parrafos: [
          'El compilador de C de GCC no usa ninguna. Tiene un programa escrito a mano, de más de 2500 líneas, que mira la letra que viene y decide qué hacer. Comprobar que algo así está bien cuesta mucho, y a GCC le ayuda que lo use tanta gente.{cs143 p. 4}',
          'El que lleva este libro para L tampoco la usa. Prueba sus reglas una por una en cada sitio, y en programas tan cortos el trabajo de más no se nota. A cambio, esas reglas pueden admitir lo que está mal escrito para luego explicarlo. Se queda con `007` entero y contesta que ese número empieza por cero, mientras que de la tabla salen [tres enteros seguidos](caso:ceros-delante), y el error no llega hasta la gramática.',
        ],
      },
    ],
  },

  'ultimo-bueno': {
    apartados: [
      {
        parrafos: [
          'Cuando [el autómata](automata) no tiene por dónde seguir, puede que ya haya leído de más. Por eso va dejando una marca detrás de la última letra en la que lo leído valía como ficha, y al lado apunta de qué clase era.',
          'Se corta siempre por la marca. Lo que se hubiera leído detrás se devuelve a la línea, y se empieza otra vez desde el estado 0.',
        ],
      },
      {
        titulo: 'El `0` de `0..n`',
        parrafos: [
          '[El `0` ya vale como entero](caso:volver-atras), y detrás hay un punto. Si después viniera una cifra sería un número con decimales, así que hay que leerlo, aunque `0.` por sí solo no sea nada. Lo que viene es otro punto.',
          'La marca se había quedado detrás del `0`. Ahí se corta, y lo de detrás se lee de nuevo, esta vez desde el principio. Un punto detrás de otro es un símbolo de L. Sin la marca se sabría que algo no encaja, pero no por dónde partir.{mogensen §2.9, p. 40}',
        ],
      },
      {
        titulo: 'Cuántas veces se lee lo mismo',
        parrafos: [
          'Lo normal es volver sobre un carácter, el que ha hecho parar. En `0..n` son dos. Con [unos ceros delante de un número](caso:ceros-delante) son más, porque desde cada cero se lee hasta el final por si apareciera un punto, y al no haberlo se saca un solo cero y se vuelve a empezar.',
          'Con diez ceros seguidos y un `;` hacen falta 11 consultas para el primero, 10 para el segundo y así hasta 2 para el último, que suman 65. Con mil ceros serían 501 500. Nadie escribe un programa así, salvo que quiera atascar al compilador.',
        ],
      },
      {
        titulo: 'Quedarse con lo primero que valga',
        parrafos: [
          'Sería más fácil de programar, y no haría falta ninguna marca.{pfenning p. L7.3} Pero una `s` ya es un nombre y un `0` ya es un entero. [De esta línea](caso:si-cortara-antes) saldrían diecinueve fichas de un solo carácter, y en L no se podría escribir ni un nombre de dos letras ni un número de dos cifras.',
        ],
      },
    ],
  },

  fichas: {
    apartados: [
      {
        parrafos: [
          'Una ficha es un trozo de la línea que desde aquí se trata como una sola cosa. Lleva su clase, su texto y el sitio del que salió, y con eso la etapa siguiente, que es la gramática, ya no necesita el archivo. De esta línea salen trece.',
          'Los surcos son para verlas mejor, uno por clase y en el orden en el que están las reglas. El compilador las guarda en una sola fila, una detrás de otra, y ese orden también cuenta. Sin él no se sabría [qué es cada `y`](caso:que-hay-delante).',
        ],
      },
      {
        titulo: 'Qué mira la gramática de cada una',
        parrafos: [
          'De un nombre, casi siempre le basta con la clase. La regla que dice que detrás de un punto va un nombre sirve para todos los que se le ocurran a alguien, y no tiene que explicar en cada sitio cómo se forma uno. Las letras se guardan para más tarde, cuando haya que buscar qué variable es esa `p`. Las excepciones son `y` y `o`, que [en algunos sitios son operadores](operador-y).',
          'De un símbolo o de una palabra reservada le importa cuál es. Un `<` y una `{` son de la misma clase, y donde hace falta uno no vale la otra.',
        ],
      },
      {
        titulo: 'Lo que se ahorra quien viene detrás',
        parrafos: [
          'El programa entero, `suelo.l`, tiene 268 caracteres y da 73 fichas. Son poco más de la cuarta parte, y eso que en él hay muchos nombres de una letra. En los apuntes de Pfenning se calcula que lo leído se queda más o menos en la quinta parte.{pfenning p. L7.1}',
        ],
      },
      {
        titulo: 'Todas buenas, y la frase mala',
        parrafos: [
          'Aquí se mira cada ficha por separado. [En cualquier otro orden](caso:revueltas) también serían trece, y ninguna estaría mal. Si en vez del punto de `p.y` [se escribe un espacio](caso:sin-el-punto) quedan doce, y el error no sale hasta la columna 12, donde la gramática encuentra un `<` y esperaba un valor.',
        ],
      },
      {
        titulo: 'Para qué se apunta el sitio',
        parrafos: [
          'Los errores se encuentran en todas las etapas, y casi ninguna ha visto el archivo. Si alguien [compara `p.y` con un entero](caso:un-cero-entero), quien se da cuenta es la comprobación de tipos, dos etapas después de esta. Puede señalar la línea 5 y la columna 8 porque las fichas las llevan escritas.',
        ],
      },
    ],
  },

  'reservada-si': {
    apartados: [
      {
        parrafos: [
          'La palabra `si` encaja con dos reglas a la vez. Está en la lista de las palabras de L, y también es una letra detrás de otra, que es lo único que se le pide a un nombre. Como las dos cubren los mismos dos caracteres, no se puede elegir la más larga.',
          'Decide el orden. La regla de las palabras reservadas es la primera, y en un empate gana la de más arriba.{pfenning p. L7.3} Con las dos cambiadas de sitio no habría ninguna palabra reservada, porque todas encajan también como nombres.',
        ],
      },
      {
        titulo: 'Solo cuenta si han empatado',
        parrafos: [
          '[`sino` empieza por `si` y no se corta ahí](caso:una-letra-mas), porque hay una ficha más larga. `sinónimo` y `siesta` acaban siendo dos nombres corrientes por lo mismo. Antes de preguntar qué regla va primero hay que haber leído todo lo que se pueda leer.{mogensen §2.9, p. 40}',
        ],
      },
      {
        titulo: 'Lo que se gana con reservarla',
        parrafos: [
          'Una sentencia que empieza por `si` solo puede ser de una clase, y ya se sabe que vienen una condición y una `{`. Si alguien pudiera llamar `si` a una función, al leer `si (a)` no se sabría todavía si es una pregunta o una llamada, y habría que mirar más adelante.',
        ],
      },
      {
        titulo: 'Y lo que cuesta',
        parrafos: [
          'L tiene catorce palabras que nadie más puede usar, ni siquiera donde no habría confusión. En `p.si` hay un punto delante y solo puede ser un campo, pero la ficha ya ha salido como palabra reservada y L responde que no puede ser un nombre.',
          'Con mayúscula es otra cosa. `Si` no está en la lista, así que se corta como un nombre, y L dice después que no existe y pregunta si se quería escribir `si`.',
        ],
      },
    ],
  },

  punto: {
    apartados: [
      {
        parrafos: [
          'El punto de `p.y` separa la variable de su campo. Es un símbolo de un solo carácter, y no se lleva la `y` porque en L ningún símbolo empieza por `.y`.',
        ],
      },
      {
        titulo: 'El mismo carácter, en tres fichas distintas',
        parrafos: [
          'En `p.y` es una ficha entera. En [`0..n`](caso:volver-atras) hay dos seguidos y forman una sola, el símbolo de los intervalos. En [`0.0`](real) es un carácter más del número, y no sale como ficha.',
          'No hace falta ninguna regla que los distinga. Depende de en qué estado esté el autómata cuando llega el punto. En `p.y` está en el 0, porque acaba de cortar la `p`. El segundo de los dos seguidos lo pilla en el 8, y el de `0.0`, en el 9.',
        ],
      },
      {
        titulo: 'Olvidarlo, o poner un espacio en su sitio',
        parrafos: [
          'Si no se pone nada queda `py`, un solo nombre. Son once fichas, y L dice que `py` no está declarado.',
          '[Con un espacio](caso:sin-el-punto) son dos nombres seguidos. De `p x < 0.0` L diría que entre `p` y `x` falta algo, y sería una buena pista. Pero el segundo es una `y`, que detrás de un valor quiere decir otra cosa, y el error habla del `<` que viene luego.',
        ],
      },
      {
        titulo: 'Con espacios alrededor',
        parrafos: [
          'También se puede escribir `p . y`. Nadie lo hace, aunque para L es lo mismo, porque las fichas son las mismas y lo que había entre ellas ya se ha tirado.',
        ],
      },
    ],
  },

  'campo-y': {
    apartados: [
      {
        parrafos: [
          'La `y` de `p.y` es una letra sola, en la columna 10. El autómata va del estado 0 al 12, que es el de los nombres, y se para en el espacio que viene detrás. Con [la otra `y`](operador-y) hace exactamente lo mismo, y el único dato que las distingue es la columna.',
        ],
      },
      {
        titulo: 'Quién sabe que es un campo',
        parrafos: [
          '[La gramática](caso:que-hay-delante), al encontrarse el punto que hay antes. Detrás de un punto solo puede ir un nombre, y por eso ahí una `y` es un campo venga lo que venga después.',
        ],
      },
      {
        titulo: 'Puede que ese campo no exista',
        parrafos: [
          'Con `p.z` saldrían trece fichas igual de buenas, y la frase también estaría bien. Para saber que una partícula no tiene ninguna `z` hay que haber averiguado antes que `p` es una `Particula` y qué campos lleva, y eso toca en la etapa de los tipos.',
        ],
      },
      {
        titulo: 'La de `vy` no es una ficha',
        parrafos: [
          'En la línea hay tres letras `y`, y solo dos salen sueltas. A la de `vy` se llega con una `v` ya leída, y entonces es la segunda letra de un nombre. Quien busque una variable con el buscador de un editor la encontrará también dentro de otras palabras, porque el editor mira letras. El compilador mira fichas y no se confunde.',
        ],
      },
    ],
  },

  real: {
    apartados: [
      {
        parrafos: [
          'El número `0.0` son tres caracteres y una sola ficha. Con el primer `0` ya habría un entero, y la marca se pone ahí. El punto lleva a un estado que no vale, el 24, y con el segundo `0` se llega al 39, que sí. De las dos fichas que se podían haber cortado, el `0` y el `0.0`, gana la más larga.{nystrom §4.7}',
          'Además de la clase y del sitio, esta ficha lleva el número. En el archivo solo están los códigos de tres caracteres, 48, 46 y 48, y con ellos no se puede calcular nada hasta que alguien los convierte.',
        ],
      },
      {
        titulo: '`0` y `0.0` valen lo mismo y no son lo mismo',
        parrafos: [
          'El primero es un `Ent` y el segundo un `Num`, y L no los compara. Al [quitar el punto y el otro cero](caso:un-cero-entero) la ficha cae en el surco de los enteros y nadie dice nada. La frase también está bien. El error llega con los tipos, y dice que `<` no puede con un `Num` y un `Ent`.',
        ],
      },
      {
        titulo: 'Un número con el punto en la punta',
        parrafos: [
          'L no admite `.5` ni `5.`, y pide que se escriba `0.5` o `5.0`. Si los admitiera, `1..5` se podría cortar en `1.` y `.5`, que es más largo que cortar un `1` solo, y para escribir un intervalo habría que separarlo con espacios. En Lox tampoco se puede acabar en un punto, y es por si algún día alguien quiere escribir `123.sqrt()`.{nystrom §4.6.2}',
        ],
      },
      {
        titulo: 'El signo menos no es suyo',
        parrafos: [
          'Una línea más abajo, `suelo.l` dice `-0.9`, y son dos fichas. Parece un descuido, pero está hecho a propósito. Si el signo formara parte del número, [`n-1` se cortaría en `n` y `-1`](caso:el-signo-aparte), porque `-1` es más largo que `-`, y quedarían dos valores juntos sin ninguna cuenta entre ellos.',
        ],
      },
    ],
  },

  'operador-y': {
    apartados: [
      {
        parrafos: [
          'Aquí quiere decir que se tienen que cumplir las dos condiciones. Quien corta no se entera. Para él es un nombre de una letra, igual que [el campo de antes](campo-y), porque solo mira letras y las letras son las mismas.',
        ],
      },
      {
        titulo: 'Se sabe por lo que tiene delante',
        parrafos: [
          'Delante hay [un `0.0`](caso:que-hay-delante), que ya es un valor. En L no puede haber dos valores seguidos, de modo que detrás de uno solo cabe algo que lo una con el siguiente o que acabe la expresión. Un nombre ahí no pinta nada, y si es una `y` se toma por el operador.',
          'Con [una variable que se llame `y`](caso:tres-y) hay tres seguidas en `si y < 1.0 y y > 0.0`, y se entienden las tres. La primera está donde hace falta un valor. La segunda, detrás de un `1.0`. La tercera, detrás de un operador, que siempre pide otro valor.',
        ],
      },
      {
        titulo: 'Por qué no se reservó',
        parrafos: [
          'Era lo más cómodo para quien hace el compilador, y a cambio ninguna variable se podría llamar `y`, que es como se llama la altura en casi todos los programas de este libro. Así que `y` y `o` se quedaron a medias, nombres en todas partes y operadores solo en ese sitio.',
        ],
      },
      {
        titulo: 'El error que sale por culpa de eso',
        parrafos: [
          'Si en el sitio del punto de `p.y` [hay un espacio](caso:sin-el-punto), la primera `y` se queda detrás de un valor y pasa por operador. L contesta que falta un valor después de `y`, y es verdad, aunque lo que había que arreglar estaba delante. Con una palabra que cambia de papel, un descuido pequeño puede leerse como otra frase distinta.',
        ],
      },
      {
        titulo: 'Dejárselo a quien corta',
        parrafos: [
          'Podría decidirlo él, y le bastaría con recordar la ficha anterior. Pero entonces la regla de qué puede ir detrás de qué estaría en dos sitios, un trozo aquí y el resto en la gramática, y las dos etapas se enredarían más de lo que compensa.{nystrom §4.7}',
        ],
      },
    ],
  },
};
