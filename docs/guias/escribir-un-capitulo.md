# Cómo se escribe un capítulo

Un capítulo enseña una parte de la teoría a fondo y deja que el lector la pruebe en la propia página. Esta guía dice qué se espera de él y cómo se comprueba. El tono tiene su guía aparte, [escribir con naturalidad](escribir-con-naturalidad.md), y hay que leerla antes de escribir la primera frase.

## Para quién escribes

Para alguien inteligente y curioso que **no sabe nada de lo que vas a contar** y que ha leído todo lo anterior en orden. Puede ser su primer libro de sistemas. También puede llevar quince años programando y no haber entendido nunca por qué funciona lo que usa.

A los dos les sirve lo mismo: que estén todos los pasos y que ninguno sea mentira. Quien empieza no se pierde, y quien ya sabía algo encuentra los detalles que le faltaban.

## Qué hace un capítulo

Empieza por un problema concreto que alguien tuvo, con su fecha, su máquina y su nombre: algo que no se podía hacer, que costaba demasiado o que fallaba. Llega a una idea, explica qué garantiza y cuánto cuesta, y termina en el límite nuevo que esa idea deja a la vista. De ese límite suele partir otro capítulo.

Por el camino, una idea suele pasar por aquí, en el orden que le venga mejor:

1. El problema, tal como lo sufrió alguien.
2. La idea, en palabras corrientes y exactas.
3. El ejemplo más pequeño que la contiene.
4. La notación, símbolo a símbolo.
5. Qué garantiza y qué no. Qué tiene estado, quién es el dueño, cuánto vive.
6. Cómo se implementa de verdad y qué otras formas hay.
7. Cuánto cuesta: instrucciones, bytes, fallos de caché, espera, complejidad.
8. El error que casi todos cometemos y el caso que lo desmiente.
9. Una predicción que el lector puede comprobar.

**No uses estos puntos como títulos.** Si todos los capítulos tienen los mismos apartados, el lector deja de leerlos. Un título dice lo que se aprende en ese apartado: «Cuatro viajes a memoria por cada lectura» dice más que «Costes».

## Sin huecos

Es la exigencia principal. La construcción detecta cinco clases de hueco ([ADR 0013](../adr/0013-lectura-sin-huecos.md)). La sexta, el hueco de razonamiento, solo la puedes ver tú.

- **Cada concepto se construye antes de usarse.** Primero cuentas la situación en la que hace falta un nombre y después das el nombre, con `<Define id="…">`, en el punto exacto en el que ya se entiende.
- **Cada «por tanto» se sostiene.** Si entre dos frases el lector tiene que creerte, falta una frase. En cada párrafo pregúntate por qué es así, qué pasaría si fuera de otra manera y cómo lo sabemos.
- **Cada número tiene origen:** de dónde sale, en qué máquina se midió y qué orden de magnitud conviene recordar.
- **Cada símbolo se presenta:** qué es, cómo se lee en voz alta, qué unidades tiene y un ejemplo con números pequeños hecho a mano.
- **Cada línea de código se entiende.** La primera vez que aparece una construcción de un lenguaje, se desmonta.
- **Cada tema del plan se desarrolla.** Debajo del titular que le corresponde va `<Desarrolla tema="…">`, y hasta el siguiente titular hacen falta al menos 80 palabras. Es un mínimo para detectar los temas despachados en una frase; casi todos necesitan bastante más.
- **Lo que hace falta para seguir está en el texto.** Una nota, la respuesta de una predicción o una solución se pueden quedar cerradas. Si una definición solo está ahí dentro, para muchos lectores no existe.
- **Lo difícil se explica.** «Queda fuera del alcance de este libro» está prohibido. Si algo corresponde a otro capítulo, di cuál y da ahora lo imprescindible para seguir.

Si al escribir descubres que falta un paso previo que ningún capítulo da, escríbelo y avisa a quien coordina.

## Teoría que se toca

El lector lee una idea y, unas líneas más abajo, la ve funcionar.

- **Nunca pasan más de dos pantallas sin algo que tocar:** una predicción, una lámina, un programa que avanza línea a línea, unos bytes que se editan.
- **Cada elemento interactivo enseña algo que el texto solo no puede.** Si al quitarlo no se pierde nada, sobra.
- **El texto y el instrumento se hablan.** El párrafo dice qué mirar y qué tocar. El siguiente explica lo que el lector acaba de ver.
- **Primero predecir, después mirar.** Cuando apuestas y fallas, te acuerdas. Para eso, la respuesta no puede estar a la vista, ni antes ni justo debajo ([cómo se coloca](#predicciones-que-no-se-destripan)).
- **Todo lo dibujado se puede abrir.** Cada componente de una lámina tiene ficha, partes y relaciones ([ADR 0012](../adr/0012-laminas-hechas-de-piezas.md)). Ocho rectángulos con rótulo son un boceto.

Si un mecanismo se puede poner en marcha, se pone en marcha. Cuando ningún laboratorio lo cubre, el capítulo construye su propio instrumento: un motor pequeño con el mismo contrato, que ya trae la reproducción, el retroceso, la comparación y la ficha de cada pieza.

Como mínimo, cada capítulo lleva una pieza principal (una lámina, un laboratorio, un instrumento o unos rayos X), otros tres elementos interactivos de al menos dos clases, un programa real ejecutado, una predicción que sorprenda y cuatro ejercicios con la solución razonada.

## Extensión

La que haga falta para que no queden huecos. Un capítulo completo suele tener entre 5000 y 9000 palabras, sin contar fichas ni código. Uno de 2000 casi siempre es un resumen y se devuelve. Uno de 15 000 son dos capítulos.

## Cómo suena

Español claro, tuteo y frases que se puedan leer en voz alta. Las reglas están en [escribir con naturalidad](escribir-con-naturalidad.md). Unos ejemplos de este mismo oficio:

| En lugar de | Escribe |
|---|---|
| «La localidad espacial es fundamental para el rendimiento.» | «Cuando pides un byte, la memoria te entrega 64. Si lo siguiente que vas a leer está entre ellos, ya lo tienes.» |
| «Básicamente, un puntero es una dirección.» | «Un puntero guarda una dirección. El compilador sabe además de qué objeto salió, y con eso decide qué puede optimizar.» |
| «Como es bien sabido, el *borrow checker* previene *data races*.» | «Rust no te deja tener a la vez dos caminos para escribir en el mismo dato, así que dos hilos no pueden pisarse.» |
| «En este capítulo exploraremos…» | Empieza por el problema. |

- **Un tecnicismo aparece cuando ya hace falta**, con su nombre en inglés y con las palabras que se le parecen y significan otra cosa.
- **Cada analogía lleva su límite.** Di en qué punto deja de funcionar.
- **El humor vale si sale solo** y no se ríe de quien no sabe.

Los titulares van como una frase normal, con mayúscula solo al principio. Entre el número y la unidad hay un espacio: «64 KiB», «25 %». Un KiB son 1024 bytes y un kB son 1000.

Los números se escriben como manda la *Ortografía* de la RAE, y `pnpm prosa` lo comprueba:

| Cuántas cifras | Cómo | Ejemplo |
|---|---|---|
| Cuatro | Juntas, sin nada en medio | 1840 obras, páginas de 4096 bytes |
| Cinco o más | De tres en tres, con un espacio fino que no se parte entre dos líneas (U+202F) | 16 384 partículas, 1 000 000 de pasos |
| Decimales | Con coma | 2,5 GHz |

El punto no separa nunca los millares. Se queda donde es parte de un nombre: GCC 15.2, el apartado 6.7.9, la asignatura 6.172 del MIT. Las normas y los modelos tampoco llevan espacio, porque son nombres: ISO 14882, el 80386. Lo que está en el código o lo que imprimió un programa se deja como salió.

Cuando el número lo escribe el código, usa `numeroEscrito`, de `#dominio/texto/numeros.ts`, y para redondear, `escritor`. No hagas otra función.

El espacio fino no está en el teclado. En casi todos los programas de Linux se escribe con Ctrl+Mayús+U, `202f` e Intro, y siempre puedes copiarlo de esta tabla.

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

La marca envuelve el hecho y deja fuera la opinión. En «Clang sin optimizar es el peor de los tres, porque imprime 42», lo que se observó es que imprime 42.

Quien demuestra que una frase es falsa suele traer un «siempre», un «nunca» o un «cualquiera» que nadie había comprobado. Busca tú antes el contraejemplo, sobre todo en las tablas, donde cada celda es una afirmación y las excepciones no caben. Las filas corrientes van en la tabla, y lo raro, en una nota debajo. Cuando corrijas un error, reescribe la frase entera. Si metes la excepción entre paréntesis, a la tercera corrección no hay quien la lea.

### Fuentes

- Cita con `<F id="…" en="§…">`, siempre con el lugar exacto. El identificador tiene que existir en `datos/instantanea/`.
- **Abre el documento y busca lo que citas antes de citarlo.** Está en la biblioteca local; los PDF se leen con `pdftotext -f N -l M archivo.pdf -`. No cites de memoria, porque los números de apartado cambian entre borradores.
- Todo dato histórico, toda norma y toda cifra llevan cita. Un razonamiento tuyo no la necesita.
- Las explicaciones son tuyas. Una cita textual es breve, va entre comillas y con su autor. **No parafrasees de cerca ni reconstruyas obras comerciales.** De esas solo existe la ficha.
- Si una fuente contradice lo que ibas a escribir, gana la fuente. Si dos fuentes se contradicen, cuéntalo.

### Historia

La historia de la informática tiene vueltas atrás, inventos repetidos y cosas que conviven. Distingue cuándo se **inventó** algo, cuándo se **implementó**, cuándo se **normalizó** y cuándo se **popularizó**. Una tecnología rara vez desaparece porque llegue otra. No inventes diálogos, intenciones ni anécdotas.

## Código y evidencia

Todo lo que el libro muestra como resultado sale de haberlo ejecutado ([ADR 0008](../adr/0008-evidencia-generada.md)).

- Cada programa vive en `ejemplos/<capítulo>/<nombre>/`, se compila y se ejecuta, y el texto muestra la salida guardada.
- Cada paso del ejemplo dice qué se espera de él: que termine bien, que el compilador avise, que no compile, que muera por una señal.
- Mejor quince líneas que hagan visible una sola cosa que cien que lo hagan todo. Si una construcción no se ha explicado y no aporta nada, quítala del programa.
- Las líneas, de 75 caracteres como mucho, que son los que caben en la columna. En un móvil caben unos 45 y el resto se desplaza.
- Cuenta lo que hace el programa que se ve. El capítulo modelo decía «toma el último número que diste» delante de un programa que guardaba otro número, y un lector atento se atasca justo ahí.
- `pnpm ejemplos` no ejecuta lo que no ha cambiado y contesta «al día». Para volver a verlo con tus ojos, `pnpm ejemplos <capítulo> --forzar`.
- Si lo que enseñas es que cada vez sale una cosa, ejecútalo tres veces en el mismo paso (`./p && ./p && ./p`) y pon `"determinista": false`. Una sola salida no demuestra que cambie.
- El comportamiento indefinido no se cuenta de memoria. «Aparece lo que había antes en la pila» suena bien, y en el capítulo modelo era falso, porque el compilador había quitado hasta la lectura. Mira el ensamblador, prueba con dos compiladores y con dos niveles de optimización, y di qué versión hizo qué.
- Si una medición contradice lo que esperabas, averigua por qué y cuéntalo. Suele ser la mejor parte del capítulo.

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
| Poner en marcha **un solo mecanismo** | `<Instrumento id escena>` |
| Ver y editar una **representación** | `<Bytes>` |
| Entender y probar una **fórmula** | `<Ecuacion id>` |
| Ver un **intercambio** en el tiempo | `<Secuencia>` |
| Contrastar alternativas | `<Comparativa>` |
| Enseñar **datos medidos** | `<Medicion id>` |
| Mostrar código y su resultado | `<Codigo>` · `<Salida>` |
| Hacer **apostar** al lector | `<Predice id>` · `<Mito n>` |
| Practicar | `<Ejercicio id>` con `<Pista>` y `<Solucion>` |

Las predicciones y los ejercicios llevan `id` porque el navegador recuerda lo que el lector contestó. Si la predicción trata de lo que hace un programa, la respuesta correcta la da el programa:

```mdx
<Predice
  id="dos-intentos"
  pregunta="`retirar` gasta un intento cada vez que se llama. ¿Qué imprime el cajero?"
  ejemplo="ambito-y-vida/dos-archivos"
  paso="ejecutar"
>
  <Opcion salida="intentos 2">saldo 70, intentos 2</Opcion>
  <Opcion salida="intentos 98">saldo 70, intentos 98</Opcion>
  <Opcion salida="intentos 99">saldo 70, intentos 99</Opcion>
  <Respuesta>

El intento se descuenta, pero del otro `intentos`.

<Salida ejemplo="ambito-y-vida/dos-archivos" paso="ejecutar" />

  </Respuesta>
</Predice>
```

Acierta la opción cuya `salida` aparece en lo que el programa escribió. Si no aparece ninguna, la construcción se detiene. Si aparecen dos, las dos se dan por buenas y nadie te avisa: pasa cuando la salida de una opción falsa está dentro de la buena, como «antiguo» en «antiguo,clave». A esa opción quítale `salida`, y contará como falsa. Cuando no hay un programa detrás, la buena se marca con `correcta`.

### Predicciones que no se destripan

Quien lee ve a la vez la pregunta y media pantalla de lo que viene detrás. Si la `<Salida>` que contesta está justo debajo, ya ha leído la respuesta antes de elegir.

- La salida, la tabla o el dibujo que contestan van dentro de `<Respuesta>`. Al elegir una opción se abre sola.
- Las opciones no se explican. «El 0, porque las variables empiezan a cero» regala el razonamiento. Pon «0» y deja el porqué para la respuesta.
- El párrafo anterior no da la regla. Enseña el programa, pregunta y explica después.
- El texto que sigue se entiende con la respuesta cerrada. Nombra las cosas («Clang optimizando imprime un número cualquiera») en lugar de señalarlas («el segundo de arriba»).

### Lo que el capítulo trae además del texto

- Cada `<Define>` necesita su ficha en `contenido/ontologia/<id>.ts`, y sin ella la página no se construye. Es del capítulo que construye el término. Comprueba en cada lenguaje lo que la ficha dice de él, igual que en el texto.
- Los mitos que el plan asigna al capítulo van en `contenido/mitos/NN.ts`. El reto se decide con un programa, y solo una de sus opciones puede describir lo que hizo. Si el ejemplo tiene varios archivos, `contraejemplo.archivo` dice cuál se enseña.
- El título de una `<Nota>` es texto corrido y no admite marcas. Escribe «Con constexpr, el ámbito empieza más tarde», sin comillas invertidas.

## Los dos sentidos de la lectura

El lector puede ir hacia arriba, siguiendo los problemas que obligaron a inventar cada cosa, o hacia abajo, abriendo una construcción de hoy hasta ver sus bytes. Cambia de sentido cuando quiere, y la página le ofrece por dónde seguir desde el apartado en el que está ([ADR 0015](../adr/0015-dos-sentidos-de-lectura.md)).

Esas salidas se calculan con las conexiones que declaras. Primero se ofrece lo que enlaza el propio apartado y después lo que enlaza el resto del capítulo. Un capítulo sin hitos, mitos ni obras no tiene por dónde subir, y uno sin láminas, ejemplos ni rayos X no tiene por dónde bajar. La comprobación lo señala.

## Ejercicios

Van de menos a más y cubren lo importante del capítulo. Al menos uno se resuelve con lápiz, otro con el instrumento del capítulo, otro escribiendo código y otro pensando en un diseño. Cada solución explica el razonamiento y el error más probable.

## Terminado significa

`contenido:comprobar` te va diciendo lo que falta mientras escribes ([cómo se usa](comprobar-el-contenido.md)).

- [ ] Todos los temas del plan están desarrollados y reclamados con `<Desarrolla>`.
- [ ] `pnpm contenido:comprobar <capítulo>` no encuentra hilos sueltos.
- [ ] `pnpm prosa` no encuentra errores, y has mirado cada aviso.
- [ ] Has abierto cada fuente que citas y el lugar citado dice lo que afirmas.
- [ ] Todos los ejemplos se han ejecutado, con `--forzar` la última vez, y sus resultados están guardados.
- [ ] Ninguna predicción tiene la respuesta a la vista, y el texto se sigue con todas cerradas.
- [ ] `pnpm visual <capítulo>` no encuentra ningún defecto en ninguna combinación de tamaño y tema.
- [ ] Lo has leído entero en el navegador, en claro y en oscuro, en pantalla ancha y en móvil, y has usado cada elemento interactivo con ratón y con teclado.
- [ ] Lo has vuelto a leer de principio a fin como si no supieras nada del tema.
- [ ] Lo has leído en voz alta.
- [ ] No queda ninguna frase escrita para rellenar.
