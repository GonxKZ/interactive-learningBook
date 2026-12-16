# Revisar el estilo con `pnpm prosa`

`pnpm prosa` lee el texto que llega al lector y señala los rasgos que prohíbe la [guía de naturalidad](escribir-con-naturalidad.md). Encuentra lo que una máquina puede reconocer: fórmulas de relleno, moldes de frase, tipografía, palabras de más. No sabe si una frase es cierta, si una palabra cambia de sentido a mitad de capítulo ni si un párrafo suena bien en voz alta. Eso sigue siendo trabajo de quien escribe y de quien revisa, con la guía en la mano.

## Cómo se usa

```sh
pnpm prosa                                   # todo lo que hay en contenido/
pnpm prosa contenido/v2/ambito-y-vida.mdx    # un archivo
pnpm prosa contenido/disecciones             # una carpeta, con sus subcarpetas
pnpm prosa --json contenido                  # lo mismo, para otra herramienta
```

Lee archivos `.mdx`, `.md` y `.ts`. En una carpeta se salta las ocultas, `node_modules` y los archivos de pruebas. Cada hallazgo sale así. Este es real, del capítulo modelo:

```text
contenido/v2/ambito-y-vida.mdx:274:97  aviso  corregir-al-lector
    «No la eliges escribiendo un número: la decide»
    «No la eliges escribiendo un número: la decide» corrige una idea que nadie ha defendido.
```

Primero el archivo, la línea y la columna donde empieza, la gravedad y la regla. Debajo, el fragmento y lo que le pasa. Al final salen el recuento y, para cada regla que ha aparecido, cómo se arregla. Con `--json` sale un objeto con `archivos`, `errores`, `avisos` y `hallazgos`, y cada hallazgo lleva `ruta`, `linea`, `columna`, `lineaFinal`, `columnaFinal`, `regla`, `gravedad`, `fragmento`, `mensaje` y `arreglo`.

La orden termina con código 1 si hay algún error y con 0 si solo hay avisos. Un MDX que no se puede analizar da el error `archivo-ilegible`, en el sitio donde falla el analizador.

## Qué lee y qué no

En un capítulo lee los párrafos, los titulares, los puntos de las listas, las celdas de las tablas y el texto de los componentes que lo tienen (`Nota`, `Comparativa`, `Ejercicio`, `Predice` con sus `Opcion`, `Respuesta`, `Pista` y `Solucion`). También lee los atributos que se ven en la página: `titulo`, `pregunta` y `adelanto`. No lee los bloques de código, las fórmulas, los componentes sin prosa (`F`, `Lamina`, `Diseccion`, `Codigo`, `Salida` y los demás de la lista de componentes), las citas en bloque ni los comentarios.

En un `.ts` recorre el árbol sintáctico y lee los campos que el lector ve en las fichas y en los datos (`titulo`, `nombre`, `queEs`, `porQue`, `explicacion`, `detalle`, `seLee`, `pregunta`, lo que una lámina `omite` y otros cuarenta), con su marcado: lo que va entre acentos graves es código.

El código, las fórmulas y las direcciones web no se revisan nunca. Lo que va entre comillas se revisa como tipografía, porque unas comillas rectas siguen siéndolo dentro de una cita, pero no como voz del autor: «cabe destacar» entre comillas es una mención y no una fórmula. Las palabras en cursiva y los términos de la ontología (el `nombre` y las `variantes` de cada término de `contenido/ontologia/`) no cuentan como anglicismos.

## Errores y avisos

Un error es algo que no tiene uso legítimo en el libro: una fórmula de relleno, una raya, unas comillas rectas. Detiene la construcción. Un aviso es algo que a veces es la mejor forma de decirlo, como un contraste, un punto y coma o tres adjetivos seguidos. No detiene nada, pero hay que mirarlo, y casi siempre sobra.

Quitar la palabra que salta y dejar la frase igual no arregla nada. Si la herramienta marca «desempeña un papel fundamental», cambiar «fundamental» por «importante» deja el mismo hueco. Lo que falta es el dato.

## Cuando la herramienta se equivoca

Para callar un hallazgo que no es un defecto se escribe un comentario delante, con la regla y, después de dos puntos, el motivo:

```mdx
{/* prosa-permite no-es-x-es-y: mucha gente cree que volatile sirve para comunicar hilos */}
`volatile` no sirve para comunicar hilos: sirve para otra cosa, y este apartado cuenta cuál.
```

En un `.md` el comentario es `<!-- prosa-permite … -->`, y en un `.ts`, `// prosa-permite …` o `/* prosa-permite … */`. Se pueden nombrar varias reglas separadas por comas. El permiso vale para lo que viene justo detrás: el párrafo, la lista o la tabla siguiente, o la propiedad siguiente en un `.ts`. Escrito dentro de un párrafo, vale para ese párrafo.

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

Opiniones sin dueño: «muchos expertos», «diversos estudios», «es bien sabido», «según los expertos», «hay quien piensa».

> …pues, como es bien sabido, el *invento* no es otra cosa que la conjunción de dos o más verdades en una resultante útil.

Mejor: decir quién lo dijo y dónde, con su cita, o afirmarlo uno mismo. Calla cuando detrás vienen los nombres: «algunos autores, como Knuth, …».

#### `marcador-de-relleno`

Huecos que se quedaron sin rellenar: `TODO`, `FIXME`, `XXX`, `TBD`, «[fecha]», «[insertar …]», «lorem ipsum». Los huecos con otra forma («2025-XX-XX», «[describe aquí…]») y las marcas de otras herramientas llegan en la próxima versión.

### Construcciones

#### `no-es-x-es-y` (aviso)

Niega algo para afirmar lo contrario con el mismo verbo.

> Y decimos *tiempo*, porque la patria no es solamente el hogar y el terruño, es también el pasado y el porvenir.

Mejor, con la vara de este libro: «la patria es también el pasado y el porvenir». Se deja cuando deshace una confusión que la gente tiene de verdad, como la de que `volatile` sirve para comunicar hilos. No salta con dos capacidades («no puede prevenirlos, puede detectarlos») ni dentro de una subordinada («como no es primo, es compuesto»).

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

Aquí son tres problemas que el texto conoce, y se dejan si después cuenta cada uno. El molde que busca la regla es el de adorno, el que suena completo y no dice cuánto ni frente a qué. No salta con cosas («la pila, el montón y los registros») ni con listas de cuatro.

#### `pregunta-retorica-breve`

La pregunta de dos o tres palabras que se contesta en la frase siguiente, como en el ejemplo de la guía: «¿El resultado? Un desastre. ¿La solución? Paginar.». Es un error. Mejor: «El resultado fue un programa que fallaba en producción».

#### `pregunta-y-respuesta` (aviso)

Una pregunta que el propio texto contesta en la frase siguiente, cuando la respuesta empieza por «sí», «no», «porque», «pues», «entonces», «depende» o «la respuesta».

> ¿Es correcto devolver `&copia`? Sí. A diferencia de `mala`, apunta a un objeto cuya vida no acaba.

Mejor, como propone la revisión de oído: «Devolver `&copia` es correcto, porque este puntero, a diferencia del de `mala`, lleva a un objeto cuya vida no acaba.» Se deja si es la pregunta que se haría el lector y la respuesta razona en vez de rematar.

#### `sentencia-final` (aviso)

Una frase redonda al final del párrafo: «Y ahí está la clave», «Eso lo cambia todo», «Así de simple», «El sitio era bueno; el momento, no». Hoy solo reconoce esas hechuras. La sentencia redonda escrita con palabras propias no la ve.

#### `telegramas` (aviso)

Tres o más frases seguidas de cuatro palabras o menos: «Sin copias. Sin esperas. Sin sorpresas.» Mejor: una frase que diga qué relación hay entre ellas. Solo mira el texto corrido, así que los pasos de una lista no cuentan.

### Vocabulario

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

Titulares con mayúscula en cada palabra: «Ventajas E Inconvenientes De La Paginación». Es un error. Mejor, una frase con mayúscula solo al principio que diga lo que se aprende.

#### `titulo-de-plantilla`

Titulares que valdrían para cualquier capítulo: «Introducción», «Conclusión», «Ventajas e inconvenientes», «Explorando…», «Más allá de…», «…: la clave de…». Es un error.

#### `lista-con-titulos` (aviso)

Listas cuyos puntos empiezan con un título en negrita y dos puntos. La guía las prohíbe cuando trocean un razonamiento, y entonces hay que contarlo en un párrafo con sus «porque» y sus «así que». Si son cosas sueltas, la lista vale. Es lo que pasa en el capítulo modelo con las tres clases de enlace («**Externo**: llega a todo el programa…»): la herramienta avisa y la lista se queda.

#### `salto-de-nivel`

Titulares que se saltan un nivel, como pasar de `##` a `####`. Es un error. En un capítulo el primer titular es `##`, porque el título lo pone la página. En un `.md`, el primero es `#`.

#### `punto-y-coma` (aviso)

Un punto y coma a menos de trescientas palabras, una página, del anterior.

> He tachado tal cual pensamiento empalagosamente lírico o notoriamente inoportuno; he limado el estilo harto frondoso e incorrecto en varios pasajes; y, en fin, he desarrollado algunos capítulos…

En Cajal es estilo. En este libro, uno por página ya es bastante, y casi siempre se cambia por un punto o por un «porque». En un archivo de datos cuenta cada campo por separado, porque cada uno se lee en su sitio: la `frontera` de un término no comparte página con su `necesidad`.

#### `linea-de-separacion`

Una línea horizontal (`---` sola en su línea). Es un error.

#### `tabla-para-dos-datos` (aviso)

Una tabla de cuatro celdas o menos, cabecera incluida. Dos datos se cuentan en una frase.

### Jerga

#### `bajo-el-capo`

«Bajo el capó», «en las tripas», «por debajo,» al empezar la frase. Es un error. Mejor, decir dónde: en el ensamblador, en la memoria, en el núcleo del sistema operativo.

#### `anglicismo` (aviso)

Palabras inglesas o calcos que tienen una palabra corriente en español: «performance», «overhead», «trade-off», «setear», «testear», «parsear». El mensaje dice cuál usar.

> Al cambiar de un proceso a otro el sistema operativo (mediante el dispatcher) genera lo que se conoce como overhead, que es tiempo desperdiciado por el procesador para realizar un cambio de contexto…

Mejor: «Al cambiar de un proceso a otro, el sistema operativo gasta tiempo en el cambio de contexto.» No salta en cursiva, que es como se presenta la palabra inglesa la primera vez, ni con los nombres de la ontología.

## El capítulo modelo y la revisión de oído

El corrector de oído leyó entero `contenido/v2/ambito-y-vida.mdx` (commit `de338da`) y `contenido/disecciones/dis-static.ts`, y contó los defectos uno a uno. Sobre los mismos archivos, `pnpm prosa` da ningún error y cuatro avisos. Los códigos entre paréntesis (A3, M1, B6…) son los de su informe.

| Línea | Regla | Fragmento | Juicio |
|---|---|---|---|
| 86 | `corregir-al-lector` | «no lo usa al ejecutarse; lo lee» | Dudoso también para la revisión |
| 201 | `lista-con-titulos` | «**Externo**:» | Cosas sueltas: la lista se queda |
| 274 | `corregir-al-lector` | «No la eliges escribiendo un número: la decide» | Acierto (M1) |
| 552 | `pregunta-y-respuesta` | «¿Es correcto devolver `&copia`? Sí» | Acierto (M2) |

Lo que la revisión cuenta en cero (vocabulario de máquina, rodeos de «ser», fórmulas, rayas, comillas rectas, puntos y coma demasiado juntos) la herramienta también lo da en cero.

### Lo que podría encontrar y llegará en la próxima versión

- Las preguntas que se contestan en el párrafo siguiente: L272 acaba en «¿Desde cuándo y hasta cuándo?» y L274 empieza por «La respuesta es».
- Las respuestas sueltas: los cuatro pasos del recorrido de la disección («¿Cuánto dura el sitio? Todo el programa.», M20) y L566, «¿Quién debe decirlo? C contesta…» (A4). Empiezan por «Nadie», «Todo», «Uno», «Que» o por alguien que contesta.
- «Y no por descuido» al final de la frase (L5, M3).
- La negación partida con el mismo verbo: «no empieza en la llave… Empieza al terminar…» (L122, M4).
- Los dos puntos como conector. El capítulo tiene 60 dentro de una frase frente a 33 «porque», «así que» y «por eso» juntos, y el aviso saldrá cuando los primeros superen a los segundos.
- El ritmo: diez rachas de seis frases o más de entre 8 y 20 palabras, con la medida de la revisión calibrada en textos de personas.
- Las sentencias finales, como proporción: 17 de 119 párrafos acaban en una frase redonda, y el aviso saldrá cuando pase de uno de cada diez. Si la frase repite lo anterior, eso no lo verá.
- Los titulares: el molde «Dos archivos, un objeto» (M33, M34, M36, M38), los que empiezan por un número (9 de 35), los que comparten hechura («Cuando…» en A14 y M35, «falso amigo» en M39) y la etiqueta «Sobre las traducciones» (M41).
- Las muletillas de énfasis: seis «y nada más» o «y a ningún otro» (B6) y «cualquier X de cualquier Y».
- La tríada de adorno con la misma palabra delante: «cualquier barra, cualquier franja o cualquier flecha» (L103, A12).
- La antítesis elíptica al final de la frase: «El objeto que señalaba, no:» (L518).
- Las palabras de la tabla del reparto: «devolver» para la memoria (A7), «bloque» para un trozo de memoria en un capítulo que también tiene bloques entre llaves (A6, M11), «montón» como cantidad (M27) y «sitio» como lugar (A9).
- El gerundio que hace de adjetivo o de nombre: «la línea quebrada es el programa ejecutándose» (M24), «la fuga de antes es nadie diciéndolo» (A3).
- El «uno» impersonal en un libro que tutea: «uno cree estar siempre en la primera casilla» (B12).

### Lo que no puede encontrar

Todo lo que depende del sentido. Los modismos mal usados («no van de uno en uno» en A1, «guarda las distancias» en A2), los calcos («débilmente unida a la definición» en M12, «en toda la cual» en B2), la concordancia, el modo y los tiempos (A13, B8, B13, M13), los antecedentes que faltan (A8, B5, M26, B18), las palabras que cambian de sentido sin una lista que lo prevea («designar» y «señalar» en M19, la vida medida en líneas en M7 y M8, «C» como lenguaje y como diseño en A5), lo que es falso (A11, A12 y «no se acaba nunca» en A3), los titulares que no dicen lo que se aprende, las personificaciones y analogías de adorno, y si una corrección tiene motivo o no. Tampoco lo que la revisión deja fuera de su encargo (la tabla que contradice al texto, el fragmento de la disección que no compila). Los comentarios de los programas de ejemplo y los títulos de sus manifiestos no los lee, porque no están en `contenido/`.

## Cifras de la calibración

Con 152 791 palabras de prosa escritas por personas (Cajal, *Fundamentos de sistemas operativos* y veinte artículos de la Wikipedia en español anteriores a 2021):

- 375 errores, 2,45 por cada mil palabras: 183 rayas y guiones dobles, 131 comillas rectas y 61 fórmulas.
- 440 avisos, 2,88 por cada mil: 370 puntos y coma y 70 de construcciones, tríadas y anglicismos.
- 2 hallazgos que la regla no debía dar, 0,013 por cada mil: un contraste dentro de una subordinada con inciso y una negrita que el Markdown del artículo inventa al leer `__STDC__` sin acentos graves.

Con 80 párrafos escritos a la manera de una máquina, 59 tienen algún hallazgo (74 %). El objetivo era nueve de cada diez. Se escapan sobre todo el ritmo de metrónomo, el cambio de palabra para no repetirla y la importancia hinchada con palabras corrientes.

Cien capítulos de 7346 palabras tardan 8,6 s en la máquina de desarrollo. El objetivo son 5 s, y la próxima versión reparte los archivos entre varios hilos.
