# Revisar el estilo con `pnpm prosa`

`pnpm prosa` lee el texto que llega al lector y señala los rasgos que prohíbe la [guía de naturalidad](escribir-con-naturalidad.md). Encuentra lo que una máquina puede reconocer: fórmulas de relleno, moldes de frase, tipografía, palabras de más. No sabe si una frase es cierta, si una palabra cambia de sentido a mitad de capítulo ni si un párrafo suena bien en voz alta. Eso sigue siendo trabajo de quien escribe y de quien revisa, con la guía en la mano.

## Cómo se usa

```sh
pnpm prosa                                   # los textos que cambia tu rama
pnpm prosa --todo                            # el libro entero
pnpm prosa contenido/v2/ambito-y-vida.mdx    # un archivo
pnpm prosa contenido/disecciones             # una carpeta, con sus subcarpetas
pnpm prosa --json contenido                  # lo mismo, para otra herramienta
```

Sin rutas revisa solo lo que cambia tu rama: lo que has confirmado desde que se separó de `main`, lo que está sin confirmar y los archivos nuevos que git todavía no sigue. Con `--todo` revisa el libro entero, que es `contenido/`, las fichas de `datos/textos/` y de `datos/anadidas/`, los manifiestos de `ejemplos/` y los textos de laboratorios e instrumentos.

Si la rama toca las reglas, la forma de leer los archivos o un término de la ontología, puede cambiar lo que se dice de textos que nadie ha tocado. La orden lo avisa al terminar, y entonces hay que pasar también `--todo`. Si git no sabe decir de dónde sale la rama, falla y lo cuenta: no es lo mismo que no haber cambiado nada.

Lee archivos `.mdx`, `.md`, `.ts`, `.jsonl` y los `manifiesto.json`. En una carpeta se salta las ocultas, `node_modules` y los archivos de pruebas. De `ejemplos/` solo lee los manifiestos, porque lo demás son programas y lo que imprimieron. De `src/` solo lee los `textos.ts`, `piezas.ts` y `escenas.ts` de laboratorios e instrumentos. Cada hallazgo sale así. Este es real, del capítulo modelo:

```text
contenido/v2/ambito-y-vida.mdx:274:97  aviso  corregir-al-lector
    «No la eliges escribiendo un número: la decide»
    «No la eliges escribiendo un número: la decide» corrige una idea que nadie ha defendido.
```

Primero el archivo, la línea y la columna donde empieza, la gravedad y la regla. Debajo, el fragmento y lo que le pasa. Al final salen el recuento y, para cada regla que ha aparecido, cómo se arregla. Con `--json` sale un objeto con `archivos`, `errores`, `avisos` y `hallazgos`, y cada hallazgo lleva `ruta`, `linea`, `columna`, `lineaFinal`, `columnaFinal`, `regla`, `gravedad`, `fragmento`, `mensaje` y `arreglo`.

La orden termina con código 1 si hay algún error y con 0 si solo hay avisos. Un MDX que no se puede analizar da el error `archivo-ilegible`, en el sitio donde falla el analizador.

## Qué lee y qué no

En un capítulo lee los párrafos, los titulares, los puntos de las listas, las celdas de las tablas y el texto de los componentes que lo tienen (`Nota`, `Comparativa`, `Ejercicio`, `Predice` con sus `Opcion`, `Respuesta`, `Pista` y `Solucion`). También lee los atributos que se ven en la página: `titulo`, `pregunta` y `adelanto`. No lee los bloques de código, las fórmulas, los componentes sin prosa (`F`, `Lamina`, `Diseccion`, `Codigo`, `Salida` y los demás de la lista de componentes), las citas en bloque ni los comentarios.

En un `.ts` recorre el árbol sintáctico y lee los campos que el lector ve en las fichas y en los datos (`titulo`, `nombre`, `queEs`, `porQue`, `explicacion`, `detalle`, `seLee`, `pregunta`, lo que una lámina `omite` y otros cuarenta), con su marcado: lo que va entre acentos graves es código. En las fichas de las obras y en los manifiestos hace lo mismo. Una plantilla con huecos se lee entera, como la verá el lector, y cada hueco cuenta como código, porque no se sabe qué saldrá en él. Si el campo lleva una condición, se leen los dos textos que pueden salir.

Los laboratorios y los instrumentos arman sus frases con funciones, y ahí el nombre del campo no basta. En sus archivos de textos lee toda cadena que tenga un espacio o una cifra. Un número que se forma al ejecutar no lo ve, y de escribirlo bien se encarga la función que lo hace.

De una lámina lee también los párrafos de sus relatos. Los que salen de una función o de otro archivo no los puede leer, así que `pruebas/laminas/escritura.prueba.ts` compara lo que ha leído con lo que dice la lámina y falla si algo se queda fuera. Esa prueba tampoco deja que tres piezas lleven el mismo título, ni que se calle con un permiso el aviso de las frases o el de los títulos.

Los campos de un archivo de datos se leen cada uno en su sitio: el compromiso de un capítulo no va detrás del compromiso del siguiente. Por eso las reglas que cuentan algo a lo largo de todo el texto, como los dos puntos, el ritmo, las muletillas o la primera vez de una palabra, solo miran los textos que se leen de corrido.

El código, las fórmulas y las direcciones web no se revisan nunca. Lo que va entre comillas se revisa como tipografía, porque unas comillas rectas siguen siéndolo dentro de una cita, pero no como voz del autor: «cabe destacar» entre comillas es una mención y no una fórmula. Una palabra puesta en `<T>` o en `<Define>` abre su ficha, así que no hace falta que la frase la complete. Las palabras en cursiva y los términos de la ontología (el `nombre`, el nombre en inglés y las `variantes` de cada término de `contenido/ontologia/`) no cuentan como anglicismos ni como vocabulario de máquina.

## Errores y avisos

Un error es algo que no tiene uso legítimo en el libro: una fórmula de relleno, una raya, unas comillas rectas. Detiene la construcción. Un aviso es algo que a veces es la mejor forma de decirlo, como un contraste, un punto y coma o tres adjetivos seguidos. No detiene nada, pero hay que mirarlo, y casi siempre sobra.

Quitar la palabra que salta y dejar la frase igual no arregla nada. Si la herramienta marca «desempeña un papel fundamental», cambiar «fundamental» por «importante» deja el mismo hueco. Lo que falta es el dato.

## Cuando la herramienta se equivoca

Para callar un hallazgo que no es un defecto se escribe un comentario delante, con la regla y, después de dos puntos, el motivo:

```mdx
{/* prosa-permite no-es-x-es-y: mucha gente cree que volatile sirve para comunicar hilos */}
`volatile` no sirve para comunicar hilos: sirve para otra cosa, y este apartado cuenta cuál.
```

En un `.md` el comentario es `<!-- prosa-permite … -->`, y en un `.ts`, `// prosa-permite …` o `/* prosa-permite … */`. Un `.jsonl` y un `manifiesto.json` no admiten comentarios. Se pueden nombrar varias reglas separadas por comas. El permiso vale para lo que viene justo detrás: el párrafo, la lista o la tabla siguiente, o la propiedad siguiente en un `.ts`. Escrito dentro de un párrafo, vale para ese párrafo.

Los permisos también se revisan, y los tres fallos posibles son errores. `excepcion-sin-motivo` salta cuando falta el motivo, porque quien venga después necesita saber si el permiso sigue teniendo sentido. `excepcion-innecesaria`, cuando el permiso ya no calla nada: el texto cambió y el permiso se quedó, y si se deja tapará un problema nuevo sin que nadie lo vea. `excepcion-desconocida`, cuando la orden o la regla no existen, que suele ser una errata.

## Las reglas, una por una

Los ejemplos de «antes» son reales. Salen del capítulo modelo, de los textos generados por máquina que recoge la página [*Signs of AI writing*](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing) de Wikipedia (traducidos) y de los textos de personas con los que se calibró la herramienta: las *Reglas y consejos sobre investigación científica* de Ramón y Cajal, *Fundamentos de sistemas operativos* (Proyecto LATIn, CC BY-SA 4.0) y artículos de la Wikipedia en español. Que una regla salte en un texto de Cajal no es un fallo: describe lo que hay en la frase, y la norma de este libro es más estricta que la de esos textos.

### Fórmulas

Son todas errores. Solo se dejan entre comillas, cuando el texto cita o menciona la fórmula.

#### `cubrirse`

Anuncia que algo importa en vez de contarlo: «cabe destacar», «es importante señalar», «conviene recordar», «vale la pena mencionar», «hay que tener en cuenta».

> Cabe mencionar que cuando se encuentre en un texto referencia al *almacenamiento primario* siempre se referirá a la memoria, mientras que el *almacenamiento secundario* se refiere a los discos u otros medios de almacenamiento persistente.

Mejor: «En este texto, el *almacenamiento primario* es la memoria, y el *secundario*, los discos y los demás medios que no se borran al apagar.»

#### `resumen`

Cierres que repiten lo que se acaba de leer: «en resumen», «en definitiva», «en suma», «como hemos visto».

> En resumen, la trayectoria formativa de los investigadores en enfermería suele implicar una progresión desde el máster hasta el doctorado, seguida de formación posdoctoral.

Mejor: quitar el párrafo. Quien acaba de leer lo anterior no lo necesita, y el apartado termina mejor en su último dato. «Para terminar» o «para cerrar» solo saltan como bisagra, con su coma detrás: «Para cerrar el descriptor, llama a `close`» es una instrucción y no salta.

#### `inflar-importancia`

Frases que hinchan algo sin decir qué hizo: «desempeña un papel fundamental», «sentó las bases», «marcó un antes y un después», «un momento crucial».

> El Instituto de Estadística de Cataluña se creó oficialmente en 1989, marcando un momento crucial en la evolución de la estadística regional en España.

Mejor: «El Instituto de Estadística de Cataluña se creó en 1989.» Y detrás, lo que hizo. Si fue importante, el lector lo verá.

#### `retos-y-futuro`

El párrafo de «a pesar de sus desafíos» y «el futuro parece prometedor».

> A medida que la economía mundial sigue evolucionando, el derecho económico internacional se enfrenta a nuevos desafíos y oportunidades.

Mejor: el límite concreto, con su número o su contraejemplo. Si no hay ninguno que contar, el párrafo sobra.

#### `anunciar-el-capitulo`

El texto que habla de lo que va a contar: «en este capítulo veremos», «a continuación se explica», «vamos a sumergirnos».

> En este artículo exploraremos las características únicas que hacen de Alamata una ciudad digna de visitar.

Mejor: empezar por el primer dato.

#### `frase-de-asistente`

Frases de quien atiende una consulta: «¡Claro!», «espero que te sirva», «aquí tienes un resumen», «veamos», «¿listo?», «según la información disponible».

> Aunque la información específica sobre la fauna de la montaña es limitada en los resultados de búsqueda proporcionados, es probable que la montaña albergue diversas especies.

Mejor: buscar. Si de verdad no se sabe, decir quién lo ha buscado, dónde y qué encontró. «Aquí tienes los dos archivos», que es como el capítulo modelo presenta su código, no salta.

#### `atribucion-vaga`

Opiniones sin dueño: «muchos expertos consideran», «según diversos estudios», «es bien sabido», «hay quien piensa».

> …pues, como es bien sabido, el *invento* no es otra cosa que la conjunción de dos o más verdades en una resultante útil.

Mejor: decir quién lo dijo y dónde, con su cita, o afirmarlo uno mismo. Calla cuando detrás vienen los nombres («algunos autores, como Knuth, …»), cuando se cita lo que dicen («hay quien piensa «Don't mess with the BLAS»») y cuando esa gente no opina, sino que hace algo: «algunos expertos lo entienden mal».

#### `excusarse-en-las-fuentes`

La excusa de quien no ha buscado: «la información disponible no permite establecer», «no está ampliamente documentado», «los detalles son escasos», «se sabe poco sobre».

Mejor: buscar. Si el dato no consta, di qué fuente has mirado y qué es lo que no dice: «El manual de 1962 no da el tamaño del tambor». Por eso «no está bien documentado» calla si detrás vienen dos puntos con lo que se ha encontrado.

#### `restos`

Lo que se quedó por escribir o lo dejó una herramienta: `TODO`, `FIXME`, «[fecha]», «[describe aquí…]», «2025-XX-XX», `INSERT_SOURCE_URL`, «lorem ipsum», las marcas de cita rotas (`oaicite`, `turn0search0`, `【4†source】`), las etiquetas de Wikipedia como «[cita requerida]» y los enlaces con `utm_source=chatgpt.com`. También el párrafo que se corta a mitad de frase. Uno que acaba en «con» o en coma vale si presenta un programa, una cita o una lista.

Mejor: escribir lo que falta. Si era una cita, comprobar la fuente antes de dejarla.

### Construcciones

#### `no-es-x-es-y` (aviso)

Niega algo para afirmar lo contrario con el mismo verbo.

> Y decimos *tiempo*, porque la patria no es solamente el hogar y el terruño, es también el pasado y el porvenir.

Mejor, con la vara de este libro: «la patria es también el pasado y el porvenir». Se deja cuando deshace una confusión que la gente tiene de verdad, como la de que `volatile` sirve para comunicar hilos. No salta con dos capacidades («no puede prevenirlos, puede detectarlos») ni dentro de una subordinada («como al emitir el salto aún no se sabe adónde irá, se deja un hueco»).

#### `corregir-al-lector` (aviso)

Los demás contrastes que corrigen al lector: «no se trata de X, sino de Y», «X, no Y», «más que X, Y», «no solo X, sino también Y», «no lo copia, lo comparte» y la negación partida en dos frases («No mide cuánto vive. Es una propiedad…»).

> La respuesta es su duración de almacenamiento. No la eliges escribiendo un número: la decide la forma en que creas el objeto.

Mejor, como propone la revisión de oído del capítulo modelo: «La respuesta la da su duración de almacenamiento, que depende de la forma en que creas el objeto.» Se deja si la creencia que se corrige existe y es común, o si el lector acaba de apostar por ella en una predicción. Nombrar la alternativa que se descartó, con su porqué, no es este molde y la regla no lo marca: «TCP numera bytes en lugar de segmentos, y así puede reenviar lo perdido cortado de otra forma».

#### `gerundio-valorativo`

Un gerundio al final de la frase que opina sobre lo dicho: «…, destacando su sencillez», «…, lo que subraya su valor». Es un error.

> A lo largo de los años, la estación ha sido objeto de varias mejoras y esfuerzos de modernización destinados a mejorar las instalaciones y la eficiencia operativa, reflejando su relevancia continua en el panorama del transporte regional y nacional.

Mejor: cortar en «operativa». Si la estación es relevante, que lo diga un dato.

#### `gerundio-de-efecto` (aviso)

Una consecuencia colgada de un gerundio o de «lo que»: «…, permitiendo compartirlas», «…, lo que facilita…».

> En su planteamiento inicial, este mecanismo requería que un proceso declarara *una sola vez* qué recursos requeriría, pero posteriormente la estrategia se modificó, permitiendo que un proceso solicite recursos nuevamente…

Mejor: «Al principio, un proceso declaraba una sola vez qué recursos iba a usar. Después se cambió, y ahora puede volver a pedirlos si antes suelta los que tiene.» Se deja cuando es la forma más corta de decirlo y no se repite en el mismo párrafo.

#### `ser-esquivado` (aviso)

Rodeos para no escribir «es», «tiene» o «hay»: «actúa como», «sirve como», «cuenta con», «alberga», «constituye un pilar».

> La galería 825 sirve como espacio expositivo de la asociación para el arte contemporáneo. La galería cuenta con cuatro espacios independientes.

Mejor: «La galería 825 es la sala de exposiciones de la asociación. Tiene cuatro salas.» Se deja cuando el verbo es el exacto. La regla solo marca las formas de rodeo («representa un avance»), así que «un `int` representa los enteros de −2³¹ a 2³¹ − 1» no salta.

#### `relacion-vaga` (aviso)

Relaciones que no dicen cuál es: «está relacionado con», «se asocia a», «está vinculado a».

> Los múltiples ULT de una sola aplicación se asocian con varios KLT.

Mejor, diciendo la relación: «Los hilos de usuario de una aplicación se ejecutan repartidos sobre varios hilos del núcleo del sistema operativo.»

#### `definir-la-palabra` (aviso)

Definiciones que hablan de la palabra y no de la cosa: «el término *puntero* hace referencia a…». Mejor: «Un puntero es…». Se deja cuando el texto habla de verdad de la palabra, por ejemplo de dónde viene.

#### `triada` (aviso)

Tres cualidades en fila: «rápido, seguro y fiable».

> Las primeras implementaciones presentan fuertes problemas de confiabilidad, rendimiento y seguridad…

Aquí son tres problemas que el texto conoce, y se dejan si después cuenta cada uno. El molde que busca la regla es el de adorno, el que suena completo y no dice cuánto ni frente a qué. No salta con cosas («la pila, el montón y los registros»), con listas de cuatro ni con lo que anuncian unos dos puntos («las metas de la memoria virtual: transparencia, eficiencia y protección»).

#### `remate-con-pregunta`

La pregunta de dos o tres palabras que se contesta en la frase siguiente, como en el ejemplo de la guía: «¿El resultado? Un desastre. ¿La solución? Paginar.». Es un error. Mejor: «El resultado fue un programa que fallaba en producción».

#### `pregunta-y-respuesta` (aviso)

Una pregunta que el propio texto contesta enseguida. Salta si la frase siguiente empieza por «sí», «no», «porque», «entonces», «depende» o «la respuesta», si es una respuesta suelta de ocho palabras o menos («Nadie.», «Todo el programa.») y si un párrafo acaba en una pregunta que el siguiente contesta al empezar.

> ¿Es correcto devolver `&copia`? Sí. A diferencia de `mala`, apunta a un objeto cuya vida no acaba.

Mejor, como propuso la revisión de oído: «Devolver `&copia` es correcto, porque este puntero, a diferencia del de `mala`, lleva a un objeto cuya vida no acaba.» Se deja si es la pregunta que se haría el lector y la respuesta razona en vez de rematar.

#### `sentencia-final` (aviso)

Una frase redonda al final del párrafo: «Y ahí está la clave», «Eso lo cambia todo», «Así de simple», «El sitio era bueno; el momento, no». Solo reconoce esas hechuras. La sentencia redonda escrita con palabras propias no la ve.

#### `telegramas` (aviso)

Tres o más frases seguidas de cuatro palabras o menos: «Sin copias. Sin esperas. Sin sorpresas.» Mejor: una frase que diga qué relación hay entre ellas. Solo mira el texto corrido, así que los pasos de una lista no cuentan.

#### `antitesis-de-adorno` (aviso)

Tres o más antítesis de adorno en el mismo texto, si pasan de una cada dos mil palabras: el quiasmo, que da la vuelta a sus dos mitades, y la que se calla una de ellas.

> Son simétricos: una dirección sin objeto y un objeto sin dirección.

> En Java, una variable local desaparece al cerrar su bloque, como en C. El objeto que señalaba, no: dura mientras algún camino lleve hasta él…

Una o dos pueden ayudar a recordar algo, y la herramienta las deja pasar. «El que escribe, no» tampoco cuenta, porque dice a quién le toca. Las demás se cuentan en una frase normal: «el objeto sigue vivo aunque la variable haya desaparecido».

#### `gerundio-como-adjetivo` (aviso)

> La fuga de antes es nadie diciéndolo.

En español, el gerundio dice cómo o mientras qué ocurre algo. Mejor: «La fuga de antes es que nadie lo diga.» No salta con el que explica cómo se hace: «explica qué es un tipo comparándolo con un conjunto».

### Vocabulario

#### `una-palabra-para-dos-cosas` (aviso)

En el libro, algunas palabras quieren decir una sola cosa. *Devolver* es lo que hace `return`, y la memoria se libera. El *montón* es la zona de la memoria dinámica, y el *montículo*, la estructura de datos. Lo que hace el enlazador es *enlazar*, porque el *enlace* es la propiedad de un nombre. La herramienta marca lo que se sale de ahí y se puede reconocer por las palabras de alrededor.

> La memoria dinámica no tiene esa suerte. Pides A, pides B y devuelves A.

Mejor: «Pides A, pides B y liberas A.»

En un texto que se lee de corrido, además, *núcleo del sistema operativo*, *marco de llamada* y *segmentación del cauce* van enteros la primera vez, salvo dentro de un `<T>` o de un `<Define>`, *bloque* no puede ser a la vez lo que va entre llaves y lo que da `malloc`, y C no puede ser el lenguaje y la tercera opción de una lista.

Lo que está bien dicho se queda: «un montón por hilo» y «un montón de páginas» son una zona de memoria, «este caso C tiene remedio» habla del lenguaje y «la asignación» es el nombre del signo `=`. *Asignación* solo salta en una frase que habla de `malloc`, de `free`, del montón o de un asignador, donde podría ser cualquiera de las dos cosas. Si el capítulo trata justo de eso, deja un permiso con el motivo.

#### `muletilla-de-enfasis` (aviso)

Tres o más en el mismo texto, si pasan de una cada dos mil palabras: «y a ningún otro», «ni una sola», «sin un solo», «cualquier X de cualquier Y». La primera versión del capítulo modelo tenía seis. «Y nada más» no está en la lista, porque casi siempre dice justo eso: «el código en C hace eso y nada más».

> …lo que se declara entre un `begin` y su `end` pertenece a ese trozo del programa y a ningún otro.

Mejor: «pertenece a ese trozo del programa». Se queda la que de verdad corrige una idea del lector.

#### `vocabulario-de-maquina` (aviso)

Tres palabras de la lista de la guía (adjetivos, verbos, nombres abstractos y arranques) en un mismo párrafo, a menos de 150 palabras unas de otras.

> Se consideran un manjar y constituyen elementos fundamentales y apreciados del rico tapiz de la cocina somalí. Un testimonio duradero de la influencia del dominio colonial italiano es la adopción generalizada de la pasta y la lasaña en el panorama culinario local…

Mejor: «La carne y la leche de camello son un manjar. De los años de dominio italiano quedaron la pasta y la lasaña.» No cuentan los usos técnicos («la clave de una tabla», «una clave pública», «robusto frente a fallos», «copia profunda», «estado sólido», «los tipos fundamentales», «el recorrido en inorden») ni lo que va como código.

### Tipografía

#### `guion-largo`

La raya y lo que hace sus veces: un guion corto entre espacios (`a – b`) o dos o tres guiones seguidos. Es un error. Astro ya no convierte `--` en una raya y lo publica tal cual, así que suele ser una raya mal escrita o código sin acentos graves.

> …el operador flecha (->) se ha dejado caer—es posible utilizar el operador punto directamente en un puntero…

Mejor: un punto, una coma o un paréntesis. Una celda de tabla que solo lleva una raya para decir que no hay dato no salta.

#### `emoji`

Emojis en el texto. Es un error. Las flechas, «✓», «✗», «©» y «™» no cuentan.

#### `comillas`

Comillas rectas o inglesas que no van dentro de unas españolas. Es un error.

> Al aparecer las computadoras personales "serias", orientadas a la oficina más que al *hobby*…

Mejor: «serias». Dentro de unas comillas españolas van las inglesas: «me dijo “no”».

#### `negrita-en-exceso` (aviso)

Tres negritas o más en un mismo párrafo o punto de lista, o una frase entera en negrita. Las tablas y los rótulos no cuentan, porque ahí la negrita hace de cabecera. Se deja si cada negrita es un término que se define en ese párrafo.

#### `titulo-en-mayusculas`

Titulares con mayúscula en cada palabra: «Ventajas E Inconvenientes De La Paginación». Es un error. Mejor, una frase con mayúscula solo al principio que diga lo que se aprende. El nombre inglés de algo va en cursiva y lleva las suyas: «El *Network File System* de Sun».

#### `titular-con-numero` (aviso)

Los títulos «N cosas, M cosas», que son un molde del inglés, y «N maneras de». Una lista («Un número, un registro o un sitio de la memoria») y un reparto («Dos raíces, una para cada mitad») no son ese molde. También los que empiezan contando («Las tres casillas malas»), cuando pasan de uno de cada cinco. Los años y el número de orden de un apartado no cuentan, ni un dato que va más adentro: «De ocho vías en adelante se gana poco» dice lo que se aprende. En un archivo de datos solo mira los dos moldes, porque los pasos de un ejemplo o las escenas de un laboratorio no forman un índice.

> Dos archivos, un objeto

Mejor, lo que se aprende allí: «El enlace decide si un nombre se comparte entre archivos».

#### `titulos-con-la-misma-hechura` (aviso)

Tres o más títulos que empiezan igual («Cuando…», «Lo que…», «Por qué…»), si son más de uno de cada cinco. En un índice así cuesta encontrar el apartado que buscas. Repetir el nombre de lo que se cuenta no es un defecto: en un capítulo sobre la caché, varios títulos dirán «caché».

#### `titulo-de-plantilla`

Titulares que valdrían para cualquier capítulo: «Introducción», «Conclusión», «Ventajas e inconvenientes», «Explorando…», «Más allá de…», «…: la clave de…». Es un error.

#### `lista-con-titulos` (aviso)

Listas cuyos puntos empiezan con un título en negrita y dos puntos. La guía las prohíbe cuando trocean un razonamiento, y entonces hay que contarlo en un párrafo con sus «porque» y sus «así que». Si son cosas sueltas, la lista vale. Es lo que pasa en el capítulo modelo con las tres clases de enlace («**Externo**: llega a todo el programa…»): la herramienta avisa y la lista se queda.

#### `salto-de-nivel`

Titulares que se saltan un nivel, como pasar de `##` a `####`. Es un error. En un capítulo el primer titular es `##`, porque el título lo pone la página. En un `.md`, el primero es `#`.

#### `punto-y-coma` (aviso)

Un punto y coma a menos de trescientas palabras, una página, del anterior.

> He tachado tal cual pensamiento empalagosamente lírico o notoriamente inoportuno; he limado el estilo harto frondoso e incorrecto en varios pasajes; y, en fin, he desarrollado algunos capítulos…

En Cajal es estilo. En este libro, uno por página ya es bastante, y casi siempre se cambia por un punto o por un «porque». Los de una enumeración cuyos puntos ya llevan comas hacen falta, y cuentan como uno: «la serie 13 pide un controlador 580; la 12, un 525; la 11, un 450». En un archivo de datos cuenta cada campo por separado.

#### `dos-puntos` (aviso)

Más de nueve dos puntos dentro de las frases por cada mil palabras, si además ganan a los «porque», «así que» y «por eso» juntos. Sale una vez por archivo, en los primeros. No cuentan los que presentan un programa o una lista al final de un párrafo.

> La respuesta es su duración de almacenamiento. No la eliges escribiendo un número: la decide la forma en que creas el objeto.

Desde que no usamos la raya, el mismo tic se ha pasado aquí. Unos dos puntos seguidos de otros montan adivinanzas y las resuelven, y el razonamiento se queda sin sus conjunciones. Si lo que viene detrás es la causa, escribe «porque». Si es la consecuencia, «así que».

#### `numeros`

La *Ortografía* de la RAE, que es la norma del libro ([cómo se escriben](escribir-un-capitulo.md#cómo-suena)): cuatro cifras juntas, cinco o más en grupos de tres con un espacio fino irrompible, decimales con coma. Es un error, y el aviso trae el número ya bien escrito.

> …un presupuesto total de 1.000 a 1.200 pesetas.

Mejor: «de 1000 a 1200 pesetas».

Una coma también puede separar millares, a la inglesa. Dos grupos («1,048,576») no pueden ser otra cosa y saltan. Uno solo («1,024») no se ve, porque también es un decimal bien escrito.

Un punto entre cifras también puede ser una versión o un apartado, así que un decimal con punto solo salta si detrás va una unidad (`2.5 GHz`). Cinco cifras seguidas saltan si se está contando algo (`65536 páginas`) y callan si son un nombre («el 80386», «ISO 14882»). Las asignaturas del MIT («6.172») se reconocen si la frase dice que lo son.

#### `linea-de-separacion`

Una línea horizontal (`---` sola en su línea). Es un error.

#### `tabla-para-dos-datos` (aviso)

Una tabla de cuatro celdas o menos, cabecera incluida. Dos datos se cuentan en una frase.

### Ritmo

#### `faltan-frases-largas` (aviso)

Un texto de sesenta frases o más en el que menos de una de cada treinta pasa de 30 palabras. Sale una sola vez, con la cuenta. Cuentan las frases de los párrafos, con todo lo que se lee en ellas: también el código y lo que va entre comillas.

> Solo 7 de las 423 frases de este texto pasan de 30 palabras: faltan las que llevan su porqué dentro.

En una lámina cuentan los párrafos de sus relatos, sin el destino de los enlaces ni las obras que se citan.

Las dos cifras salen de medir. En los 17 textos de personas que tienen sesenta frases o más, las largas nunca bajan del 9,9 %, y con menos frases que esas un par de largas cambian la cuenta. En los 34 primeros capítulos del libro va del 1,7 al 9 %. Pedir lo de los primeros marcaría el libro entero, y el límite está donde se quedan los cuatro más bajos.

El arreglo no es contar palabras. Busca dos o tres frases seguidas que sean causa y efecto y júntalas con su «porque», su «así que» o su «aunque».

### Jerga

#### `bajo-el-capo`

«Bajo el capó», «en las tripas», «por debajo,» al empezar la frase. Es un error. Mejor, decir dónde: en el ensamblador, en la memoria, en el núcleo del sistema operativo.

#### `anglicismo` (aviso)

Palabras inglesas o calcos que tienen una palabra corriente en español: «performance», «overhead», «trade-off», «setear», «testear», «parsear». El mensaje dice cuál usar.

> Al cambiar de un proceso a otro el sistema operativo (mediante el dispatcher) genera lo que se conoce como overhead, que es tiempo desperdiciado por el procesador para realizar un cambio de contexto…

Mejor: «Al cambiar de un proceso a otro, el sistema operativo gasta tiempo en el cambio de contexto.» No salta en cursiva, que es como se presenta la palabra inglesa la primera vez, ni con los nombres de la ontología, ni con un nombre propio: el curso «Performance Ninja».

## El capítulo modelo y la revisión de oído

El corrector de oído leyó entera la primera versión del capítulo modelo (commit `de338da`: `contenido/v2/ambito-y-vida.mdx` y `contenido/disecciones/dis-static.ts`) y contó los defectos uno a uno. Sobre los mismos archivos, `pnpm prosa` no da ningún error y sí 33 avisos, y casi todos señalan lo que él había anotado: seis muletillas, siete títulos que empiezan contando, las preguntas que se contestan solas, los dos gerundios, los dos puntos y las palabras con dos sentidos. Sus dos antítesis no llegan al límite de tres. Uno es dudoso («no lo usa al ejecutarse; lo lee») y otro está bien como está, el de la lista de las tres clases de enlace.

La versión corregida (`be287fe`) tiene un aviso, y es un acierto: usa *marco* sin haber dicho que es de llamada.

### Lo que no puede encontrar

Todo lo que depende del sentido. Los modismos mal usados («no van de uno en uno» en A1, «guarda las distancias» en A2), los calcos («débilmente unida a la definición» en M12, «en toda la cual» en B2), la concordancia, el modo y los tiempos (A13, B8, B13, M13), los antecedentes que faltan (A8, B5, M26, B18), las palabras que cambian de sentido sin una lista que lo prevea («designar» y «señalar» en M19, la vida medida en líneas en M7 y M8, «C» como lenguaje y como diseño en A5), lo que es falso (A11, A12 y «no se acaba nunca» en A3), los titulares que no dicen lo que se aprende, las personificaciones y analogías de adorno, y si una corrección tiene motivo o no. Tampoco lo que la revisión deja fuera de su encargo (la tabla que contradice al texto, el fragmento de la disección que no compila). Tampoco lee los comentarios de los programas de ejemplo.

## Cifras de la calibración

Una herramienta que se queja de lo que está bien acaba ignorada, así que lo primero que se mide son sus falsas alarmas.

| Texto | Errores | Avisos | De ellos, falsos |
|---|---|---|---|
| Los ocho planes y la ontología | 0 | 8 | Dos, en la misma frase: «No reserva memoria ni un turno en la unidad», que aclara un nombre que engaña |
| Las 1838 fichas de las obras | 0 | 3 | Ninguno claro |
| Los 41 capítulos que hay en `main` el 22 de diciembre | 4 | 38 | Uno dudoso: «es el aviso saliendo por la terminal». Los errores son números que podían partirse entre dos líneas, o de cuatro cifras separadas |
| Láminas, disecciones, ecuaciones y demás datos de `contenido/` | 14 | 3 | Ninguno. Los errores son también números |
| 70 archivos de textos de laboratorios e instrumentos y 618 manifiestos, de las ramas del 22 de diciembre | 5 | 21 | 4 avisos: «Con GCC, optimizando» |
| El capítulo modelo ya corregido | 0 | 1 | Ninguno |
| Prosa escrita por personas, 120 903 palabras | 280 | 272 | 4 de los 116 que no son de rayas, comillas ni puntos y coma |
| Otros diez artículos de la Wikipedia en español, 44 000 palabras | 107 | 32 | 3 de los 26 que no son de rayas, comillas, puntos y coma ni niveles de título |

La prosa humana son las *Reglas y consejos* de Cajal, seis capítulos de *Fundamentos de sistemas operativos* y veinte artículos de la Wikipedia en español tal como estaban en junio de 2021. Casi todo lo que sale ahí son costumbres que este libro evita y otros no: 182 rayas y guiones dobles, 27 comillas rectas, 227 párrafos con más de un punto y coma, y fórmulas como «cabe mencionar» o «en suma». Los otros 116 hallazgos se han leído uno a uno. Los cuatro falsos son «achicar el marco de la indagación», «la segmentación del óvulo fecundado», una *segmentación* que es la de la memoria y el nombre propio *Common Internet File System* en un título.

Al otro lado, con 80 párrafos escritos a la manera de una máquina, 60 tienen algún hallazgo (75 %). El objetivo era nueve de cada diez. Se escapan sobre todo el cambio de palabra para no repetirla y la importancia hinchada con palabras corrientes.

Lo que se espera de `pnpm prosa` es que revise lo que cambia una rama en menos de 5 s. Con el ordenador libre, un capítulo gasta alrededor de segundo y medio de procesador. Una rama con un capítulo, sus láminas y sus ejemplos (41 archivos) gasta una vez y media lo que ese capítulo solo. El libro entero no tiene límite de tiempo.
