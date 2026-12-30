/**
 * Lo que se lee de cada pieza. Lo que contesta el programa cuando se le cambia algo, y de qué avisan GCC y Clang, está
 * grabado en `ejemplos/que-es-calcular/euclides-cambiado`.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  dpv: 'dpv-2006-ch01',
  sicp: '06-1996-abelson-sussman-sicp-2ed',
  eop: '08-book-2009-stepanov-elements-of-programming',
  leeseshia: 'lee-seshia-2025-embedded-systems-2ed',
  c23: '04-especificacion-2024-wg14-c23-n3220',
  gcc: '06-2026-gcc-using-gnu-compiler-collection',
  intel: 'intel-2025-sdm-vol2a',
  riscv: 'riscv-2026-isa-spec',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  palabras: {
    apartados: [
      {
        parrafos: [
          'Está escrita para una persona, y se nota en lo que calla. No dice dónde se apuntan los números ni cómo se divide, porque quien la lee ya sabe hacer las dos cosas. Siguiéndola al pie de la letra, [con 1071 y 462 se llega a 21](caso:la-cuenta) en tres vueltas.',
        ],
      },
      {
        titulo: 'La misma frase sirve para todas las vueltas',
        parrafos: [
          '«El segundo» es el nombre de un puesto, y por ese puesto pasan el 462, el 147 y el 21. Cada vez que se lee, la frase manda hacer una división distinta, y por eso con cuatro frases hay receta para cualquier pareja, tanto si acaba en tres vueltas como si necesita treinta.',
        ],
      },
      {
        titulo: 'Antes de Euclides solo hay problemas resueltos',
        parrafos: [
          'Los egipcios ya tenían una manera de multiplicar, pero lo que ha quedado de ella son cuentas hechas, con sus números puestos. Según Knuth, la de Euclides es la receta más antigua que se conoce escrita para dos números cualesquiera.{sicp §1.2.5, nota 42, p. 63}',
        ],
      },
      {
        titulo: 'Dónde se queda sin nada que decir',
        parrafos: [
          'No avisa de que el segundo número no puede ser un 0. Si se empieza por [1071 y 0](caso:b-es-cero), manda dividir entre 0, que es imposible, y ahí se acaban las instrucciones. Una persona se para, lo piensa y contesta 1071. Una máquina no puede pensarlo, así que [el programa](programa) tiene que llevarlo previsto.',
        ],
      },
    ],
  },

  'palabras/empieza': {
    apartados: [
      {
        parrafos: [
          'Es la única frase que se lee una sola vez. Cuando más abajo pone «[repite](palabras/repite)», se vuelve a la de [dividir](palabras/divide), porque la pareja de la vuelta siguiente sale de la propia cuenta y no hay que pedírsela a nadie.',
        ],
      },
      {
        titulo: 'Da igual cuál se ponga delante',
        parrafos: [
          'Alguno tiene que ir primero, pero la receta no dice cuál. Si [el 462 va delante](caso:el-pequeno-delante), 1071 no cabe ninguna vez y sobran los 462 enteros, de manera que la vuelta siguiente empieza con 1071 y 462. Se han puesto en orden solos. Ha costado una vuelta de más, cuatro en lugar de tres, y la respuesta es la misma.',
          'Dos números iguales, como 21 y 21, acaban en la primera vuelta, porque uno cabe en el otro una vez justa.',
        ],
      },
      {
        titulo: 'Con decimales, se cambia de unidad',
        parrafos: [
          'La receta pide números enteros. Si el suelo mide 10,71 por 4,62 metros, basta con medirlo en centímetros. De tamaño, en cambio, no hay tope, porque en [la hoja](palabras/cuenta) cabe un número todo lo largo que se quiera. Al programa [no le pasa lo mismo](caso:no-caben), porque guarda cada uno en un sitio de tamaño fijo.',
        ],
      },
    ],
  },

  'palabras/divide': {
    apartados: [
      {
        parrafos: [
          'No hay más cuentas que esta. 462 cabe dos veces en 1071, que son 924, y hasta 1071 faltan 147. Ese 147 es el resto, y es lo que se guarda. El 2 se tira, porque no vuelve a hacer falta en toda la receta.',
        ],
      },
      {
        titulo: 'Por qué basta con lo que sobra',
        parrafos: [
          'Medido en baldosas de 21, el suelo tiene 51 de largo y 22 de ancho. Quitarle al largo dos veces el ancho es quitarle 44 baldosas justas, y las 7 que quedan ocupan los 147 centímetros que sobran. Lo mismo pasaría con cualquier otra baldosa que sirviera para los dos lados, así que todo número que divide a 1071 y a 462 divide también al resto.',
          'Y al contrario. Si una baldosa cabe justa en 462 y en 147, cabe justa en dos veces 462 más 147, que es 1071. Por eso [las dos parejas comparten los mismos divisores](caso:lo-que-no-cambia), y buscar el mayor de los que dividen a 462 y a 147 es buscar el de 1071 y 462.',
        ],
      },
      {
        titulo: 'Una división son varias restas de golpe',
        parrafos: [
          'A 1071 se le puede quitar 462 una vez, y quedan 609, y otra más, y quedan 147. La receta también sale restando, solo que con más pasos. [En C](programa/resto) una orden hace la división entera.',
        ],
      },
      {
        titulo: 'Cuando no hay nada que quepa',
        parrafos: [
          'Un 0 cabe en 1071 todas las veces que se quiera y siguen sobrando 1071, así que dividir [entre 0](caso:b-es-cero) no tiene respuesta. Con [un número negativo](caso:uno-negativo) tampoco se entiende qué es caber, y para seguir hace falta una regla. La que tiene C deja al final un signo menos.',
        ],
      },
    ],
  },

  'palabras/para': {
    apartados: [
      {
        parrafos: [
          'Se mira en cuanto se sabe el resto, una vez por vuelta, y es el único punto en el que la receta elige. Si es un 0, [ya está la respuesta](palabras/respuesta), y si es cualquier otro número, [hay que seguir](palabras/repite).',
        ],
      },
      {
        titulo: 'Tarde o temprano sale un 0',
        parrafos: [
          'Lo que sobra es siempre menor que el segundo número, porque si sobrara tanto como él cabría otra vez. Ese resto es el segundo de la vuelta que viene, así que en el segundo puesto los números van a menos, 462, 147, 21. Son enteros y ninguno baja de 0, de modo que por fuerza se llega a él.',
        ],
      },
      {
        titulo: 'Con medidas que no son enteras puede no salir nunca',
        parrafos: [
          'Un suelo de 1 metro de ancho y tan largo como la diagonal de un cuadrado de 1 metro no se puede llenar con baldosas cuadradas iguales, por pequeñas que se hagan. Siempre sobra una tira, y la receta sigue cortando sin llegar al final.{eop §5.4, teorema 5.2, p. 75}',
        ],
      },
      {
        titulo: 'Seis vueltas para 21 y 13',
        parrafos: [
          'Si el segundo cabe una sola vez, la vuelta adelanta muy poco. A [21 y 13](caso:el-mas-lento) les pasa en todas menos en la última, y no hay otra pareja más pequeña, con el mayor delante, que necesite tantas. El último resto antes del 0 es un 1, y eso quiere decir que los dos no compartían ningún divisor mayor. La baldosa más grande para ese suelo mide 1 centímetro.',
        ],
      },
    ],
  },

  'palabras/respuesta': {
    apartados: [
      {
        parrafos: [
          'El resto acaba de salir 0, y la respuesta es el número entre el que se ha dividido. La última división ha sido 147 entre 21, así que es el 21. El programa la devuelve [en `a`](programa/devolver), que era el primero, porque no se entera de ese 0 [hasta que los dos han cambiado de sitio](dibujo/salida).',
        ],
      },
      {
        titulo: 'Más grande no hay ninguno',
        parrafos: [
          '21 divide a 147, porque no ha sobrado nada, y se divide a sí mismo. Un número más grande no puede dividir a 21, y por eso no hay ninguno mayor que divida a los dos. Como [las parejas anteriores comparten los mismos divisores](caso:lo-que-no-cambia), tampoco lo hay para 1071 y 462.',
        ],
      },
      {
        titulo: 'Cómo se comprueba con un lápiz',
        parrafos: [
          'El 1071 es 51 veces 21, y el 462, 22 veces 21. Falta ver si 51 y 22 todavía comparten algo. El 51 es 3 × 17 y el 22 es 2 × 11, sin ningún factor en común, así que la baldosa no se puede agrandar.',
        ],
      },
      {
        titulo: 'Un truco que a veces falla',
        parrafos: [
          'Hay quien recuerda la respuesta como «el último resto que no es 0». En la cuenta de 1071 y 462 funciona, porque el 21 fue el resto de la segunda vuelta. En la de 462 y 231 no hay de dónde sacarlo. El 231 cabe dos veces justas, en toda la cuenta no ha habido más resto que un 0, y la respuesta es 231.',
        ],
      },
    ],
  },

  'palabras/repite': {
    apartados: [
      {
        parrafos: [
          'Se repiten las frases, pero con otros números. El segundo pasa a ser el primero, el resto pasa a ser el segundo, y al que iba primero no se le vuelve a mirar.',
        ],
      },
      {
        titulo: 'El orden de los dos importa',
        parrafos: [
          'De la primera vuelta quedan 462 y 147. Si se apuntaran al revés, 147 y 462, la división siguiente no adelantaría nada, porque 462 no cabe en 147 y vuelven a sobrar 147. [La pareja se repetiría una y otra vez](caso:al-reves), y con ella la cuenta. Con el mayor delante, en cambio, cada división tiene algo que quitar.',
        ],
      },
      {
        titulo: 'Queda el mismo problema, más pequeño',
        parrafos: [
          'Después de cortar dos cuadrados de 462 queda sin embaldosar una tira de 462 por 147. La baldosa que llene esa tira llena también los dos cuadrados, porque cabe justa en 462, así que de ellos ya no hay que preocuparse. La receta puede [empezar otra vez](palabras/empieza) como si nadie hubiera hecho nada antes.',
        ],
      },
    ],
  },

  'palabras/cuenta': {
    apartados: [
      {
        parrafos: [
          'Aquí no se borra nada. Cada vuelta escribe una fila debajo de la anterior, y al acabar están a la vista las tres divisiones, de modo que si la respuesta no convence se repasa fila a fila hasta dar con el error. [Los sitios del programa](programa/sitios) no guardan ese rastro.',
        ],
      },
      {
        titulo: 'Una fila a medio hacer',
        parrafos: [
          'Los dos primeros números se copian de la fila de arriba y el tercero hay que calcularlo. Mientras falte el resto, la vuelta está sin terminar. [Paso a paso](caso:la-cuenta) se ve aparecer cada uno a su tiempo. Se enseñan las tres últimas filas, y [con 21 y 13](caso:el-mas-lento), que necesitan seis, las primeras dejan de verse.',
        ],
      },
      {
        titulo: 'Nadie ha mandado apuntar nada',
        parrafos: [
          'Ninguna de las cuatro frases nombra esta hoja. Si intentas seguirlas de cabeza verás enseguida para qué sirve, porque tendrás que acordarte de dos números mientras calculas el tercero. Al programa le pasa igual, y hay que decirle [dónde guardar cada uno](programa/sitios).',
        ],
      },
    ],
  },

  dibujo: {
    apartados: [
      {
        parrafos: [
          'Una burbuja y tres flechas bastan para decir lo que hace la receta con cualquier pareja de números.',
        ],
      },
      {
        titulo: 'La misma burbuja para todas las parejas',
        parrafos: [
          'Si hubiera una burbuja para cada pareja, el dibujo no se terminaría nunca, porque parejas hay infinitas. Se dibuja una sola, y aparte se lleva apuntado lo que valen `a` y `b`, que cambian al seguir las flechas. Un dibujo así, con burbujas y con variables, es una máquina de estados extendida.{leeseshia §3.4, p. 60}',
        ],
      },
      {
        titulo: 'Cómo se recorre',
        parrafos: [
          'Se entra por [la flecha que viene de fuera](dibujo/inicio) y se mira cuánto vale `b`. Si no es 0 se sigue [la que vuelve](dibujo/vuelta), y si es 0, [la que sale](dibujo/salida). Nunca hay que elegir, porque un número es 0 o no lo es, y para cada caso hay una flecha. Para 1071 y 462 [se da la vuelta tres veces y se sale](caso:la-cuenta).',
        ],
      },
      {
        titulo: 'Lo que se deja sin decir',
        parrafos: [
          'Pone `a mod b`, que es lo que sobra al dividir `a` entre `b`, y no explica cómo se divide. Mientras los dos sean positivos solo hay una manera. Si uno es negativo hay más, porque −18 es 12 × −2 y 6 más, y también 12 × −1 y 6 menos, así que pueden sobrar 6 o −6. La cuenta de [12 y −18](caso:uno-negativo) acaba en −6 porque aquí se divide como en C. De la otra manera, el mismo dibujo contestaría 6.',
          'Tampoco dice dónde están apuntados los números. Por eso le vale lo mismo a quien tenga un lápiz que a quien vaya a escribir [un programa](programa), y a cambio se ve de un vistazo algo que en [las palabras](palabras) hay que ir siguiendo: solo se repite una cosa, y hay un único sitio por donde salir.',
        ],
      },
    ],
  },

  'dibujo/inicio': {
    apartados: [
      {
        parrafos: [
          'Es la única que no sale de [la burbuja](dibujo/burbuja). Se sigue una vez, antes de que haya pasado nada, y deja en `a` y en `b` los dos números del principio. Lee y Seshia los escriben encima de ella.{leeseshia §3.4, p. 61}',
        ],
      },
      {
        titulo: 'Otros números, el mismo dibujo',
        parrafos: [
          'Para empezar con [462 y 1071](caso:el-pequeno-delante), con [1071 y 0](caso:b-es-cero) o con los dos que se te ocurran, solo cambia lo que trae esta flecha. La burbuja, [la condición](dibujo/vuelta/guarda) y [la cuenta](dibujo/vuelta/accion) se quedan como están.',
        ],
      },
      {
        titulo: 'Donde se les puede quitar el signo',
        parrafos: [
          'De [12 y −18](caso:uno-negativo), dividiendo como en C, sale −6, y el máximo común divisor es 6. Como 18 y −18 se pueden dividir entre los mismos números, bastaría con que esta flecha los dejara a los dos sin signo antes de entrar. Dentro no habría que tocar nada, y ya no importaría [de qué manera se divide](dibujo).',
        ],
      },
      {
        titulo: 'La primera pregunta necesita un número',
        parrafos: [
          'Con una sola burbuja parece que esta flecha sobra, porque no hay otro sitio donde empezar. Pero sin ella `b` no valdría nada todavía, y nadie podría contestar si es 0 o no.',
        ],
      },
    ],
  },

  'dibujo/burbuja': {
    apartados: [
      {
        parrafos: [
          'Es la pausa entre [una vuelta](dibujo/vuelta) y la siguiente. Los dos números ya son los nuevos y todavía no se ha [mirado si hay que seguir](dibujo/vuelta/guarda).',
        ],
      },
      {
        titulo: 'Lo que se cumple siempre que se pasa por aquí',
        parrafos: [
          'Los números que dividen a la vez a 1071 y a 462 son 1, 3, 7 y 21. Una vuelta después hay 462 y 147, y [los que dividen a los dos vuelven a ser esos cuatro](caso:lo-que-no-cambia). Pasa lo mismo cada vez que se llega a la burbuja, y por eso el mayor de la última pareja, que se ve sin hacer cuentas, es también el de la primera.',
        ],
      },
      {
        titulo: 'A mitad de vuelta deja de cumplirse',
        parrafos: [
          'El programa hace la vuelta a trozos. Después de `a = b;` y antes de `b = resto;` [hay un 462 en cada sitio](caso:una-vuelta-despacio), y dos números iguales comparten todos sus divisores, también el 2, que no divide a 1071. Quien se asomara justo entonces pensaría que la cuenta se ha estropeado, cuando una orden más tarde vuelve a estar bien. Para comprobar algo hay que esperar a que la vuelta termine.',
        ],
      },
    ],
  },

  'dibujo/vuelta': {
    apartados: [
      {
        parrafos: [
          'Sale de [la burbuja](dibujo/burbuja) y acaba en la misma burbuja, como si no hubiera servido de nada. Lo que ha cambiado son los números, porque se salió con 1071 y 462 y se vuelve con 462 y 147.',
        ],
      },
      {
        titulo: 'Primero se mira y después se hace',
        parrafos: [
          'Lleva dos cosas escritas. A un lado está [la condición](dibujo/vuelta/guarda), que decide si se puede seguir, y al otro [lo que pasa al seguirla](dibujo/vuelta/accion). Si la condición no se cumple, no se toca nada.',
        ],
      },
      {
        titulo: 'Una pareja pequeña puede dar más vueltas que una grande',
        parrafos: [
          '[1071 y 462](caso:la-cuenta) dan tres vueltas, y [los mismos al revés](caso:el-pequeno-delante), cuatro. Si [el segundo es un 0](caso:b-es-cero), no hay ninguna. En cambio, [21 y 13](caso:el-mas-lento) necesitan seis.',
        ],
      },
      {
        titulo: 'Nunca son muchas',
        parrafos: [
          'Si el mayor va delante, cada dos vueltas el primer número se queda en menos de la mitad.{dpv §1.2.3, p. 30} El 1071 ha pasado a 147 en dos. Partiéndolo once veces por la mitad ya baja de 1, así que ninguna pareja de 1071 con otro más pequeño puede dar más de veintidós vueltas. Probándolas todas, ninguna pasa de once, que son las que dan, por ejemplo, 1071 y 662.',
        ],
      },
    ],
  },

  'dibujo/vuelta/guarda': {
    apartados: [
      {
        parrafos: [
          'La pregunta es siempre la misma y el número va cambiando. El 462 no es 0, el 147 tampoco y el 21 tampoco, y las tres veces se da otra vuelta. A la cuarta hay un 0, y esta flecha ya no se puede seguir. La condición que lleva una flecha se llama guarda, porque es la que deja pasar o no.{leeseshia §3.3.1, p. 49}',
        ],
      },
      {
        titulo: 'Por qué mira `b` y no el resto',
        parrafos: [
          '[Con palabras](palabras/para) se mira el resto, que acaba de salir de la división. Aquí se pregunta antes de dividir, cuando el resto todavía no existe, y lo que hace falta saber es si la división se puede hacer. Si en `b` hay un 0, no se puede.',
        ],
      },
      {
        titulo: 'El fallo llega cuando ya se tenía la respuesta',
        parrafos: [
          '[Sin esta condición](caso:sin-la-guarda) las tres primeras vueltas salen bien y dejan un 21 en `a`. La cuarta lo estropea, porque tiene que dividir 21 entre 0, y lo que ocurre entonces depende del procesador.',
        ],
      },
      {
        titulo: '«Distinto de 0» y «mayor que 0» no son lo mismo',
        parrafos: [
          'A 1071 y 462 les daría igual, porque sus restos nunca bajan de 0. En [12 y −18](caso:uno-negativo) se nota. Como −18 no es mayor que 0, `b > 0` no dejaría dar ni una vuelta, y la respuesta sería 12, que no divide a 18.',
        ],
      },
    ],
  },

  'dibujo/vuelta/accion': {
    apartados: [
      {
        parrafos: [
          'Se lee «`a` pasa a valer lo que valía `b`, y `b`, lo que sobra al dividir lo que valía `a` entre lo que valía `b`». Los dos puntos delante del igual avisan de que es un cambio. Un igual a secas diría que las dos cosas ya valen lo mismo.',
        ],
      },
      {
        titulo: 'Los dos a la vez',
        parrafos: [
          'Lo de la derecha se calcula entero con los números viejos, 462 por un lado y `1071 mod 462`, que es 147, por el otro, y solo entonces entra cada uno en su sitio. [En C](programa/pasar) los cambios van de uno en uno, y el 1071 se perdería antes de haber dividido si no se [guardara primero el resto](programa/resto).',
        ],
      },
      {
        titulo: 'Dos acciones seguidas darían otra cosa',
        parrafos: [
          'Cuando una flecha lleva varias acciones, en los dibujos de Lee y Seshia se hacen en orden, y cada una se encuentra lo que ha dejado la anterior.{leeseshia §3.4, p. 61} Con `a := b` y detrás `b := a mod b`, la segunda dividiría 462 entre 462 y dejaría un 0, que es [lo que le pasa al programa sin `resto`](caso:sin-guardar-el-resto). Por eso aquí hay una sola, con los dos nombres a la izquierda.',
        ],
      },
      {
        titulo: 'Un programa también puede hacerlo de una vez',
        parrafos: [
          'En Python, que es otro lenguaje, la orden `a, b = b, a % b` cambia los dos a la vez, como la flecha, y no hace falta guardar nada aparte.',
        ],
      },
    ],
  },

  'dibujo/salida': {
    apartados: [
      {
        parrafos: [
          'Su condición es la contraria de [la otra](dibujo/vuelta/guarda), y entre las dos no dejan ningún caso sin flecha. Esta se sigue una sola vez.',
        ],
      },
      {
        titulo: 'Por qué llega una vuelta después que las palabras',
        parrafos: [
          '[Con palabras](palabras/para) se para en cuanto no sobra nada. La flecha no puede ver ese 0 mientras sea un resto, porque solo mira `b`, y no llega ahí hasta que la vuelta termina. Al terminarla, el 21 que estaba en `b` pasa a `a`, y por eso [la respuesta se lee](dibujo/final) en `a`.',
        ],
      },
      {
        titulo: 'Un 0 delante cuesta una vuelta',
        parrafos: [
          'De [1071 y 0](caso:b-es-cero) se sale sin dar ni una vuelta. De 0 y 1071 no, porque el 0 está en `a` y nadie lo mira. 1071 cabe cero veces en 0 y sobra 0, la vuelta los deja en 1071 y 0, y entonces ya se puede salir.',
        ],
      },
      {
        titulo: 'Acabar y que se sepa',
        parrafos: [
          'Sin esta flecha se llegaría a 21 y 0 y ya no se podría salir de la burbuja, porque la otra pide que `b` no sea 0. La respuesta estaría dentro, pero desde fuera no se distinguiría de una cuenta que va por la mitad.',
        ],
      },
    ],
  },

  'dibujo/final': {
    apartados: [
      {
        parrafos: [
          'Dentro pone `a`, sin ningún número, porque [el dibujo](dibujo) es el mismo para todas las parejas. Al llegar aquí [desde 1071 y 462](caso:la-cuenta), `a` vale 21.',
        ],
      },
      {
        titulo: 'Basta con `a`',
        parrafos: [
          'Se llega con un 0 en `b`, y a 0 lo divide cualquier número, porque 0 es cero veces lo que sea. Los que dividen a la vez a 21 y a 0 son entonces los que dividen a 21, y de esos el mayor es el propio 21.',
        ],
      },
      {
        titulo: 'Con dos ceros no hay un mayor',
        parrafos: [
          'A 0 y a 0 los dividen el 1, el 1000 y cualquier otro, y ninguno es el último. El dibujo contesta 0, que es lo que había en `a`, sin avisar de que la pregunta no tenía respuesta. Stepanov y McJones, que al empezar cada función escriben lo que se le puede dar, dejan fuera esa pareja.{eop §5.4, p. 75}',
        ],
      },
      {
        titulo: 'Un divisor con signo menos',
        parrafos: [
          'De [12 y −18](caso:uno-negativo), dividiendo como en C, sale un −6. Los divide a los dos sin que sobre nada, igual que el 6, y ninguna vuelta ha hecho mal su división. Pero se había pedido el mayor, y entre −6 y 6 el mayor es 6.',
        ],
      },
    ],
  },

  programa: {
    apartados: [
      {
        parrafos: [
          'Va a seguirla algo que no sabe qué es «repetir» ni cuál es «el segundo». Por eso hay aquí cosas que en las otras dos no hacían falta, como [un nombre para cada número](programa/parametros), [un sitio donde guardarlo](programa/sitios) y un orden para dos cambios que [en el dibujo](dibujo/vuelta/accion) eran uno solo.',
        ],
      },
      {
        titulo: 'Hace lo que pone, aunque no tenga sentido',
        parrafos: [
          'Nadie revisa lo que se le da. Cuando [el segundo es un 0](caso:b-es-cero) acierta, porque la condición lo tenía previsto. A [12 y −18](caso:uno-negativo) les contesta −6, y si [uno de los dos no cabe](caso:no-caben), hace la cuenta con otro distinto y contesta tan tranquilo. En ningún caso dice que algo iba mal.',
        ],
      },
      {
        titulo: 'Casi igual no vale',
        parrafos: [
          'Quien lee [las palabras](palabras) entiende lo que se quería decir aunque falte algo. En un programa, [quitar un signo](caso:con-un-solo-igual) o [poner dos líneas al revés](caso:cambiadas-de-orden) da otro programa, que también se puede ejecutar y que contesta otra cosa.',
        ],
      },
    ],
  },

  'programa/parametros': {
    apartados: [
      {
        parrafos: [
          'Por aquí entran los dos números. `mcd` es el nombre de este trozo de programa, y otro trozo que necesite la cuenta escribe `mcd(1071, 462)`. A partir de ahí hay un 1071 en `a` y un 462 en `b`. Son copias, así que lo que se haga con ellas dentro no cambia los números de quien la pidió.{c23 §6.5.3.3, párr. 4, p. 75}',
        ],
      },
      {
        titulo: 'Qué hace con el pequeño delante y con un 0',
        parrafos: [
          'Si el primero es el pequeño, [la primera vuelta solo los cambia de sitio](caso:el-pequeno-delante), porque 1071 cabe 0 veces en 462 y sobran 462. Si `b` es 0, [no se da ninguna vuelta](caso:b-es-cero) y la respuesta es `a`, que es lo correcto, porque cualquier número divide a 0.',
        ],
      },
      {
        titulo: 'Con un número negativo se tuerce',
        parrafos: [
          'En C el resto lleva el signo del primero.{c23 §6.5.6, párr. 7, p. 84} Las parejas de [12 y −18](caso:uno-negativo) son (12, −18), (−18, 12), (12, −6) y (−6, 0), y contesta −6. La cuenta termina igual, pero el máximo común divisor es 6. Quien quiera admitir negativos tiene que quitarles el signo antes de empezar, en la [flecha que entra](dibujo/inicio).',
        ],
      },
      {
        titulo: 'Hasta dónde llega un `int`',
        parrafos: [
          'La palabra `int` dice que son enteros, y también cuánto sitio ocupa cada uno. En casi todos los ordenadores son 4 bytes, es decir, 32 ceros y unos, y con ellos se llega a 2 147 483 647. La norma de C, que es el documento que dice qué significa cada cosa del lenguaje, solo promete llegar a 32 767.{c23 §5.2.5.3.2, párr. 3, p. 23}',
          'Si el número es más grande, lo que pasa depende de cuándo llegue. Cuando está escrito en el propio programa, como en `mcd(4294967301, 3)`, el compilador, que es quien traduce el C a las órdenes del procesador, lo ve y avisa. Cuando llega con el programa ya en marcha no protesta nadie, y [se guarda la parte que cabe](caso:no-caben). Con un compilador como GCC es un 5,{gcc §4.5, p. 575} y la cuenta sale mal desde el principio. En Python, que es otro lenguaje, un entero ocupa lo que haga falta, y allí la misma receta acierta.',
        ],
      },
    ],
  },

  'programa/mientras': {
    apartados: [
      {
        parrafos: [
          'La línea dice «mientras `b` no sea 0, haz lo que hay entre las llaves». El `!=` es el ≠ [del dibujo](dibujo/vuelta/guarda), escrito con dos signos que están en cualquier teclado.{c23 §6.5.10, párr. 4, p. 88}',
        ],
      },
      {
        titulo: 'Mira cuatro veces para dar tres vueltas',
        parrafos: [
          'Pregunta antes de entrar y cada vez que se llega a la llave que cierra, nunca en medio.{c23 §6.8.6.2, p. 156} En la cuenta de 1071 y 462 se encuentra un 462, un 147, un 21 y un 0, y la cuarta vez ya no entra. [Si el 0 está desde el principio](caso:b-es-cero), mira una vez y no da ninguna. Mientras se está dentro puede haber en `b` cualquier número, porque [hasta volver arriba](caso:una-vuelta-despacio) nadie se fija en él.',
        ],
      },
      {
        titulo: 'Si falta un signo, deja de preguntar',
        parrafos: [
          'En C `=` es la orden de guardar, así que [`while (b = 0)`](caso:con-un-solo-igual) pone un 0 en `b` y luego mira lo que ha guardado.{c23 §6.5.17.1, párr. 3, p. 91} Un 0 cuenta como «no», y el programa contesta siempre con el primer número, sea cual sea el segundo. Para el lenguaje está bien escrito. Al traducirlo, un compilador como Clang avisa de que parece un despiste, y GCC, que es otro, solo lo dice si se le piden los avisos con `-Wall`.{gcc §3.9, p. 121}',
        ],
      },
      {
        titulo: 'Con `if` se daría una vuelta y nada más',
        parrafos: [
          '`if` hace la misma pregunta una sola vez. Para 1071 y 462 el programa contestaría 462, y solo acertaría cuando el segundo es 0 o cabe justo en el primero.',
        ],
      },
    ],
  },

  'programa/resto': {
    apartados: [
      {
        parrafos: [
          'Hace dos cosas en una línea. A la derecha del igual divide `a` entre `b`, y a la izquierda abre un sitio nuevo, lo llama `resto` y mete en él lo que sobra. El signo `%` no tiene aquí nada que ver con los porcentajes.',
        ],
      },
      {
        titulo: 'Después ya sería tarde',
        parrafos: [
          'La división necesita los dos números de la pareja, y la línea siguiente ya escribe encima de uno. [Si no se guarda antes lo que sobra](caso:sin-guardar-el-resto), el programa acaba dividiendo 462 entre 462, cree que ha terminado y contesta 462, que ni siquiera divide a 1071. En [el dibujo](dibujo/vuelta/accion) esta línea no hace falta, porque los dos cambian a la vez.',
        ],
      },
      {
        titulo: 'Lo que se tira',
        parrafos: [
          'De una división salen dos números, cuántas veces cabe y cuánto sobra, y un procesador de Intel da los dos con la misma instrucción.{intel IDIV, p. 3-441} Aquí solo se pide el segundo. El 2 de «462 cabe dos veces» se calcula y se pierde, igual que [con palabras](palabras/divide).',
        ],
      },
      {
        titulo: 'Entre 0, C no promete nada',
        parrafos: [
          'La norma del lenguaje no dice que haya un error ni que salga un 0. Lo deja sin definir,{c23 §6.5.6, párr. 6, p. 84} y [cada procesador hace lo suyo](caso:sin-la-guarda). Los de Intel no hacen esa división,{intel IDIV, p. 3-443} y Linux corta el programa. Los de otra familia, la RISC-V, siguen adelante y contestan que han sobrado los 21.{riscv §4.5, tabla 22, p. 69}',
        ],
      },
    ],
  },

  'programa/pasar': {
    apartados: [
      {
        parrafos: [
          '`a = b;` no dice que `a` y `b` sean iguales. Manda copiar en `a` lo que hay en `b`, y se lee de derecha a izquierda.{c23 §6.5.17.2, párr. 2, p. 92} En `b` no cambia nada, así que durante un momento [hay un 462 en cada sitio](caso:una-vuelta-despacio). El 1071 que había en `a` se ha perdido.',
        ],
      },
      {
        titulo: 'Puestas al revés, el programa contesta 0',
        parrafos: [
          '[Con las dos líneas cambiadas](caso:cambiadas-de-orden), `b` se queda con el 147 antes de que nadie haya copiado el 462, y `a = b;` copia ese mismo 147. Dos números iguales se dividen sin que sobre nada, así que a la vuelta siguiente hay un 0 en cada sitio, y pasa con todas las parejas que lleguen a entrar en el bucle.',
        ],
      },
      {
        titulo: 'La fila nueva, escrita encima de la vieja',
        parrafos: [
          'Es lo mismo que [apuntar la pareja en la hoja](palabras/repite), donde el segundo pasa a primero y el resto a segundo. El papel se queda con lo de antes y la memoria no.',
        ],
      },
      {
        titulo: 'Sin ellas se repite la misma vuelta',
        parrafos: [
          'Si faltaran las dos, `b` valdría 462 para siempre. La condición diría que sí todas las veces, y el programa calcularía el mismo 147 una y otra vez sin acabar nunca.',
        ],
      },
    ],
  },

  'programa/devolver': {
    apartados: [
      {
        parrafos: [
          'Entrega lo que vale `a` a quien pidió la cuenta y termina ahí mismo.{c23 §6.8.7.5, párr. 2 y 3, p. 158} Lo que sale es el número, y [los sitios](programa/sitios) en los que se ha calculado desaparecen justo después.',
        ],
      },
      {
        titulo: 'Una línea más arriba contestaría 462',
        parrafos: [
          'Dentro del bucle saldría en la primera vuelta, cuando en `a` solo está el segundo de los dos números que le han dado. Fuera solo se llega cuando [la condición](programa/mientras) ha dicho que no, y entonces `b` es 0 y [la respuesta está en `a`](dibujo/final).',
        ],
      },
      {
        titulo: 'Un número y nada más',
        parrafos: [
          'No tiene manera de decir «esto no se puede». Si uno era [negativo](caso:uno-negativo) o [no cabía](caso:no-caben), entrega lo que haya en `a`, y quien lo recibe no puede distinguirlo de una respuesta buena.',
        ],
      },
      {
        titulo: 'Se puede olvidar, y el programa se traduce igual',
        parrafos: [
          'Un compilador como GCC no dice nada si no se le piden los avisos con `-Wall`.{gcc §3.9, p. 123} La norma de C deja sin definir qué recibe entonces quien usa el resultado,{c23 §6.9.2, párr. 13, p. 160} así que puede salir bien en las pruebas y mal después.',
        ],
      },
    ],
  },

  'programa/sitios': {
    apartados: [
      {
        parrafos: [
          'Cada número vive en un hueco de la memoria, y el nombre es la manera de referirse a él. Un `int` ocupa 4 bytes, que son 32 ceros y unos, así que entre los tres son 12 bytes, los mismos para 21 y 13 que para dos números de diez cifras.',
        ],
      },
      {
        titulo: 'Escribir borra',
        parrafos: [
          'En un hueco cabe un número, y al guardar otro el de antes deja de existir. [En la hoja](palabras/cuenta) quedan todas las filas. Aquí, [al acabar](programa/devolver), hay un 21 y un 0, y con eso no se puede saber de qué dos números se partió.',
        ],
      },
      {
        titulo: 'El tercero va y viene',
        parrafos: [
          'El sitio de `resto` aparece al entrar entre las llaves y desaparece en la que cierra, y en la vuelta siguiente se abre otro.{c23 §6.2.4, párr. 6, p. 38} [Orden a orden](caso:una-vuelta-despacio) se ve el momento. Fuera del bucle no se puede usar, ni hace falta, porque lo que tenía ya está en `b`.',
        ],
      },
      {
        titulo: 'Un tamaño que no crece',
        parrafos: [
          'Las dieciocho vueltas de 6765 y 4181 se hacen en los mismos 12 bytes que las tres de 1071 y 462. A cambio [hay números que no caben](caso:no-caben), mientras que en la hoja basta con escribir más cifras.',
        ],
      },
    ],
  },
};
