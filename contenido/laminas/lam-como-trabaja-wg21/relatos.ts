/**
 * Lo que se lee de cada mesa. Los números, las fechas y las citas salen de las obras de aquí debajo. Las versiones de los
 * compiladores son las que dicen sus tablas en diciembre de 2026, y lo que se ha probado se ha probado con GCC 15.2 y Clang 21.1.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  hopl4: '05-2020-stroustrup-hopl4-thriving-cpp-2006-2020',
  indice: '07-spec-2026-wg21-papers-index',
  p0847: '07-paper-2021-azman-revzin-p0847r7-deducing-this',
  p2900: '08-paper-2025-berne-p2900r14-contracts',
  p2996: '08-paper-2025-childers-p2996r13-reflection',
  n5050: '07-spec-2026-wg21-cpp26-n5050',
  n5054: '07-spec-2026-wg21-cpp29-n5054',
  n5055: '07-spec-2026-wg21-n5055-editors-report',
  gcc: '07-spec-2026-gcc-cxx-status',
  clang: '07-spec-2026-clang-cxx-status',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  papel: {
    apartados: [
      {
        parrafos: [
          'Para pedirle algo a C++ hay que escribirlo. Contarlo en una reunión no sirve, porque lo que [va de mesa en mesa](caso:por-los-grupos) hasta que se vota es un documento, y alguien tiene que ir a presentarlo.{hopl4 p. 20} Los que piden algo llevan una P delante del número, y los del propio comité, como los borradores y las actas, una N.',
        ],
      },
      {
        titulo: 'Empieza con un problema y acaba con las frases de la norma',
        parrafos: [
          'P0847 empieza por lo que molestaba entonces, que era tener que escribir la misma función dos veces, y a veces cuatro. Luego cuenta lo que propone, contesta a lo que ya le han preguntado y dice en qué compilador se ha probado, y las últimas páginas son las palabras exactas que habría que añadir a la norma, y por dónde.{p0847 §3 a §9}',
          'Esas palabras no hacen falta el primer día, y en P0847 no llegaron hasta la R4, [cuando a EWG ya le había gustado la idea](caso:p0847).{p0847 §2}',
        ],
      },
      {
        titulo: 'El comité no encarga nada',
        parrafos: [
          'No pide propuestas ni tiene a nadie contratado para diseñar C++. Trabaja con lo que le traen, y por eso una carencia que molesta a todo el mundo puede seguir ahí muchos años si nadie se sienta a escribirla.{hopl4 p. 22} Hay un grupo pequeño, el de dirección, que escribe hacia dónde cree que habría que ir y que en mayo de 2026 sacó su papel para C++29{indice «P5000R1»}, aunque solo aconseja.{hopl4 p. 20}',
          'Quien se anime a proponer algo no necesita un título ni experiencia. En los grupos puede hablar y votar desde el primer día, y para votar en [la reunión entera](pleno) tiene que haber ido a dos y pagar la cuota, que en Estados Unidos eran 1280 dólares en 2018.{hopl4 p. 22}',
        ],
      },
      {
        titulo: 'Una idea puede necesitar dos papeles',
        parrafos: [
          'Que `turno++` se pueda escribir con `= default` cambia el lenguaje. Usarlo después en la biblioteca, que tiene casi cincuenta funciones de esas, es otro trabajo y lo mira otra gente, así que [fueron en dos papeles](caso:dos-papeles), que se votaron por separado en la misma reunión.{n5055 «Core working group polls» y «Library working group polls»}',
        ],
      },
    ],
  },

  'papel/numero': {
    apartados: [
      {
        parrafos: [
          'A P3668 le dieron el 3668 con su primera versión, y lo llevará siempre, aunque cambie todo lo demás. Al papel de `is_structural_type` le cambió hasta el título entre la R4 y la R5, porque empezó hablando de varias funciones y acabó hablando de una, y sigue siendo P3856.{indice «P3856R4» y «P3856R5»}',
        ],
      },
      {
        titulo: 'Con él se busca en las tablas de los compiladores',
        parrafos: [
          'Cada tabla llama a las cosas como quiere, pero el número es el mismo en todas. Si quieres saber si tu GCC tiene los contratos, busca «P2900» en la suya y encontrarás un 16, que es la versión en la que llegaron.{gcc «P2900R14»} En la de Clang, en la misma fila, pone que no.{clang «P2900R14»}',
          'También sirve para leer la propuesta sin buscarla, porque la dirección `wg21.link/p2900` lleva a la última versión, y `wg21.link/p2900r2`, a esa.',
        ],
      },
      {
        titulo: 'Tenerlo no quiere decir que se vaya a aceptar',
        parrafos: [
          'Entre enero y septiembre de 2026 hubo papeles de 407 propuestas distintas, 262 de ellas nuevas, y en esos nueve meses se aceptaron 78 documentos.{indice columna «Disposition»}',
        ],
      },
    ],
  },

  'papel/version': {
    apartados: [
      {
        parrafos: [
          'La R es de *revision* y se empieza a contar en el 0, así que la R4 es la quinta vez que se escribe el mismo papel. Las anteriores se guardan, y gracias a ellas se sabe qué se quiso hacer y por qué se dejó.',
        ],
      },
      {
        titulo: 'Cada reunión suele dejar una nueva',
        parrafos: [
          'Alguien presenta la suya, le dicen lo que no convence y vuelve a la reunión siguiente con otra. [Las ocho de P0847](caso:p0847) se pueden contar así. La R1 llevaba cuatro maneras de escribir lo mismo, y la R2 se quedó con una, porque al discutirlas se vio que no todas valían para las lambdas.{p0847 §2}',
        ],
      },
      {
        titulo: 'Un trozo puede entrar, salir y volver por su cuenta',
        parrafos: [
          'Los contratos en las funciones virtuales estaban prohibidos en la R5 de P2900, se permitieron en la R8 y se volvieron a prohibir en la R14, que es la que se votó.{p2900 «Revision History», pp. 4 a 6} Han vuelto en un papel para ellos solos, P3097, que se aceptó en junio de 2026, ya para C++29.{indice «P3097R3»}',
        ],
      },
      {
        titulo: 'Hay que decir de cuál se habla',
        parrafos: [
          'Un programa escrito según la R7 de P2996 no lo compila un compilador que siga la R8, porque entre una y otra [cambió el signo](caso:reflexion).{p2996 «Revision History»} De ahí que las mociones que se votan den siempre el número con su versión, «P3668R4».{n5055 «Core working group polls»}',
        ],
      },
      {
        titulo: 'Llevar muchas no la acerca a la votación',
        parrafos: [
          '[P0876 va por la R24](caso:sin-votar), más que ninguna otra de las que han sacado papeles en 2026, y a finales de septiembre seguía sin votarse.{indice «P0876R24»}',
        ],
      },
    ],
  },

  estudio: {
    apartados: [
      {
        parrafos: [
          'A una reunión van hasta 250 personas, y no todas pueden mirarlo todo.{hopl4 p. 18} Cuando una idea es grande, unas cuantas se dedican solo a ella, a veces durante años, y se la pasan a los grupos de diseño cuando la tienen hecha. Las pequeñas van derechas a la mesa siguiente, sin parar aquí.{hopl4 p. 20}',
        ],
      },
      {
        titulo: 'Se cierran cuando acaban, y a veces sin haber acabado',
        parrafos: [
          'El de módulos, el de archivos, el de conceptos y el de rangos dieron su trabajo por hecho y se disolvieron, aunque el de rangos ha vuelto, y en 2026 le han llegado 32 documentos.{hopl4 p. 20}{indice columna «Audience»} El de bases de datos no llegó a nada, porque ni se ponían de acuerdo ni había bastante gente para hacerlo.',
        ],
      },
      {
        titulo: 'Alguno se abre porque algo ha salido mal',
        parrafos: [
          'Los contratos estuvieron un año en el borrador de C++20 y [se quitaron antes de publicarlo](caso:contratos). Para volver a intentarlo se creó el SG21, que tardó hasta 2025 en llevar otros a votar.{hopl4 pp. 19 y 126 a 128}{p2900 p. 1}',
        ],
      },
      {
        titulo: 'EWGI mira lo que todavía está verde',
        parrafos: [
          'Es la incubadora de EWG, y no lleva ningún tema en concreto. [La R2 de P0847](caso:p0847) pasó por ella antes de volver a EWG, y salió con ánimos y con dos preguntas más que contestar.{p0847 §2 y §6.2}',
        ],
      },
    ],
  },

  'estudio/sg1': {
    apartados: [
      {
        parrafos: [
          'Se ocupa de los programas que hacen varias cosas a la vez, y se reúne desde 2006, cinco años antes de que la norma dijera qué es un hilo. Es el único grupo de estudio que pesa casi como los cuatro grandes.{hopl4 p. 20}',
        ],
      },
      {
        titulo: 'Que el programa funcione no demuestra nada',
        parrafos: [
          'Uno con dos hilos puede salir bien mil veces y mal una, según cuál llegue antes, así que probarlo no basta y hay que razonar sobre todos los órdenes posibles. Por eso estas propuestas las miran primero quienes se dedican a eso, y después los demás.',
        ],
      },
      {
        titulo: 'Casi todo lo suyo acaba en la biblioteca',
        parrafos: [
          '`std::thread`, `std::mutex` y `std::atomic` son clases que se traen con un `#include`, y por eso el papel suele ir de aquí [a LEWG](diseno/lewg). En cambio, lo que pasa cuando un hilo escribe en un `int` mientras otro lo está leyendo lo dice el lenguaje, y lo que dice es que el comportamiento no está definido.{n5050 §6.10.2.2, párr. 2 y 17, pp. 94 y 96}',
          'En agosto de 2026 las colas para varios hilos, P0260, iban por la R21, y las tenían a la vez este grupo y LEWG.{indice «P0260R21»}',
        ],
      },
    ],
  },

  'estudio/sg7': {
    apartados: [
      {
        parrafos: [
          'La reflexión es que un programa pueda preguntar por sí mismo, por ejemplo, cuántos miembros tiene una clase y cómo se llaman. Sin ella, para guardar un objeto en un archivo hay que escribir sus miembros uno a uno, y el día que alguien añade otro a la clase y no lo escribe también ahí, se pierde sin que nadie avise.',
        ],
      },
      {
        titulo: 'La primera manera de hacerlo se quedó atrás',
        parrafos: [
          'El grupo se formó en 2013, y en 2019 se aprobó, en un documento aparte de la norma, una reflexión en la que cada respuesta era un tipo. Mientras se hacía, las funciones que se ejecutan al compilar mejoraron tanto que empezaron a llegar propuestas para preguntar con ellas, que es como ha quedado.{hopl4 p. 128}',
        ],
      },
      {
        titulo: 'Hubo que votar hasta el signo',
        parrafos: [
          'P2996 ponía uno delante de la cosa por la que se pregunta, `^int`, y [ha acabado con dos](caso:reflexion), porque Clang ya usaba `^` para otra cosa.{p2996 §4.1.1}',
        ],
      },
      {
        titulo: 'Lleva todo lo que se hace al compilar',
        parrafos: [
          'Al principio era solo la reflexión, y luego se amplió.{hopl4 p. 19} En abril de 2026 le llegó P4033, que pide poder fabricar un `enum` al compilar, además de preguntar por los que ya hay.{indice «P4033R0»}',
        ],
      },
    ],
  },

  'estudio/sg16': {
    apartados: [
      {
        parrafos: [
          'Lleva el texto, que da más trabajo del que parece. En un archivo en UTF-8, `sizeof("ñ")` da 3, porque la letra ocupa dos bytes y detrás va el 0 del final. Una `ñ` también se puede escribir con dos caracteres, una `n` y una tilde suelta que se le pone encima, y las dos se ven iguales en la pantalla aunque `==` diga que son distintas.',
        ],
      },
      {
        titulo: 'Los nombres de las variables también dependen de Unicode',
        parrafos: [
          '`int año = 2026;` compila porque la norma admite en un nombre las letras que dice Unicode. Cuando Unicode cambia su recomendación hay que cambiar la de C++, y de eso se ocupó P3658 en junio de 2026.{n5055 CWG Poll 9}',
        ],
      },
      {
        titulo: 'Sigue pendiente cómo pasar de una codificación a otra',
        parrafos: [
          'Había una cabecera para eso, `<codecvt>`, y C++26 la quita porque se quedó en un Unicode que ya no se usa.{n5050 anexo C, p. 2403} P2728 pide una manera nueva, y solo en 2026 ha sacado cinco versiones, de la R11 a la R15.{indice «P2728R11» a «P2728R15»}',
        ],
      },
    ],
  },

  diseno: {
    apartados: [
      {
        parrafos: [
          'Aquí se decide si C++ tiene que cambiar, y con qué forma. De las palabras de la norma se habla después, porque repasarlas una a una es un trabajo largo y no merece la pena hacerlo con algo que quizá no salga.',
        ],
      },
      {
        titulo: 'Se discute cómo lo va a usar la gente',
        parrafos: [
          'A los conceptos les pusieron pegas de este tipo. Con `void sort(Sortable&)` no se ve que `sort` sea una plantilla, porque parece una función corriente con un tipo que se llama `Sortable`.{hopl4 p. 87} El programa funcionaba igual de bien, y lo que preocupaba era qué iba a entender quien lo leyera, así que [acabó con un `auto`](caso:conceptos) que lo avisa.{hopl4 p. 88}',
        ],
      },
      {
        titulo: 'A menudo piden verlo en marcha',
        parrafos: [
          '«Tiene buena pinta, volved con la redacción y un compilador que lo haga», le dijeron a [la R3 de P0847](caso:p0847).{p0847 §2} Al programarlo sale lo que en el papel no se ve, y se evita votar algo que luego nadie sepa hacer.',
        ],
      },
      {
        titulo: 'Casi nunca se resuelve en una reunión',
        parrafos: [
          'Hay tres al año, y una propuesta de cierto tamaño pasa por varias, muchas veces durante años.{hopl4 pp. 18 y 20} Hasta las que parecen pequeñas tardan. `nullptr`, que es una sola palabra, se aceptó a los tres años, y `constexpr`, a los cinco.{hopl4 p. 23}',
        ],
      },
    ],
  },

  'diseno/ewg': {
    apartados: [
      {
        parrafos: [
          'Decide qué novedades del lenguaje siguen adelante. Stroustrup lo dirigió veinticuatro años, hasta 2014.{hopl4 p. 20}',
        ],
      },
      {
        titulo: 'Vota quien ha venido',
        parrafos: [
          'Cada persona tiene un voto, aunque sea su primera reunión.{hopl4 pp. 21 y 22} Una empresa que manda a mucha gente pesa más que las otras, y [con cuarenta personas puede ganar ella sola](caso:cuarenta-votos). Se corrige al final, porque [la reunión entera](pleno) cuenta de otra manera.',
        ],
      },
      {
        titulo: 'Puede decir que sí a dos cosas que no caben juntas',
        parrafos: [
          'En 2018 aprobó por mucho dos maneras de escribir los conceptos, la de Stroustrup y la de Herb Sutter, aunque con una de ellas en el lenguaje la otra sobraba. [El atasco se deshizo](caso:conceptos) en noviembre con una tercera, que propuso Ville Voutilainen, a quien le tocaba entonces dirigir el grupo.{hopl4 p. 88}',
        ],
      },
      {
        titulo: 'Que diga que sí no basta',
        parrafos: [
          'Dos años antes había votado a favor de los conceptos, y esa misma semana la reunión entera votó en contra.{hopl4 p. 87}',
        ],
      },
    ],
  },

  'diseno/lewg': {
    apartados: [
      {
        parrafos: [
          'Hace con la biblioteca lo que EWG con el lenguaje, y le llega el doble de trabajo. En los nueve primeros meses de 2026 recibió 251 documentos, y EWG, 122.{indice columna «Audience»}',
        ],
      },
      {
        titulo: 'Una función se puede usar antes de proponerla',
        parrafos: [
          'Para probar una regla nueva del lenguaje hay que tocar un compilador, y eso no está al alcance de cualquiera, mientras que una clase o una función se puede repartir como una biblioteca más y llegar a esta mesa con gente que ya la usa y con sus quejas.',
        ],
      },
      {
        titulo: 'Los nombres se discuten mucho, porque son para siempre',
        parrafos: [
          'Una vez publicada la norma, cambiarle el nombre a una función rompe todos los programas que la llaman, así que se mira antes. De la reflexión, este grupo pidió que `data_member_options_t` perdiera la `_t`, y la R8 de P2996 ya salió sin ella.{p2996 «Revision History»}',
        ],
      },
      {
        titulo: 'A veces comparte un papel con LWG',
        parrafos: [
          'Las mesas van en orden, pero a veces se trabaja en dos a la vez. [Al comentario 49](caso:comentario-49) había que contestarle antes de cerrar C++26, y entre enero y marzo de 2026 lo tuvieron las dos.{indice «P3856R4» a «P3856R8»}',
        ],
      },
    ],
  },

  texto: {
    apartados: [
      {
        parrafos: [
          'La idea ya ha gustado. Ahora hay que escribirla de manera que dos personas que no se conocen, cada una en su empresa, hagan dos compiladores con los que el mismo programa haga lo mismo. A C++ lo programan por separado al menos cuatro equipos, y lo que tienen en común es este texto.{hopl4 p. 18}',
        ],
      },
      {
        titulo: 'Una frase puede permitir lo que nadie quería',
        parrafos: [
          'El texto de los contratos que entró en 2018 dejaba que el compilador diera por cierto cualquiera, aunque no lo hubiera comprobado. Pongamos `[[assert: p != nullptr]]` y, en la línea siguiente, `p->m = 7;`, en un programa que avisa y sigue adelante. Como esa segunda línea no puede ejecutarse con un puntero nulo, el compilador tenía permiso para deducir que `p` nunca lo es y quitar la comprobación, que estaba ahí justo por si lo era. Se encontró a tiempo, y era de las cosas que quedaban por arreglar [cuando se quitaron](caso:contratos).{hopl4 p. 127}',
        ],
      },
      {
        titulo: 'Si toca el lenguaje y la biblioteca, la leen los dos',
        parrafos: [
          'La reflexión trae un operador, `^^`, y una biblioteca de funciones para preguntar, así que [la R13 fue a CWG y a LWG](caso:reflexion) a la vez.{p2996 «Audience»} Con [las fibras](caso:sin-votar) pasa lo mismo.{indice «P0876R24»}',
        ],
      },
    ],
  },

  'texto/cwg': {
    apartados: [
      {
        parrafos: [
          'La propuesta trae las frases ya escritas, y aquí se leen una a una buscando el caso en el que dicen otra cosa. Si aparece, se cambia la frase, y la idea se queda como estaba.',
        ],
      },
      {
        titulo: 'De `turno++` quedan tres renglones y una lista de excepciones',
        parrafos: [
          '[La idea](caso:dos-papeles) cabía en una línea, y en la norma ocupa un apartado entero. Dice que un `operator++(int)` por omisión equivale a `C tmp(c);`, `++c;` y `return tmp;`, que es lo que se escribía a mano.{n5054 §12.4.7.2, párr. 3, p. 411} Lo demás es para cuando no se puede, porque si el objeto no se deja copiar, no se puede destruir o no tiene `++c`, la función queda borrada.{n5054 §12.4.7.2, párr. 2, p. 411}',
        ],
      },
      {
        titulo: 'En Brno, más de la mitad fueron arreglos',
        parrafos: [
          'En esa reunión, la de junio de 2026, llevó a votar veinte asuntos, y once iban marcados como *Defect Report*, que es como se llama a corregir algo que ya estaba en la norma.{n5055 «Core working group polls»} El primero era una lista de fallos pequeños que se habían ido encontrando. El comité resuelve cientos al año, y se llevan entre un tercio y dos tercios de su tiempo.{hopl4 p. 22}',
        ],
      },
    ],
  },

  'texto/lwg': {
    apartados: [
      {
        parrafos: [
          'Le toca la parte más larga. En el último borrador de C++26, el lenguaje llega hasta la página 538, y la biblioteca, de la 539 a la 2371.{n5050 pp. 539 y 2372}',
        ],
      },
      {
        titulo: 'Todas las funciones se describen con los mismos epígrafes',
        parrafos: [
          'Lo que tiene que ser verdad antes de llamarla está en *Preconditions*, lo que hace, en *Effects*, y lo que devuelve, en *Returns*. Si no se cumple algo de *Mandates*, el programa no compila, y si lo que no se cumple es una precondición, la norma deja de prometer nada.{n5050 §16.3.2.4, párr. 3, p. 542} Con esa plantilla, lo que falta por decir de una función nueva se nota como una casilla en blanco.',
        ],
      },
      {
        titulo: 'Un cambio en el lenguaje le puede dar trabajo',
        parrafos: [
          'Cuando se pudo escribir `turno++` con `= default`, hubo que buscar todos los `operator++(int)` y los `operator--(int)` que la biblioteca describía a mano. [Eran cerca de cincuenta](caso:dos-papeles), y en el borrador siguiente ya lo llevan casi todos, aunque el de `reverse_iterator` sigue escrito a mano.{n5054 §24.5.1.7, p. 1227}',
        ],
      },
    ],
  },

  pleno: {
    apartados: [
      {
        parrafos: [
          'Lo que han aprobado los grupos se vota otra vez, ahora con todo el mundo en la sala. Lo que gana entra en el borrador, y es la única manera de entrar. En la reunión de Brno, en junio de 2026, hubo 39 votaciones, veinte del lenguaje y diecinueve de la biblioteca.{n5055 «Core working group polls» y «Library working group polls»}',
        ],
      },
      {
        titulo: 'Cada organización tiene un voto',
        parrafos: [
          'Se hace así para que las grandes no tengan muchos. Lo que dicen los países se cuenta aparte, y los dos recuentos tienen que coincidir.{hopl4 p. 21} Con las mismas personas en la sala, [40 a 10 puede quedarse en 1 a 10](caso:cuarenta-votos).',
        ],
      },
      {
        titulo: 'Con más votos a favor que en contra no basta',
        parrafos: [
          'Lo que se busca es que estén todos de acuerdo, y si no puede ser, nueve a favor por cada uno en contra, u ocho por cada dos. [Con seis a cuatro no pasa](caso:consenso), y con ocho a dos depende de quiénes sean los dos.{hopl4 pp. 20 y 21} Los módulos entraron por 46 a 6, casi nueve de cada diez.{hopl4 p. 115}',
          'Sacar adelante algo que muchos rechazan sale caro después, porque la discusión sigue, o cada compilador adopta solo la parte que le gusta.{hopl4 p. 21}',
        ],
      },
      {
        titulo: 'Los conceptos perdieron aquí',
        parrafos: [
          'En 2016 se quedaron en [25 a favor y 31 en contra](caso:conceptos). En 2013 ya había un compilador que los hacía, y aun así, tres años después, volvió a oírse que faltaba experiencia. A Stroustrup le pareció que a favor votaban los que usan C++ y en contra, los técnicos del lenguaje, aunque él mismo avisa de que puede sonar a despecho.{hopl4 p. 87}',
          'Como se veía venir, le habían preguntado delante de todos si quería pedir que la edición se retrasara uno o dos años para darles tiempo. Dijo que no, porque si se espera por una propuesta aparecerán otras que merezcan la misma espera, y C++17 salió sin ellos.{hopl4 p. 112}',
        ],
      },
    ],
  },

  borrador: {
    apartados: [
      {
        parrafos: [
          'Es la norma entera, con lo último que se ha votado ya en su sitio. Se publica unas semanas después de cada reunión, y el de julio de 2026, N5054, es el primero que lleva cosas de C++29.{n5055 «New papers»}',
        ],
      },
      {
        titulo: 'Hasta copiar tiene sus problemas',
        parrafos: [
          'Las mociones aprobadas las aplican quien edita la norma y otras tres personas. Cada novedad lleva una macro con una fecha, que es lo que mira un programa para saber qué trae su compilador. En Brno, dos mociones le cambiaban la fecha a la misma, `__cpp_lib_bitops`, y con una sola no se sabría si están las dos o solo la primera. Pusieron 202606 en una y 202607 en la otra, aunque la reunión había sido la misma, y lo contaron en su informe.{n5055 «Multiple feature test macro increments»}',
        ],
      },
      {
        titulo: 'Lo que entra puede salir',
        parrafos: [
          'Estar en el borrador no asegura estar en la norma. [Los contratos](caso:contratos) entraron en el de C++20 en junio de 2018 y se quitaron un año después, antes de publicarlo.{hopl4 pp. 126 a 128}',
        ],
      },
      {
        titulo: 'Los compiladores no esperan a la edición',
        parrafos: [
          'Con GCC 15.2 y `-std=c++26`, `__cplusplus` da 202400, y el último borrador manda que dé 202603.{n5050 §15.12, p. 534} Ese compilador se hizo siguiendo uno anterior, cuando la edición todavía no estaba cerrada, y por eso tiene unas cuantas novedades de C++26 y le faltan otras.',
        ],
      },
    ],
  },

  paises: {
    apartados: [
      {
        parrafos: [
          'C++ es una norma de ISO, y en ISO el voto es de los países, cada uno con su organismo. En C++ participan una docena o más, España entre ellos.{hopl4 p. 18}',
        ],
      },
      {
        titulo: 'Leen la edición entera y mandan una lista de pegas',
        parrafos: [
          'Cada comentario lleva un número, y hay que contestarlos antes de publicar. [El 49 de Estados Unidos](caso:comentario-49) pedía una función más para la reflexión, la que dice si los valores de un tipo se le pueden dar a una plantilla, como el 5 de `std::array<int, 5>`. Se convirtió en un papel, pasó por las mismas mesas que los demás y está en C++26.{indice «P3856R8»}{n5050 p. 770}',
        ],
      },
      {
        titulo: 'También cuentan en cada votación',
        parrafos: [
          'Cada país tiene un jefe de delegación en la sala. Cuando vota la reunión entera se hace un recuento aparte con ellos, que [tiene que decir lo mismo](caso:cuarenta-votos) que el de las organizaciones, y si unos cuantos se oponen con fuerza, [ni un ocho a dos asegura nada](caso:consenso).{hopl4 pp. 20 y 21} Al votarse C++20 en Praga, los quince que había dijeron que sí.{hopl4 p. 112}',
        ],
      },
    ],
  },

  compilador: {
    apartados: [
      {
        parrafos: [
          'Hasta aquí todo es papel. La novedad se puede usar el día que un compilador la tiene, y hay al menos cuatro que entienden C++ por su cuenta, el de EDG, el de Microsoft y los dos de aquí.{hopl4 p. 18}',
        ],
      },
      {
        titulo: 'Cada uno empieza por donde quiere',
        parrafos: [
          'En diciembre de 2026, [el `= default` de `turno++`](caso:dos-papeles) lo tenía Clang y no GCC, y [los contratos](caso:contratos), GCC y no Clang.{gcc «P3668R4» y «P2900R14»}{clang «P3668R4» y «P2900R14»} Un programa que use las dos cosas no lo compila ninguno de los dos.',
        ],
      },
      {
        titulo: 'A veces van por delante de la votación',
        parrafos: [
          'P0847 se probó en el compilador de EDG [antes de tener el texto cerrado](caso:p0847), porque EWG lo había pedido, y no dio problemas.{p0847 §2 y §8} Con los módulos fue lo que convenció a casi todos los que se oponían. Quienes los estaban programando escribieron juntos lo que habían aprendido, y en la votación todos ellos dijeron que sí.{hopl4 p. 115}',
        ],
      },
      {
        titulo: 'Al tuyo se le puede preguntar',
        parrafos: [
          'Cada novedad trae una macro con una fecha, que suele ser la de la votación. Si `__cpp_explicit_this_parameter` vale 202110, tu compilador tiene P0847 como se aprobó en octubre de 2021. Si no existe, puede que el compilador sea más viejo, que todavía no dé la novedad por acabada o que le estés pidiendo una edición anterior, que es lo que pasa con GCC 15 y `-std=c++20`.',
        ],
      },
    ],
  },

  'compilador/clang': {
    apartados: [
      {
        parrafos: [
          'Es el del proyecto LLVM. Su tabla tiene una fila por propuesta y, al lado, la versión en la que llegó. P0847 está desde la 18 y los conceptos de C++20, desde la 10, y en las filas de los contratos y de la reflexión pone que no.{clang «P0847R7», «P0734R0», «P2900R14» y «P2996R13»}',
        ],
      },
      {
        titulo: 'El acento circunflejo ya lo tenía ocupado',
        parrafos: [
          'Apple le había añadido a C los bloques, unas funciones sin nombre que empiezan por ese signo. Con `-fblocks`, Clang 21 compila `auto doble = ^int(int n) { return 2 * n; };`, así que un `^int` podía ser el principio de un bloque o una pregunta por el tipo `int`. [Con dos signos](caso:reflexion) se acaba la duda.{p2996 §4.1.1}',
          'Clang todavía no sabe lo que es `^^int`, y el error que da al verlo habla de bloques.',
        ],
      },
      {
        titulo: 'A veces llega antes que GCC',
        parrafos: [
          'El `= default` de `turno++` se votó en junio de 2026, y antes de acabar el año su tabla ya lo daba para [la versión 24](caso:dos-papeles). En la de GCC, en la misma fila, ponía que no.{clang «P3668R4»}{gcc «P3668R4»}',
        ],
      },
    ],
  },

  'compilador/gcc': {
    apartados: [
      {
        parrafos: [
          'Es el de GNU, y el que usamos en casi todos los programas del libro. Tiene P0847 desde la 14, y los contratos y la reflexión, desde la 16.{gcc «P0847R7», «P2900R14» y «P2996R13»}',
        ],
      },
      {
        titulo: 'Lo que está a medias se pide con una opción',
        parrafos: [
          'En la 16, [la reflexión](caso:reflexion) no va incluida en `-std=c++26` y hay que añadir `-freflection`, que en la 17 ya no hace falta.{gcc «P2996R13»} Con los conceptos pasó algo parecido. Desde la versión 6 tenía, con `-fconcepts`, los de [aquel documento aparte](caso:conceptos) que perdió la votación, y los de C++20 llegaron en la 10.{gcc «N4377» y «P0734R0»}',
        ],
      },
      {
        titulo: 'Guarda cosas que el comité ya ha quitado',
        parrafos: [
          'GCC 15 todavía compila los contratos [de 2018](caso:contratos), con corchetes, si se le da `-fcontracts`. Su manual dice que son los que estuvieron un tiempo en el borrador de C++20. Con `int mitad(int n) [[pre: n >= 0]] { return n / 2; }`, una llamada a `mitad(-1)` para el programa y escribe qué contrato se ha roto y en qué línea.',
        ],
      },
    ],
  },
};
