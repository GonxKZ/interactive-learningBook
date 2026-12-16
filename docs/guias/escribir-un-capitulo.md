# Cómo se escribe un capítulo

Un capítulo enseña teoría a fondo y deja que el lector la ponga en marcha sobre la propia página. Esta guía dice qué significa «a fondo», qué significa «ponerla en marcha» y cómo se comprueba.

## Para quién escribes

Una persona inteligente y curiosa que **no sabe nada de lo que vas a contar** y que ha leído, en orden, todo lo anterior. Puede ser su primer libro de sistemas. También puede ser alguien con quince años de oficio que nunca entendió por qué funciona lo que usa.

Ambas cosas a la vez se consiguen igual: sin saltarse pasos y sin mentir. Quien empieza no se pierde porque cada paso está; quien ya sabía algo no se aburre porque cada paso dice la verdad completa.

## Qué hace un capítulo

Parte de **una crisis concreta**: algo que no se podía hacer, que costaba demasiado o que fallaba, con fecha, máquina y personas reales. Llega a una idea. Muestra qué garantiza esa idea y cuánto cuesta. Termina en el límite nuevo que crea, que es la crisis de otro capítulo.

El recorrido de una idea suele pasar por aquí, en el orden que le convenga y sin que se note el molde:

1. El problema, tal como lo sufrió alguien.
2. La idea, en palabras corrientes y exactas.
3. El ejemplo más pequeño que la contiene.
4. La notación, símbolo a símbolo.
5. Qué garantiza y qué no. Qué tiene estado, quién es el dueño, cuánto vive.
6. Cómo se implementa de verdad y qué otras formas hay.
7. Cuánto cuesta: instrucciones, bytes, fallos de caché, espera, complejidad.
8. El error intuitivo que casi todos cometemos y el caso que lo desmiente.
9. Una predicción que el lector puede comprobar.

**No uses estos puntos como títulos.** Si todos los capítulos tienen los mismos apartados, el lector deja de leerlos. Los títulos dicen lo que se aprende: «Cuatro viajes a memoria por cada lectura», no «Costes».

## Sin huecos

Es la exigencia principal. La construcción comprueba cinco clases de hueco ([ADR 0013](../adr/0013-lectura-sin-huecos.md)); la sexta, el hueco de razonamiento, depende de ti.

- **Cada concepto se construye antes de usarse.** Primero la situación en la que hace falta un nombre, después el nombre. Se define con `<Define id="…">` en el punto exacto donde se entiende.
- **Cada «por tanto» se sostiene.** Si entre dos frases el lector tiene que creerte, falta una frase. Pregúntate en cada párrafo: *¿por qué es así y no de otra manera?*, *¿qué pasaría si no?*, *¿cómo lo sabemos?*
- **Cada número tiene origen.** De dónde sale, en qué máquina, con qué orden de magnitud conviene recordarlo.
- **Cada símbolo se presenta.** Qué es, cómo se lee en voz alta, qué unidades tiene y un ejemplo con números pequeños hecho a mano.
- **Cada línea de código se entiende.** La primera vez que aparece una construcción de un lenguaje se desmonta; no se supone.
- **Lo difícil no se esquiva.** «Queda fuera del alcance de este libro» está prohibido. Si algo corresponde a otro capítulo, se dice cuál y se da ahora lo imprescindible.

Si al escribir descubres que falta un paso previo que ningún capítulo da, no lo rodees: escríbelo y avisa.

## Se lee con las manos

El lector va leyendo y, sobre la misma página, ve funcionar lo que acaba de leer. La interacción **es** la explicación, no un adorno al final.

- **Nunca más de dos pantallas seguidas sin algo que tocar.** Una predicción, una lámina, un programa que avanza línea a línea, unos bytes que se editan.
- **Cada elemento interactivo enseña algo que el texto solo no puede.** Si al quitarlo no se pierde nada, sobra.
- **El texto y el instrumento se hablan.** El párrafo dice qué mirar, qué tocar y qué debería sorprender. Después explica lo que el lector acaba de ver.
- **Primero predecir, después mirar.** Quien apuesta, aprende; quien solo mira, asiente.
- **Todo lo dibujado se puede abrir.** Cada componente de una lámina tiene ficha, partes y relaciones ([ADR 0012](../adr/0012-laminas-hechas-de-piezas.md)). Una lámina con ocho rectángulos rotulados no está terminada.

Si un mecanismo se puede poner en marcha, se pone en marcha. Cuando ningún laboratorio lo cubre, el capítulo construye su propio instrumento: un motor pequeño con el mismo contrato, que hereda gratis la reproducción, el retroceso, la comparación y el examen pieza a pieza.

Mínimo por capítulo: una lámina, un laboratorio, un instrumento o unos rayos X como pieza principal; tres elementos interactivos más, de al menos dos clases; un programa real ejecutado; una predicción cuya respuesta sorprenda; cuatro ejercicios con solución razonada.

## Extensión

La que haga falta para que no queden huecos. Un capítulo completo suele estar entre 5.000 y 9.000 palabras, sin contar fichas ni código. Uno de 2.000 es casi siempre un resumen y se devuelve. Uno de 15.000 son dos capítulos.

## Voz

Español claro, cálido y exacto. Frases que se puedan leer en voz alta. Tuteo.

| En lugar de | Escribe |
|---|---|
| «La localidad espacial es fundamental para el rendimiento.» | «Cuando pides un byte, la memoria te entrega 64. Si lo siguiente que vas a leer está entre ellos, sale gratis.» |
| «Básicamente, un puntero es una dirección.» | «Un puntero guarda una dirección, pero también algo que la dirección no dice: de qué objeto procede.» |
| «Como es bien sabido, el *borrow checker* previene *data races*.» | «Rust no te deja tener a la vez dos caminos para escribir en el mismo dato. Sin dos caminos no hay carrera posible.» |
| «En este capítulo exploraremos…» | Empieza por el problema. |

- **Sin jerga gratuita.** Un tecnicismo aparece cuando ya hace falta, con su nombre en inglés y sus falsos amigos.
- **Sin énfasis hueco**: *crucial, fundamental, potente, fascinante, simplemente, obviamente, básicamente, trivial*. Si algo es importante, se nota en lo que pasa cuando falta.
- **Sin muletillas de texto automático**: «No es X, es Y» repetido, listas de tres adjetivos, preguntas retóricas al abrir cada párrafo, «en resumen», «cabe destacar», «vale la pena mencionar», «sumerjámonos».
- **Sin guiones largos a pares** en cada párrafo, sin negritas en cada frase, sin listas donde hay un razonamiento.
- **Humor, si sale solo.** Nunca a costa de la exactitud ni de quien no sabe.
- **Analogías con frontera.** Di siempre en qué punto se rompe.

Los titulares van como una frase normal, con mayúscula solo al principio. Los decimales llevan coma, los millares punto, y entre número y unidad hay un espacio: «2,5 GHz», «1.840 obras», «64 KiB». Distingue KiB (1.024) de kB (1.000).

## Rigor

### Las cinco clases de verdad

Cada afirmación técnica relevante dice de qué clase es, con `<Epi c="…">`:

| Clase | Cuándo | Ejemplo |
|---|---|---|
| `norma` | Lo exige el documento citado | «Desbordar un `int` es comportamiento indefinido» |
| `implementacion` | Así lo hace este programa, en esta versión | «glibc sirve por `mmap` las peticiones grandes» |
| `abi` | Es el acuerdo de una plataforma | «El primer argumento entero viaja en `rdi`» |
| `observacion` | Ocurrió al ejecutarlo aquí | «En nuestra máquina, 4,1 ns» |
| `ilustracion` | Es un modelo simplificado | El dibujo de una caché de cuatro líneas |

El error más habitual de los libros de sistemas es presentar una como si fuera otra. Aquí es un defecto grave.

### Fuentes

- Cita con `<F id="…" en="§…">`, siempre con el lugar exacto. El identificador debe existir en `datos/instantanea/`.
- **Abre el documento y localiza lo que citas antes de citarlo.** Está en la biblioteca local; los PDF se leen con `pdftotext -f N -l M archivo.pdf -`. No cites de memoria: los números de apartado cambian entre borradores.
- Todo dato histórico, toda norma y toda cifra llevan cita. Un razonamiento propio, no.
- Las explicaciones son tuyas. Una cita textual es breve, va entre comillas y con su autor. **No parafrasees de cerca ni reconstruyas obras comerciales.** De esas solo existe la ficha.
- Si una fuente contradice lo que ibas a escribir, gana la fuente. Si dos fuentes se contradicen, cuéntalo.

### Historia

No es una línea recta. Distingue cuándo se **inventó** algo, cuándo se **implementó**, cuándo se **normalizó** y cuándo se **popularizó**. Nadie «murió» porque llegara otra cosa. No inventes diálogos, intenciones ni anécdotas.

## Código y evidencia

Nada de lo que el libro muestra como resultado está escrito a mano ([ADR 0008](../adr/0008-evidencia-generada.md)).

- Cada programa vive en `ejemplos/<capítulo>/<nombre>/`, se compila y se ejecuta, y el texto muestra su salida guardada.
- Los programas incorrectos a propósito declaran cómo fallan.
- Prefiere un programa de quince líneas que haga visible una sola cosa a uno de cien que lo haga todo.
- Si una medición contradice lo que esperabas, no la descartes: averigua por qué y cuéntalo. Suele ser la mejor parte del capítulo.

## Los elementos del capítulo

La referencia completa, con todas las propiedades y ejemplos, está en [`componentes/`](componentes/README.md).

| Para… | Usa |
|---|---|
| Construir un concepto, y usarlo después | `<Define id>` · `<T id>` · `<T id adelanto="…">` |
| Cumplir un tema del plan | `<Desarrolla tema>` |
| Apoyarte en una obra | `<F id en>` |
| Decir qué clase de verdad es | `<Epi c>` |
| Enlazar otro capítulo o un momento histórico | `<C id>` · `<Hito id>` |
| Ampliar sin interrumpir | `<Nota>` |
| Enseñar una **estructura** | `<Lamina id>` |
| Desmontar una **notación** símbolo a símbolo | `<Diseccion id>` |
| Ver un programa **avanzar** con su memoria | `<Ejecucion id>` |
| **Bajar** de la fuente a la máquina | `<RayosX id>` |
| **Experimentar** con un sistema | `<Laboratorio id escena>` |
| Poner en marcha **un mecanismo** del capítulo | `<Instrumento id escena>` |
| Ver y editar una **representación** | `<Bytes>` |
| Entender y probar una **fórmula** | `<Ecuacion id>` |
| Ver un **intercambio** en el tiempo | `<Secuencia>` |
| Contrastar alternativas | `<Comparativa>` |
| Enseñar **datos medidos** | `<Medicion id>` |
| Mostrar código y su resultado | `<Codigo>` · `<Salida>` |
| Hacer **apostar** al lector | `<Predice>` · `<Mito n>` |
| Practicar | `<Ejercicio>` con `<Pista>` y `<Solucion>` |

## Los dos sentidos de la lectura

El libro se puede recorrer hacia arriba, siguiendo los problemas que obligaron a inventar cada cosa, o hacia abajo, abriendo una construcción moderna hasta sus bytes. El lector cambia de sentido en cualquier punto y la página le ofrece por dónde seguir desde el apartado en el que está.

Eso se calcula con las conexiones que declaras. Si un apartado no define términos, no cita hitos y no enlaza láminas ni rayos X, en ese punto el lector no tiene a dónde ir.

## Ejercicios

Van de menos a más y cubren lo importante del capítulo, no los detalles. Al menos uno se resuelve con lápiz, uno con el instrumento del capítulo, uno escribiendo código y uno pensando en un diseño. Cada solución explica el razonamiento y el error más probable.

## Terminado significa

- [ ] Todos los temas del plan están desarrollados y reclamados con `<Desarrolla>`.
- [ ] `pnpm contenido:comprobar` no encuentra huecos de ninguna clase en el capítulo.
- [ ] Has abierto cada fuente que citas y el lugar citado dice lo que afirmas.
- [ ] Todos los ejemplos se han ejecutado y sus resultados están guardados.
- [ ] `pnpm visual v2-c05` no encuentra ningún defecto visual en ninguna combinación de tamaño y tema.
- [ ] Lo has leído entero en el navegador, en claro y en oscuro, en pantalla ancha y en móvil, y has usado cada elemento interactivo con ratón y con teclado.
- [ ] Lo has vuelto a leer de principio a fin fingiendo que no sabes nada.
- [ ] No queda ninguna frase que hayas escrito para rellenar.
