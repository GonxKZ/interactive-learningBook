# Estado del proyecto

Última actualización: 23 de diciembre de 2026.

Aquí solo figura como terminado lo que está fusionado y comprobado. Cada cifra procede de una ejecución real.

## En una mirada

| Fase | Qué incluye | Estado |
|---|---|---|
| 0 | Decisiones de arquitectura, tipos compartidos, calidad automática, esqueleto de la aplicación | Terminada |
| 1 | Biblioteca, lectura, láminas, núcleo de los laboratorios, evidencia, componentes del texto, historia, explorador, buscador, auditorías | En `main`, también las láminas que se levantan, las páginas de la historia, el glosario y los mitos. Faltan los dibujos de los simuladores |
| 2 | Los ocho volúmenes y los doce laboratorios | 250 capítulos de 292 escritos, revisados y en `main`. Los simuladores calculan, y casi todos esperan a su dibujo |
| 3 | Auditorías técnica, visual y de rendimiento del libro entero | Sin empezar |

## Qué se puede leer hoy

| Volumen | Capítulos | Cuáles |
|---|---|---|
| 1 | 31 de 33 | Qué es calcular. Leer un programa en C. Lo que ninguna máquina puede decidir. Cuánto cuesta calcular. Cómo se guarda un entero. Del interruptor a la puerta. De la puerta a la suma. Circuitos que recuerdan. La máquina que guarda sus propias instrucciones. Números con coma. Cuando sumar está mal. El orden de los bytes y el texto. El contrato entre software y hardware. Leer ensamblador. Llamar y volver. La cadena de montaje. Adivinar el camino. Muchos registros con el mismo nombre. Ejecutar fuera de orden. La huella de lo que nunca ocurrió. El muro de memoria. Varios núcleos, una memoria. El orden que nadie prometió. DRAM por dentro. Un ordenador sin sistema operativo. Del botón de encendido a main. Hablar con el hardware. Que el hardware te avise. Un sistema operativo de bolsillo. Llegar a tiempo. Programas empotrados que no se enredan |
| 2 | 35 de 35 | Alguien tiene que repartir. Un programa en marcha. Hilos y cambios de contexto. Cruzar al núcleo. A quién le toca. Un espacio de direcciones para cada uno. Traducir una dirección a mano. Una caché para las traducciones. Fallos que no son errores. Archivos en la memoria. Cuando no cabe todo. Páginas enormes. Cuánta memoria usa esto. Del nombre al byte en el disco. Sobrevivir a un apagón. Máquinas virtuales. Contenedores. El mismo programa en otros seis lenguajes. Qué hay en la memoria. Cómo se llega a un objeto. Cuatro preguntas sobre un nombre. De un archivo a un proceso. Una struct por dentro. Punteros y arrays en C. Pedir y liberar memoria. Datos y operaciones. Un asignador por dentro. Asignadores con un propósito. Asignadores para muchos núcleos. Qué puede apuntar a qué. De dónde viene un puntero. Catálogo de errores de memoria. Detectarlos. Ponérselo difícil al atacante. Que el hardware compruebe cada puntero |
| 3 | 29 de 31 | Programar sin lenguaje. Funciones y símbolos. Bloques y gramáticas. De CPL a C. Objetos y abstracción. Tipos que se deducen. El mapa entero. Cómo se juzga un lenguaje. El huevo y la gallina. Un lenguaje no es su implementación. Leer cualquier gramática. Del texto al árbol. De abajo arriba. Del árbol al significado. Decir exactamente qué hace un programa. Un intérprete que recorre el árbol. Una máquina virtual. Bajar hasta LLVM. Qué pasa al escribir cc. La representación intermedia. Saber sin ejecutar. Optimizar sin cambiar el significado. Comportamiento indefinido. Elegir instrucciones y registros. Unidades de traducción. Archivos objeto. Enlazar. API, ABI y hablar entre lenguajes. Investigar una duda |
| 4 | 43 de 50 | Quién decide qué es C. De C con clases a C++26. C++ no contiene a C. Qué es un tipo. Tipos que significan algo. El contexto manda. Base más declarador. Tipos sin nombre y const por capas. Referencias. Una función de arriba abajo. Calcular al compilar. Declarar, inicializar, asignar, llamar. Precedencia no es orden. Conversiones y moldes. Una clase y su invariante. Construir y destruir. Liberar al salir del ámbito. Copiar un objeto. Operadores para tus tipos. Categorías de valor. Mover un objeto. Punteros inteligentes. Herencia y funciones virtuales. Herencia múltiple y tipos en ejecución. Lo que deducen auto y decltype. Lo que dice la teoría de tipos. Parametrizar lo que estaba fijo. Familias de tipos. Qué ocurre al usar una plantilla. Cómo se deduce T. Reenviar argumentos sin cambiarlos. Nombres que dependen. Sobrecargar y especializar. Programas que preguntan por tipos. Paquetes y lambdas. Un envoltorio que lo reúne todo. Un algoritmo para cualquier contenedor. Rangos y vistas. Borrar el tipo. Cuando algo sale mal. Contratos. Corutinas en C++. Lo que trajeron C++20 y C++23 |
| 5 | 28 de 31 | Lo que cambia de un estilo de programar a otro. Programas que no dan órdenes paso a paso. Funciones que recuerdan. Calcular solo cuando hace falta. Datos que no cambian nunca. Funciones que se detienen y siguen después. Esperar sin bloquear un hilo. La máquina virtual de Java. Qué hay dentro de un objeto de Java. Las cadenas de Java. Genéricos que se borran al compilar. Dos cosas que Java llama stream. Compilar mientras el programa se ejecuta. Saber qué memoria sigue viva. Recolectores que mueven los objetos. Casi todos los objetos mueren jóvenes. En Python las variables son nombres. En CPython todo es un PyObject. Cómo ejecuta CPython tu programa. En Rust cada valor tiene un dueño. Prestar un valor sin entregarlo. Cuánto dura un préstamo. Rasgos y genéricos en Rust. Cambiar algo a través de una referencia compartida. Compartir datos entre hilos en Rust. Futuros y Pin en Rust. Lo que permite unsafe y lo que exige a cambio. Demostrar que un programa en Rust es correcto |
| 6 | 22 de 35 | Arrays, vectores y listas. Tablas hash. SwissTables. Árboles que se equilibran. Árboles para la caché. Colas de prioridad. Ordenar. Datos a la medida de la caché. Trabajar por teselas. Algoritmos que no conocen la caché. Varias cosas a la vez. Uno cada vez. Cerrojos de verdad. Esperar y avisar. El modelo de memoria I: ocurre antes. El modelo de memoria II: acquire, release y compañía. Del modelo al silicio. Patologías. Medir de verdad. Mirar por dentro. Lo que el compilador hace por ti. Una instrucción, muchos datos |
| 7 | 44 de 51 | Mucho con casi nada. El bucle del juego. Mover cuerpos. Detectar choques. Repartir un fotograma. Dibujar menos. El grafo del fotograma. La GPU decide qué dibujar. Pensar en los datos. Cinco arquitecturas para el mismo problema. ECS por dentro. Dividir para entender. Patrones clásicos I: comportamiento. Patrones clásicos II: estructura. Patrones clásicos III: recorrer, interpretar y crear. Idiomas de C++ y de Rust. Patrones funcionales en memoria. Patrones que nacieron en los juegos. Servidores que atienden a miles a la vez. Salir del proceso: avisos, copias y anillos compartidos. Latencia, TCP, UDP y TLS. HTTP, WebSocket y WebRTC byte a byte. Llamar a otra máquina. Del objeto a los bytes y vuelta. Colas, lotes y contrapresión. Páginas, buffer pool y B+-Tree en disco. Escribir en orden, ordenar después. Hacer como si nadie más estuviera. Volver a un estado correcto tras una caída. Ordenar sucesos sin un reloj común. Lo que ningún protocolo puede prometer. Ponerse de acuerdo con Paxos. Ponerse de acuerdo con Raft. Generales traidores. Repartir los datos. Escribir sin coordinarse: Dynamo y CRDT. Transacciones entre máquinas. Hiperescala I: GFS, MapReduce y Bigtable. Hiperescala II: cachés, fotos, grafos, series y registros. Patrones de la nube. Que un servicio caído no tumbe a los demás. Fiabilidad en producción. Repartir la carga y las máquinas. Diseñar un sistema entero |
| 8 | 18 de 26 | Treinta y dos a la vez. Registros y memorias pequeñas. Memoria compartida del bloque. Memoria global. Cruzar el bus. Memoria unificada. Solapar. De CUDA a SASS. Qué C++ se puede usar en un kernel. Sumar un vector entre miles de hilos. Sumas de prefijos, histogramas y ordenar. Multiplicar matrices en la GPU. Las unidades de multiplicar matrices. La atención sin escribir la matriz entera. Ocupación, latencia y techos. Las bibliotecas de CUDA. Escribir kernels por teselas sin bajar a cada hilo. Repartir el trabajo entre varias GPU |

El texto, las citas, los programas y los ejercicios están completos. Se leen pasando páginas, a doble página o de una en una según la ventana, y sus programas se tocan pieza a pieza. Las láminas que ya tienen montaje, 82 de 301, se levantan del papel y se descomponen; las demás enseñan sus piezas en texto. Donde va un simulador que aún no tiene dibujo, la página lo dice.

## Qué hay en `main`

| Contenido | PR |
|---|---|
| Herramientas, integración continua y reglas del repositorio | [#1](https://github.com/GonxKZ/interactive-learningBook/pull/1), [#33](https://github.com/GonxKZ/interactive-learningBook/pull/33), [#50](https://github.com/GonxKZ/interactive-learningBook/pull/50), [#55](https://github.com/GonxKZ/interactive-learningBook/pull/55), [#65](https://github.com/GonxKZ/interactive-learningBook/pull/65) |
| Decisiones de arquitectura, tipos compartidos y aplicación de Astro | [#2](https://github.com/GonxKZ/interactive-learningBook/pull/2), [#3](https://github.com/GonxKZ/interactive-learningBook/pull/3) |
| La biblioteca abierta desde una instantánea, las tildes de los textos históricos y las correcciones del catálogo: 422 obras con la licencia, el título o la autoría corregidos | [#17](https://github.com/GonxKZ/interactive-learningBook/pull/17), [#4](https://github.com/GonxKZ/interactive-learningBook/pull/4), [#39](https://github.com/GonxKZ/interactive-learningBook/pull/39), [#79](https://github.com/GonxKZ/interactive-learningBook/pull/79), [#93](https://github.com/GonxKZ/interactive-learningBook/pull/93) |
| Fichas de 1838 de las 1840 obras | [#12](https://github.com/GonxKZ/interactive-learningBook/pull/12), [#13](https://github.com/GonxKZ/interactive-learningBook/pull/13), [#15](https://github.com/GonxKZ/interactive-learningBook/pull/15), [#16](https://github.com/GonxKZ/interactive-learningBook/pull/16), [#18](https://github.com/GonxKZ/interactive-learningBook/pull/18), [#19](https://github.com/GonxKZ/interactive-learningBook/pull/19), [#21](https://github.com/GonxKZ/interactive-learningBook/pull/21), [#23](https://github.com/GonxKZ/interactive-learningBook/pull/23), [#31](https://github.com/GonxKZ/interactive-learningBook/pull/31) |
| Planes de los ocho volúmenes | [#6](https://github.com/GonxKZ/interactive-learningBook/pull/6), [#7](https://github.com/GonxKZ/interactive-learningBook/pull/7), [#8](https://github.com/GonxKZ/interactive-learningBook/pull/8), [#20](https://github.com/GonxKZ/interactive-learningBook/pull/20), [#22](https://github.com/GonxKZ/interactive-learningBook/pull/22), [#24](https://github.com/GonxKZ/interactive-learningBook/pull/24), [#26](https://github.com/GonxKZ/interactive-learningBook/pull/26), [#28](https://github.com/GonxKZ/interactive-learningBook/pull/28) |
| Páginas de la biblioteca, con sus filtros, y consultas de la historia | [#11](https://github.com/GonxKZ/interactive-learningBook/pull/11), [#10](https://github.com/GonxKZ/interactive-learningBook/pull/10), [#48](https://github.com/GonxKZ/interactive-learningBook/pull/48), [#62](https://github.com/GonxKZ/interactive-learningBook/pull/62) |
| Ejemplos ejecutados y sus resultados, y programas de C y C++ grabados línea a línea | [#32](https://github.com/GonxKZ/interactive-learningBook/pull/32), [#36](https://github.com/GonxKZ/interactive-learningBook/pull/36), [#51](https://github.com/GonxKZ/interactive-learningBook/pull/51), [#119](https://github.com/GonxKZ/interactive-learningBook/pull/119) |
| Letra, colores y contraste; componentes del texto; ejercicios con pistas | [#27](https://github.com/GonxKZ/interactive-learningBook/pull/27), [#35](https://github.com/GonxKZ/interactive-learningBook/pull/35), [#58](https://github.com/GonxKZ/interactive-learningBook/pull/58) |
| Página de lectura y progreso del lector | [#77](https://github.com/GonxKZ/interactive-learningBook/pull/77), [#30](https://github.com/GonxKZ/interactive-learningBook/pull/30) |
| El libro con páginas que se pasan | [#130](https://github.com/GonxKZ/interactive-learningBook/pull/130) |
| El programa impreso que se toca pieza a pieza | [#142](https://github.com/GonxKZ/interactive-learningBook/pull/142) |
| Tablas que se tocan, tira de bits, y casillas y solapas de los ejercicios | [#104](https://github.com/GonxKZ/interactive-learningBook/pull/104), [#120](https://github.com/GonxKZ/interactive-learningBook/pull/120), [#138](https://github.com/GonxKZ/interactive-learningBook/pull/138), [#298](https://github.com/GonxKZ/interactive-learningBook/pull/298) |
| Índice de conexiones entre capítulos y protección de las fórmulas | [#14](https://github.com/GonxKZ/interactive-learningBook/pull/14), [#40](https://github.com/GonxKZ/interactive-learningBook/pull/40), [#60](https://github.com/GonxKZ/interactive-learningBook/pull/60) |
| Láminas hechas de piezas, lo que se levanta del papel descrito con datos, y la curva de la hoja que se pasa | [#46](https://github.com/GonxKZ/interactive-learningBook/pull/46), [#71](https://github.com/GonxKZ/interactive-learningBook/pull/71), [#115](https://github.com/GonxKZ/interactive-learningBook/pull/115), [#125](https://github.com/GonxKZ/interactive-learningBook/pull/125) |
| Contrato de los laboratorios y sus primeras mesas: la jerarquía de cachés, el reparto entre servidores, los bancos de la memoria de una GPU y el conjunto disperso | [#9](https://github.com/GonxKZ/interactive-learningBook/pull/9), [#37](https://github.com/GonxKZ/interactive-learningBook/pull/37), [#110](https://github.com/GonxKZ/interactive-learningBook/pull/110), [#52](https://github.com/GonxKZ/interactive-learningBook/pull/52), [#76](https://github.com/GonxKZ/interactive-learningBook/pull/76) |
| La simulación de partículas que cruza el libro, y dónde está cada byte de una partícula | [#47](https://github.com/GonxKZ/interactive-learningBook/pull/47), [#133](https://github.com/GonxKZ/interactive-learningBook/pull/133) |
| Instrumentos y mesas que calculan y ya se pueden probar en sus pruebas, aunque su dibujo llega después: el cauce, los accesos a la memoria de una GPU, los cronogramas de interrupciones, el banco de DRAM, el árbol de tablas, las llamadas al sistema, las tres maneras de repartir la memoria, las transferencias por un cable | [#61](https://github.com/GonxKZ/interactive-learningBook/pull/61), [#63](https://github.com/GonxKZ/interactive-learningBook/pull/63), [#70](https://github.com/GonxKZ/interactive-learningBook/pull/70), [#107](https://github.com/GonxKZ/interactive-learningBook/pull/107), [#116](https://github.com/GonxKZ/interactive-learningBook/pull/116), [#123](https://github.com/GonxKZ/interactive-learningBook/pull/123), [#141](https://github.com/GonxKZ/interactive-learningBook/pull/141), [#158](https://github.com/GonxKZ/interactive-learningBook/pull/158), [#164](https://github.com/GonxKZ/interactive-learningBook/pull/164), [#172](https://github.com/GonxKZ/interactive-learningBook/pull/172), [#187](https://github.com/GonxKZ/interactive-learningBook/pull/187), [#195](https://github.com/GonxKZ/interactive-learningBook/pull/195), [#244](https://github.com/GonxKZ/interactive-learningBook/pull/244) |
| Montajes en tres dimensiones de 68 de las 117 láminas, y el motor que las levanta | [#67](https://github.com/GonxKZ/interactive-learningBook/pull/67), [#88](https://github.com/GonxKZ/interactive-learningBook/pull/88), [#90](https://github.com/GonxKZ/interactive-learningBook/pull/90), [#92](https://github.com/GonxKZ/interactive-learningBook/pull/92), [#98](https://github.com/GonxKZ/interactive-learningBook/pull/98), [#101](https://github.com/GonxKZ/interactive-learningBook/pull/101), [#106](https://github.com/GonxKZ/interactive-learningBook/pull/106), [#112](https://github.com/GonxKZ/interactive-learningBook/pull/112), [#129](https://github.com/GonxKZ/interactive-learningBook/pull/129), [#134](https://github.com/GonxKZ/interactive-learningBook/pull/134), [#167](https://github.com/GonxKZ/interactive-learningBook/pull/167), [#168](https://github.com/GonxKZ/interactive-learningBook/pull/168), [#169](https://github.com/GonxKZ/interactive-learningBook/pull/169), [#175](https://github.com/GonxKZ/interactive-learningBook/pull/175), [#183](https://github.com/GonxKZ/interactive-learningBook/pull/183), [#192](https://github.com/GonxKZ/interactive-learningBook/pull/192), [#201](https://github.com/GonxKZ/interactive-learningBook/pull/201), [#213](https://github.com/GonxKZ/interactive-learningBook/pull/213), [#226](https://github.com/GonxKZ/interactive-learningBook/pull/226), [#228](https://github.com/GonxKZ/interactive-learningBook/pull/228), [#234](https://github.com/GonxKZ/interactive-learningBook/pull/234), [#241](https://github.com/GonxKZ/interactive-learningBook/pull/241), [#246](https://github.com/GonxKZ/interactive-learningBook/pull/246), [#251](https://github.com/GonxKZ/interactive-learningBook/pull/251), [#268](https://github.com/GonxKZ/interactive-learningBook/pull/268), [#269](https://github.com/GonxKZ/interactive-learningBook/pull/269), [#280](https://github.com/GonxKZ/interactive-learningBook/pull/280), [#283](https://github.com/GonxKZ/interactive-learningBook/pull/283), [#300](https://github.com/GonxKZ/interactive-learningBook/pull/300), [#318](https://github.com/GonxKZ/interactive-learningBook/pull/318), [#327](https://github.com/GonxKZ/interactive-learningBook/pull/327), [#330](https://github.com/GonxKZ/interactive-learningBook/pull/330) |
| La simulación de partículas para CPU y GPU, con los mismos bits en las dos, y el lenguaje L hasta el análisis | [#64](https://github.com/GonxKZ/interactive-learningBook/pull/64), [#69](https://github.com/GonxKZ/interactive-learningBook/pull/69), [#127](https://github.com/GonxKZ/interactive-learningBook/pull/127) |
| De dónde sale cada valor en el programa que se ejecuta paso a paso. Si no se sabe, calla | [#235](https://github.com/GonxKZ/interactive-learningBook/pull/235) |
| Abrir desde el libro, solo en local, los documentos de la biblioteca | [#96](https://github.com/GonxKZ/interactive-learningBook/pull/96) |
| Programas de Cortex-M4 ejecutados de verdad, y el estado de la máquina apuntado junto a lo que depende de ella | [#171](https://github.com/GonxKZ/interactive-learningBook/pull/171), [#189](https://github.com/GonxKZ/interactive-learningBook/pull/189) |
| Aviso, antes de construir, de lo que detendría la página de un capítulo; cifras y código que no se parten entre dos líneas | [#225](https://github.com/GonxKZ/interactive-learningBook/pull/225), [#259](https://github.com/GonxKZ/interactive-learningBook/pull/259) |
| Buscador: 128 consultas reales de prueba e índice en tres partes | [#29](https://github.com/GonxKZ/interactive-learningBook/pull/29), [#49](https://github.com/GonxKZ/interactive-learningBook/pull/49), [#66](https://github.com/GonxKZ/interactive-learningBook/pull/66) |
| Revisión automática del estilo y auditoría visual | [#25](https://github.com/GonxKZ/interactive-learningBook/pull/25), [#38](https://github.com/GonxKZ/interactive-learningBook/pull/38) |

El 22 de diciembre a las 10:17, `main` junto con el PR [#259](https://github.com/GonxKZ/interactive-learningBook/pull/259) se construía entero, con 2239 páginas, y pasaban las 1416 pruebas de las carpetas que toca ese PR. Al mediodía, `main` junto con una treintena de ramas abiertas se construía con 2355 páginas. En cada PR, la integración continua pasa además las pruebas, las de navegador y la mutación de lo que cambia.

## Cómo se revisa

Cada capítulo y cada laboratorio lo lee quien ha escrito el tema de al lado, que ejecuta los programas, abre las citas y busca contraejemplos. Hasta ahora, todos los capítulos leídos así se han rechazado en la primera ronda. No se fusiona ninguno hasta que quien lo revisó comprueba los arreglos.

Lo que se fusionó sin pasar por ahí y queda por releer:

- «Qué es calcular», «Alguien tiene que repartir» y «Cruzar al núcleo» entraron así. Ya los ha leído otra persona, y las correcciones están en [#204](https://github.com/GonxKZ/interactive-learningBook/pull/204), [#209](https://github.com/GonxKZ/interactive-learningBook/pull/209) y [#210](https://github.com/GonxKZ/interactive-learningBook/pull/210). En «Cruzar al núcleo» había siete errores.
- Los PR 1, 33, 37, 50, 54, 55, 60, 62, 65, 71, 119, 122, 125, 136, 153, 160, 162, 170, 176, 180, 188, 189, 190, 199, 200, 202, 207, 211, 214, 230, 232, 237, 244, 261, 262, 267, 274, 281, 282, 298, 299, 304, 311, 316, 323, 329, 332, 335, 338, 339 y 348. Son herramientas, arreglos y documentación que solo leyó quien coordina, o que escribió.
- Los PR 282, 286, 310, 316, 323 y 348 entraron con sus pruebas pasadas en local, sin esperar a la integración continua, que ese día tenía horas de cola. En el 130, el 142, el 337 y el 338 se midió en local solo la mutación: ningún archivo baja del 75 %.
- 23 PR de planes y fichas que revisó la misma herramienta que los corrigió. Se auditará una muestra con otros ojos.

## Qué está en marcha

La lista completa, siempre al día, son los [PR abiertos](https://github.com/GonxKZ/interactive-learningBook/pulls). Lo que más cambia el libro:

| Trabajo | PR |
|---|---|
| Dibujos de los simuladores y de las láminas, más ligeros de abrir | [#470](https://github.com/GonxKZ/interactive-learningBook/pull/470) |
| La portada, que será la tapa del libro | [#215](https://github.com/GonxKZ/interactive-learningBook/pull/215) |
| Mapa de la biblioteca | [#156](https://github.com/GonxKZ/interactive-learningBook/pull/156) |
| El lenguaje L, en marcha en un intérprete y en una máquina virtual | [#163](https://github.com/GonxKZ/interactive-learningBook/pull/163) |

## Lo que se ha encontrado al revisar

Los capítulos publicados también se vuelven a leer. Lo más importante hasta ahora:

- Muchos pasajes con cita seguían demasiado de cerca el texto de su fuente. Cada autor los compara con la página citada y los escribe de nuevo a partir de los programas del libro.
- El programa que se ejecuta paso a paso podía decir mal de dónde salía un valor en algunos bucles de una línea. La regla nueva ([#235](https://github.com/GonxKZ/interactive-learningBook/pull/235)) calla cuando no lo sabe.
- Las propiedades de los laboratorios se probaban siempre con cien casos, aunque se pidieran mil. Desde entonces, lo que cambia en cada PR se prueba con mil casos al azar, y así han salido fallos que las pruebas escritas a mano no veían.
- Al pasar hojas deprisa nada más abrir un capítulo, el libro podía guardar una página vieja y volver a ella al día siguiente. Está arreglado y tiene su prueba.

## Lo que falta por medir

El ordenador en el que se hacen las medidas está en modo de ahorro, a 1,4 GHz de los 4 que alcanza. Los capítulos que demuestran un tiempo esperan a repetir sus medidas a velocidad normal.

## Presupuestos

Ninguno se ha medido todavía sobre páginas terminadas.

| Medida | Límite | Resultado |
|---|---|---|
| LCP | 1,0 s | Sin medir |
| INP | 50 ms | Sin medir |
| CLS | 0,00 | Sin medir |
| TBT | 50 ms | Sin medir |
| JavaScript inicial de la página de lectura, comprimido | 60 KB | Sin medir |
| Lighthouse, las cuatro categorías, en producción local | 100 | Sin medir |

## Lo que ya se sabe de los datos

- El catálogo suma 97 054 páginas de PDF. El encargo habla de 97 686: la diferencia está en los datos de partida y no se ha retocado.
- Los textos del grafo tenían seis errores de contenido, además de las tildes. Se corrigen en una capa aparte, con su fuente; los archivos originales no se tocan.
- 85 obras figuran dos veces en el catálogo, archivadas en dos carpetas.
- El catálogo da por abiertas algunas licencias que no lo son y anuncia algún documento que no es el que hay en el archivo. Se han corregido datos de 422 obras, cada uno con lo que dice el propio documento o la licencia que enlaza.

## Decisiones

Las de arquitectura, con sus alternativas y su coste, están en [`docs/adr`](docs/adr/README.md).
