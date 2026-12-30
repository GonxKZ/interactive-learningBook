# La evidencia: ejemplos, ejecuciones y rayos X

Lo que el libro enseña como salida de un programa lo ha escrito ese programa al ejecutarse en esta máquina, nunca una persona ([ADR 0008](../adr/0008-evidencia-generada.md)). Esta guía cuenta cómo se escribe un ejemplo, cómo se pide que se siga paso a paso o que se vea por rayos X, qué hace la herramienta con todo ello y qué hacer cuando protesta.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/la-evidencia-oscuro.svg">
  <img src="../diagramas/la-evidencia.svg" alt="De dónde sale un resultado. Un programa y lo que se espera de él se ejecutan aparte, sin red y con límites. Lo que ocurre se guarda junto a la huella del programa. El capítulo enseña ese archivo. Si alguien cambia el programa y no lo vuelve a ejecutar, la huella no coincide y la comprobación lo dice." width="838">
</picture>

## Qué hace falta

Los programas se ejecutan aislados del resto de la máquina, y eso pide Linux con [bubblewrap](https://github.com/containers/bubblewrap), `prlimit` y el systemd del usuario. Hacen falta además los compiladores de lo que vayas a ejecutar: GCC o Clang para C y C++, `rustc`, Java, Python o el de CUDA. Las versiones que se han usado están escritas en cada `resultados.json` y en cada `capas.json`.

Para los rayos X de un kernel hacen falta `nvcc` y `nvdisasm`, que vienen con el [CUDA Toolkit](https://developer.nvidia.com/cuda-downloads), y `llvm-objcopy`, que viene con LLVM. No hace falta tener una GPU, porque el kernel se compila y no se ejecuta.

Para leer el libro, escribir texto o dibujar no hace falta nada de esto, porque los resultados ya están guardados en el repositorio.

## Un ejemplo en cinco minutos

**1. Crea su carpeta.** `ejemplos/<capítulo>/<nombre>/`, con nombres en minúsculas, cifras y guiones: `ejemplos/fallos-de-pagina/copiar-al-escribir/`. El identificador del ejemplo es `fallos-de-pagina/copiar-al-escribir`.

**2. Escribe el programa.** Quince líneas que enseñen una sola cosa valen más que cien que lo enseñen todo.

**3. Escribe `manifiesto.json`** al lado:

```json
{
  "id": "fallos-de-pagina/copiar-al-escribir",
  "titulo": "Quién copia las páginas después de fork, y cuándo",
  "archivos": ["copia.c"],
  "pasos": [
    {
      "id": "ejecutar",
      "titulo": "Compilar y ejecutar",
      "orden": "gcc -std=gnu23 -Wall -O2 copia.c -o copia && ./copia",
      "espera": { "clase": "exito", "salida": { "contiene": "el hijo escribe" } }
    }
  ],
  "determinista": false
}
```

**4. Ejecútalo:**

```sh
pnpm ejemplos fallos-de-pagina/copiar-al-escribir
```

Si todo va bien, aparece `resultados.json` en la carpeta. Léelo: es exactamente lo que verá el lector.

**5. Úsalo** en el capítulo y sube la carpeta entera, con `resultados.json`:

```mdx
<Codigo ejemplo="fallos-de-pagina/copiar-al-escribir" archivo="copia.c" region="fork" />
<Salida ejemplo="fallos-de-pagina/copiar-al-escribir" paso="ejecutar" />
```

Los catorce ejemplos de `ejemplos/_modelos/` sirven de plantilla: hay uno por lenguaje y por cada forma de fallar, y cinco que se siguen paso a paso.

## Qué escribo para conseguir esto

| Quiero enseñar | En el manifiesto | En el capítulo | Modelo en `ejemplos/_modelos/` |
|---|---|---|---|
| Lo que escribe un programa | `"espera": { "clase": "exito", "salida": { "contiene": "hola mundo" } }` | `<Salida ejemplo="…" paso="…" />` | `referencias-en-java` |
| Que termina con cierto código | `{ "clase": "termina-con", "codigo": 5 }` | `<Salida … />` | `suma-en-ensamblador` |
| Un aviso del compilador | `{ "clase": "avisa", "diagnostico": "[-Wshadow]" }` | `<Salida … />` | `identidad-en-python` |
| Un error de compilación | `{ "clase": "no-compila", "diagnostico": "error[E0502]" }` | `<Salida … />` | `prestamo-que-no-compila` |
| Un error del enlazador | `{ "clase": "no-enlaza", "diagnostico": "undefined reference to" }` | `<Salida … />` | `suma-en-ensamblador` |
| Que muere por una señal | `{ "clase": "muere-por", "senal": "SIGSEGV" }` | `<Salida … />` | `trampa-en-llvm` |
| Que lo descubre un detector | `-fsanitize=thread` en la orden y `{ "clase": "detectado-por", "herramienta": "thread", "aviso": "data race" }` | `<Salida … />` | `carrera-entre-hilos` |
| Un trozo del código | `// region: nombre` y `// endregion` en el archivo | `<Codigo ejemplo="…" archivo="…" region="nombre" />` | |
| El programa avanzando, con su memoria | la clave `ejecucion` ([paso a paso](#paso-a-paso)) | `<Ejecucion id="…" />` | `lista-enlazada`, `objeto-que-se-mueve`, `nombres-en-python`, `referencias-en-java` |
| Cómo baja una construcción hasta la máquina | una carpeta `rayosx/<rx-nombre>/` ([rayos X](#rayos-x)) | `<RayosX id="rx-nombre" />` | |

Para las siete primeras filas, después basta con `pnpm ejemplos <capítulo>/<nombre>` y subir la carpeta con lo que haya generado. Para seguir el programa paso a paso, además, `pnpm ejecuciones <capítulo>/<nombre>`. Los rayos X van aparte, con `pnpm rayosx rx-<nombre>`.

## El manifiesto

| Campo | Qué es |
|---|---|
| `id` | `<capítulo>/<nombre>`, igual que la carpeta. |
| `titulo` | Lo que enseña, como lo diría el capítulo. |
| `archivos` | Todo lo que el ejemplo necesita, en el orden en que quieres mostrarlo. Puede haber subcarpetas: `fuentes/main.rs`. Lo que no está aquí no se copia y no existe para el programa. |
| `pasos` | Lo que se ejecuta, en orden. Al menos uno. |
| `determinista` | `true` si dos ejecuciones escriben lo mismo. `false` si hay hilos que compiten, tiempos, números al azar o memoria sin inicializar. |

Cada paso:

| Campo | Qué es |
|---|---|
| `id` | Nombre corto y estable: `compilar`, `ejecutar`, `con-detector`. El capítulo lo usa para enseñar su salida. |
| `titulo` | Lo que hace, para el lector. |
| `orden` | Se ejecuta con `bash -c` en la carpeta del ejemplo. Los pasos comparten la carpeta: lo que compila uno lo puede ejecutar el siguiente. |
| `espera` | Qué tiene que ocurrir (ver abajo). |
| `limites` | Opcional: `{ "segundos": 300, "memoriaMiB": 4096 }`. Por omisión, 120 s y 2048 MiB. |

## Qué puede esperar un paso

Un programa hecho para fallar dice cómo falla. Si un día deja de fallar así, el libro estaría contando algo falso, y la comprobación lo detecta.

| `clase` | Se cumple si… | Campos |
|---|---|---|
| `exito` | termina con código 0 | `salida` opcional |
| `avisa` | termina con código 0 y el compilador dice algo | `diagnostico` |
| `no-compila` | termina con un código distinto de 0, sin señal, y dice algo | `diagnostico` |
| `no-enlaza` | lo mismo, pensado para el enlazador | `diagnostico` |
| `termina-con` | termina con ese código | `codigo`, `salida` opcional |
| `muere-por` | lo mata esa señal | `senal`: `SIGSEGV`, `SIGABRT`, `SIGBUS`, `SIGILL`, `SIGFPE` o `SIGTRAP` |
| `detectado-por` | un detector lo avisa | `herramienta`: `address`, `undefined`, `thread`, `memory`, `leak`, `valgrind` o `miri`; `aviso` |

`salida` es `{ "contiene": "texto" }` o `{ "patron": "^total: \\d+$" }`. El texto tiene que aparecer entero: «intentos 2» no está en «intentos 29» ni en «intentos 2,5». El patrón es una expresión regular de JavaScript en la que `^` y `$` marcan principio y fin de línea.

`diagnostico` se busca en la salida y en los errores, porque cada compilador escribe por donde quiere. `aviso` solo cuenta si está en los errores y si en ellos aparece también lo que el detector escribe únicamente cuando encuentra algo: `ERROR: AddressSanitizer:`, `WARNING: ThreadSanitizer:`, `: runtime error:`… Que el programa escriba «heap-use-after-free» por su cuenta no quiere decir que nadie lo haya detectado.

Valgrind escribe un resumen también cuando no encuentra nada, así que de él cuenta que el resumen final diga al menos un error («ERROR SUMMARY: 1 errors…»). Por eso nunca lleva `-q`, que quita ese resumen, y lleva `--leak-check=full` si lo que buscas es una fuga: sin esa opción, una fuga no cuenta como error.

`muere-por` mira cómo acaba la orden entera, así que el programa que muere tiene que ser lo último que se ejecuta. En `gcc nulo.c -o nulo && ./nulo`, bash deja su sitio a `./nulo` y la señal llega tal cual. En `./nulo; echo fin`, bash sobrevive, escribe «Segmentation fault» en los errores y termina con el código de `echo`.

Lo que escribe un programa no va a una terminal, sino a una tubería, y la biblioteca de C lo guarda en un búfer hasta que se llena o el programa termina bien. Si lo mata una señal, lo que quedaba en el búfer se pierde: el `printf` de justo antes del fallo no aparece en `resultados.json`, aunque en tu terminal sí lo veas. Si el capítulo lo necesita, escríbelo en los errores con `fprintf(stderr, …)` o llama a `fflush(stdout)` antes.

Los mensajes salen en inglés: los pasos se ejecutan con `LANG=C.UTF-8`, que es lo que verá la mayoría de los lectores y lo que encontrarán si lo buscan. GCC escribe algunos nombres entre comillas tipográficas, como `‘int’`. Elige un trozo del mensaje sin comillas, o cópialo de `resultados.json`.

## Dónde se ejecuta

Cada ejecución empieza en una copia nueva de los archivos declarados, montada en `/tmp/ejemplo`. El programa:

- es el usuario `usuario`, en la máquina `estratos`, con `HOME=/home/usuario`;
- no ve tu carpeta personal ni el repositorio, y no puede escribir fuera de su carpeta;
- no tiene red;
- ve las mismas herramientas del sistema que tú, en el mismo orden. Rust y Node, si los instalaste en tu carpeta personal, se montan aparte;
- tiene como mucho 120 s de reloj, 2048 MiB de memoria (contando lo que escriba en `/tmp`), 512 procesos, archivos de 256 MiB y 1 MiB de salida por canal. Lo que se pase se corta y el paso falla, sin guardar nada;
- si usa la tarjeta gráfica (un `.cu`, o `nvcc`, `compute-sanitizer` o `nvidia-smi` en una orden), espera su turno en `/tmp/estratos-gpu.lock`. La espera no cuenta en el límite;
- si algún archivo suyo incluye `<linux/kvm.h>`, ve `/dev/kvm` y puede crear máquinas virtuales. Los demás ejemplos no lo ven. En un equipo sin `/dev/kvm`, o que no deje abrirlo, `pnpm ejemplos` lo salta, dice por qué y deja `resultados.json` como estaba. Con `pnpm ejecuciones` no se puede: el programa que se graba paso a paso no ve `/dev/kvm`.

## Programas para una placa que no tienes

Un programa sin sistema operativo no se puede lanzar con `./programa`. Los de Cortex-M4 se siguen con `cortexm`, que ejecuta un guion de Python y le da un procesador al que preguntar: qué instrucción toca, qué hay en cada registro, qué se ha escrito y dónde. Cada instrucción la ejecuta [Unicorn](https://www.unicorn-engine.org/), que lleva dentro el código de QEMU.

Se instala una vez, y sirve para todas las copias del repositorio que tengas:

```sh
herramientas/evidencia/cortexm/cortexm --instalar
```

La versión está fijada en `herramientas/evidencia/cortexm/requisitos.txt` con la huella de cada paquete, y se guarda en `~/.cache/estratos`. Si no lo tienes y un ejemplo lo pide, `pnpm ejemplos` te lo dice antes de ejecutar nada.

En el manifiesto se usa como cualquier otro programa. El guion y el archivo de enlazado son archivos del ejemplo:

```json
{ "id": "seguir", "titulo": "Seguirlo instrucción a instrucción", "orden": "cortexm seguir.py programa.elf",
  "espera": { "clase": "exito", "salida": { "contiene": "al llegar a main: latidos = 0x3" } } }
```

`_modelos/arranque-en-cortex-m4` es un ejemplo entero, y lo que sabe hacer el procesador está al principio de `cortexm.py`. Para probar un guion fuera de `pnpm ejemplos`, llama a `herramientas/evidencia/cortexm/cortexm` con los mismos argumentos.

Al contar un resultado, di quién ha hecho cada parte. Unicorn ejecuta las instrucciones. El arranque, SysTick, el NVIC y la entrada y la salida de las interrupciones los pone `cortexm.py`, que es un modelo nuestro escrito siguiendo la guía de Arm: enseña la parte de la guía que está en la lista de su cabecera, y no demuestra cómo se porta un chip. Tampoco hay tiempo, porque se cuentan instrucciones y no ciclos.

Esa lista dice también qué pasa con lo que falta. Si el programa hace algo que en el chip es un fallo, se para con `ErrorDelPrograma`. Si llega a algo que el chip sabe hacer y el arnés no, como la MPU o el contador de ciclos, se para con `LimiteDelArnes`. Y hay cosas que siguen como si nada: que un programa funcione aquí no quiere decir que funcione en la placa.

Tres tropiezos conocidos. Una interrupción que pides con `cpu.pedir()` se queda esperando si el programa no la ha permitido en `NVIC_ISER`, como en la placa. Con `-O1`, si `main` está en el mismo archivo que el arranque, Clang la mete dentro y nadie salta a ella: ponlas en archivos distintos. Y la memoria empieza llena de ruido, como en una placa: si el arranque no pone a cero `.bss`, se nota.

## Programas de Rust con Miri

Miri es un intérprete de Rust que ejecuta el programa paso a paso y se para en cuanto hace algo indefinido, también si el procesador no se quejaría. Se instala una vez, y sirve para todas las copias del repositorio que tengas:

```sh
herramientas/evidencia/miri/miri --instalar
```

Viene solo con la versión nocturna de Rust, y no hay que cambiar la tuya. El guion instala otra en `~/.cache/estratos`, con su propio `RUSTUP_HOME`, y no la pone en tu `PATH` ni en la lista de `rustup`. Necesita `rustup`, ocupa unos 700 MB y tarda unos minutos, porque prepara la biblioteca estándar. Para quitarla basta con borrar su carpeta, que es la que dice `miri --donde`.

La versión está fijada por su fecha en `herramientas/evidencia/miri/miri`, y cada resultado guarda la suya. Solo hace falta tenerlo para ejecutar un ejemplo que lo use: `pnpm evidencia:comprobar` y GitHub miran lo guardado sin volver a ejecutar nada.

En el manifiesto se usa como cualquier otro programa:

```json
{ "id": "miri", "titulo": "Con Miri", "orden": "miri colgante.rs",
  "espera": { "clase": "detectado-por", "herramienta": "miri", "aviso": "has been freed" } }
```

Usa siempre la edición 2024, y no se le puede pedir otra. Las opciones van delante del archivo: `miri -Zmiri-tree-borrows prestado.rs`. Que Miri no diga nada significa que esa ejecución no ha hecho nada indefinido que él sepa ver. Con otros datos, u otro orden de los hilos, puede haberlo.

## Demostrar con Kani

Kani no ejecuta el programa con unos datos, sino que comprueba si puede fallar con alguno de los posibles. Mira los `assert!`, los pánicos, las cuentas que no caben y los accesos fuera de sitio. Si puede fallar, dice dónde. Si no, queda demostrado para todos los datos que se le hayan dejado elegir. Se instala una vez, como Miri:

```sh
herramientas/evidencia/kani/kani --instalar
```

Trae una versión concreta de Rust y no hay que cambiar la tuya. Va también a `~/.cache/estratos`, necesita `rustup` y ocupa unos 1200 MB. La versión y la huella del archivo que se descarga están fijadas en `herramientas/evidencia/kani/kani`. Para quitarlo, borra su carpeta, que es la que dice `kani --donde`. Tampoco hace falta para mirar lo guardado.

```json
{ "id": "todos", "titulo": "Con todos los enteros", "orden": "kani --output-format=terse absoluto.rs",
  "espera": { "clase": "termina-con", "codigo": 1, "salida": { "contiene": "attempt to negate with overflow" } } }
```

En el manifiesto hay que mirar siempre lo que escribe, porque el código engaña. Termina con 0 cuando lo demuestra, y también si el archivo no tiene ningún `#[kani::proof]` o si lo que se supone es imposible. Termina con 1 cuando encuentra un fallo, y también si el programa no compila. Para lo demostrado, pide `VERIFICATION:- SUCCESSFUL`, y para lo que falla, el nombre del fallo.

Pon `--output-format=terse`, porque sin eso escribe el registro entero de CBMC. Para que diga con qué dato falla, añade `-Z concrete-playback --concrete-playback=print`. El guion quita dos cosas de lo que escribe: el tiempo que ha tardado, que cambia cada vez, y un aviso de `rustc` sobre una opción que pone el propio Kani.

Lo que demuestra tiene los límites que se le pongan:

- Un bucle se sigue vuelta a vuelta, y si Kani no sabe cuántas da puede no acabar nunca. `#[kani::unwind(n)]` lo corta, y `n` tiene que ser una más de las que da, porque en la última comprueba que ha terminado. Si se queda corto, falla.
- Los datos que no cumplen un `kani::assume` no se miran.
- Con hilos no sirve.

## SIMD con Highway o con la biblioteca de Agner Fog

Ninguna de las dos viene con el compilador. Se instalan juntas, una vez:

```sh
herramientas/evidencia/vectores/vectores --instalar
```

Van a `~/.cache/estratos`, con las versiones y las huellas fijadas en `herramientas/evidencia/vectores/vectores`, y ocupan 12 MB. En el manifiesto, `$(vectores)` escribe las opciones que necesita el compilador. Va al final, detrás de los archivos, porque una de ellas es la biblioteca con la que se enlaza:

```json
{ "id": "highway", "titulo": "Con Highway", "orden": "g++ -std=c++23 -O2 suma.cpp -o suma $(vectores) && ./suma",
  "espera": { "clase": "exito" } }
```

Highway tarda en compilar, y más si se le piden varios procesadores en el mismo programa. Con `-DHWY_DISABLED_TARGETS` se le quitan los que no hagan falta.

## Dos ejecuciones, y qué se guarda

`pnpm ejemplos` ejecuta cada ejemplo dos veces, cada una en su copia. Lo que espera cada paso se tiene que cumplir las dos veces; si se cumple solo una, el paso falla con «solo a veces». Si el manifiesto dice `"determinista": true`, las dos ejecuciones tienen que escribir lo mismo y, si no, te dice la primera línea que cambia. Si dice `false`, se guarda la primera. Para enseñar que cada vez sale una cosa distinta, ejecuta el programa varias veces dentro del mismo paso, como en `for i in 1 2 3; do ./carrera; done`: lo guardado tendrá las tres salidas.

Con `"determinista": false` se guarda también, en `estado`, cómo estaba la máquina: el perfil de energía, la frecuencia más alta que alcanzó un núcleo mientras se ejecutaba, la que tenía permitida, si podía subir de vueltas (`turbo`) y la carga del minuto anterior. Con el perfil de ahorro, un portátil puede tardar casi el triple en hacer lo mismo. `pnpm evidencia:comprobar` avisa de los resultados que se tomaron así, sin darlos por malos: lo que escribe el programa sigue valiendo, y solo hay que repetirlos si enseñan tiempos.

Antes de compararlas y de guardarlas, se quita lo que solo habla de la máquina:

| Lo que escribe el programa | Lo que se guarda |
|---|---|
| `/tmp/ejemplo/copia.c:3:5` | `copia.c:3:5` |
| tu carpeta personal, o `/home/usuario` | `~` |
| tu nombre de usuario o el de tu máquina | `‹usuario›`, `‹máquina›` |
| `==31337==`, `(pid=7)`, `tid=10`, `thread 'main' (2)` | `==‹pid›==`, `(pid=‹pid›)`, `tid=‹tid›`, `thread 'main' (‹tid›)` |
| `/tmp/cc0Xunv6.o`, `/tmp/banco-4a6e4f.o` | `‹temporal 1›.o`, `‹temporal 2›.o` |
| `0x7ffe5c4b1a40`, y `0x7ffe5c4b1a48` justo después | `‹A›`, `‹A+0x8›` |
| colores de la terminal | nada |

Las direcciones de memoria cambian en cada ejecución. Cada una recibe una letra por orden de aparición. Si está cerca de otra que ya tiene letra y la distancia entre las dos es la misma en las dos ejecuciones, se escribe como esa letra más la distancia. Así se conserva lo que sí se repite, como dos bloques seguidos o los bordes de una región, y se pierde solo lo que es azar. Se toma como dirección:

- un número en hexadecimal con `0x` entre 2³² y 2⁴⁷, donde Linux coloca la memoria de un programa;
- en las líneas de Valgrind y de AddressSanitizer (las que empiezan por `==‹pid›==`), cualquier número con `0x` a partir de `0x10000`;
- cualquier número, también en decimal o sin `0x`, que cambia de una ejecución a otra y está entre 2³² y 2⁴⁷. Así se reconocen el `id()` de Python o una línea de `/proc/self/maps`.

Un número detrás de `+` o `-`, como `c+0x2c364`, es una distancia y se queda. Si tu programa imprime una constante como `0x10000000000` que no es una dirección, imprímela en decimal.

## Regiones

Para enseñar solo un trozo de un archivo, márcalo con comentarios:

```c
// region: hijo
if (fork() == 0) {
    valor = 2;
}
// endregion
```

`<Codigo ... region="hijo">` enseña esas líneas con su numeración original. Las marcas no se ven nunca, ni en la región ni en el archivo entero. Valen `//`, `#`, `;`, `--`, `/* */` y `<!-- -->`, así que sirve para C, Python, ensamblador, LLVM IR o SQL. Las regiones se pueden anidar, y `// endregion: hijo` también cierra. Una región que no se cierra, que se cierra dos veces, que se repite o que está vacía es un error que dice en qué línea está.

Nombra la región por lo que contiene y no por dónde está: si mañana añades líneas antes, el capítulo sigue enseñando lo mismo.

## La huella

`resultados.json` guarda una huella SHA-256 de lo que decide el resultado: los bytes de cada archivo declarado y, del manifiesto, el identificador, la lista de archivos, si es determinista y la orden, el identificador y los límites de cada paso. Si cambia cualquiera de esas cosas, aunque sea una coma, el resultado deja de valer y la construcción del libro se para con un mensaje como este:

```
ejemplos/ambito-y-vida/fuga: resultados.json es de una versión anterior del ejemplo (ha cambiado fuga.c): vuelve a generarlo con «pnpm ejemplos ambito-y-vida/fuga»
```

Los títulos no forman parte de la huella: corregir una frase no obliga a ejecutar nada. Lo que espera cada paso tampoco, pero se vuelve a comprobar contra lo guardado cada vez que se abre: si cambias `espera`, te dirá enseguida si lo guardado lo cumple.

`pnpm evidencia:comprobar` hace esa comprobación con todos los ejemplos sin ejecutar ninguno. La integración continua, que no tiene compiladores, la hace al pasar las pruebas. También avisa de los archivos que están en la carpeta y el manifiesto no nombra, de las órdenes que usan rutas de tu máquina y de cualquier cosa guardada que la delate.

`pnpm ejemplos` sin nada ejecuta solo los ejemplos que no están al día. Con un filtro, los que lo contienen: `pnpm ejemplos ambito-y-vida`. Con `--forzar`, también los que están al día. Si el resultado nuevo solo cambia en la fecha, no se reescribe.

## Paso a paso

Para que el lector vea avanzar el programa línea a línea, con sus pilas, su memoria dinámica y sus punteros, añade al manifiesto del ejemplo la clave `ejecucion` y pide que se grabe:

```sh
pnpm ejecuciones ambito-y-vida/ocultar
```

La orden sigue el programa, guarda `ejecucion.json` junto a `resultados.json` y tarda unos segundos. Funciona con C, C++, Rust, Python y Java. En el capítulo se enseña con `<Ejecucion id="ambito-y-vida/ocultar" />`.

```json
"ejecucion": {
  "lenguaje": "c",
  "preparar": "gcc -std=c23 -g -O0 ocultar.c -o ocultar",
  "programa": "./ocultar",
  "comentarios": [
    { "en": "int x = 2;", "texto": "Nace otra `x`. La de fuera sigue en la pila, pero este nombre ya no la alcanza." }
  ]
}
```

| Campo | Qué es |
|---|---|
| `lenguaje` | `c`, `cpp`, `rust`, `python` o `java`. |
| `preparar` | Opcional. La orden que compila con información de depuración: `-g -O0` en GCC y Clang, `-g` en `rustc` y en `javac`. |
| `programa` | La orden que lanza lo que se observa: `./ocultar` en C, C++ y Rust; `python3 nombres.py` en Python; `java Paso` en Java. |
| `funciones` | Opcional. Solo se para dentro de estas funciones. Por omisión, en todas las de los archivos del ejemplo. |
| `region` | Opcional. Solo se para en las líneas de esa región. |
| `instantes` | Opcional. Cuántos instantes se guardan como mucho, entre 1 y 5000. Por omisión, 500. |
| `comentarios` | Opcional. Lo que el libro dice mientras el programa está en una línea. |

Un comentario no lleva número de línea, porque cambiaría en cuanto alguien añadiese otra por encima. `en` es un trozo del texto de su línea, copiado tal cual, que no puede estar en ninguna otra línea del ejemplo; si el ejemplo tiene varios archivos, `archivo` dice en cuál buscarla. El comentario aparece en todos los instantes en que el programa está en esa línea.

Los comentarios se leen del manifiesto cada vez que se construye el libro, así que corregir uno no obliga a grabar otra vez. Cambiar el código o cualquier otra cosa de la clave, sí.

### Qué se graba

Hay un instante cada vez que el programa va a ejecutar una línea de los archivos del ejemplo. La línea señalada todavía no se ha ejecutado, y la memoria es la que hay justo antes. Un bucle escrito en una sola línea tiene un instante por vuelta. También se ven las funciones del ejemplo a las que llama una biblioteca, como el comparador de `qsort`, un manejador de señal o un destructor al salir de su bloque.

En cada instante están:

- los marcos de la pila, con sus variables, dónde ha guardado cada uno los registros y hasta dónde llega;
- los bloques que ha pedido el programa con `malloc` o con `new`, y los que ya ha liberado;
- las variables globales y las estáticas, agrupadas por la sección en la que viven, y los textos entre comillas a los que apunta algún puntero;
- los demás hilos, cada uno con su pila;
- lo que ha devuelto la función que acaba de terminar, y todo lo que se ha escrito hasta entonces.

De un puntero se guarda a qué apunta, por su nombre, y no la dirección, que cambia en cada ejecución. Los tipos de la biblioteca estándar se enseñan como son por dentro: un `std::string` tiene su puntero, su longitud y su búfer, y un `std::map` es un árbol de nodos, cada uno en su bloque.

### Cómo sabe qué está sin inicializar

El programa se sigue dos veces. La primera, tal cual. La segunda, con las direcciones cambiadas de sitio y con cada variable y cada bloque llenos de un byte de relleno justo antes de nacer. Lo que conserva el relleno no lo ha escrito nadie, y se guarda sin valor. Así el lector no ve la basura que hubiera ahí.

Si el manifiesto dice `"determinista": true`, todo lo demás tiene que ser igual las dos veces. Un programa que lee memoria sin inicializar o que depende de una dirección no pasa, y el mensaje dice en qué instante y en qué variable se nota. Además se ejecuta una tercera vez sin depurador, y tiene que escribir lo mismo.

### Rust

La información de depuración de Rust dice dónde está cada variable, pero no cuándo deja de valer: los bytes de un `String` que se ha movido siguen en su sitio. Eso lo sabe el compilador, que lo comprueba en el MIR, su forma intermedia. La orden lee en él dónde se da valor a cada variable y dónde se mueve, y se para en la instrucción que lo hace. Por eso un movimiento escrito en la rama que no se ejecuta no cuenta, y de `par.nombre` se marca solo ese campo.

- Lo que se ha movido sale como `movido`, sin valor y sin flechas. Lo que se ha destruido y todavía está a la vista, como `terminado`, igual que una referencia al bloque que tenía.
- Al recorrer un `Vec` con `for n in numeros`, los elementos que el bucle ya ha entregado salen movidos dentro del bloque.
- De un `Vec` y de un `String` se enseñan los elementos que tienen; el resto de su capacidad sale sin inicializar. De un `HashMap` se dice cuántos elementos hay, porque su orden cambia en cada ejecución.
- El programa que se sigue se compila dos veces: con la orden de `preparar` y, para mirarlo, con esa misma orden y `-Zmir-opt-level=0`, que deja el MIR como está escrito el programa. Lo que escribe tiene que ser igual en las dos.
- En la llave final de una función se destruyen sus variables, y la información de depuración deja ahí de contarlas: puede quedar algún bloque sin nadie que lo señale. Si ese momento importa, enséñalo con un `drop` en su propia línea.

### Python y Java

Se graban y se enseñan igual que los demás. Como no se sabe lo que ocupa cada dato, en el dibujo va uno por fila, sin escala, y la frase dice a qué objeto lleva cada nombre, sin hablar de bytes ni de direcciones.

En estos lenguajes una variable es un nombre que lleva a un objeto, y el lenguaje no dice dónde está ni cuánto ocupa. La grabación tiene el mismo formato que las demás, con estas diferencias:

- cada objeto es un bloque de la memoria dinámica, y cada variable que lleva a él lo señala con `apuntaA`. El desplazamiento, los `bytes` y la `representacion` son `null`: no se saben. Un 0 en `bytes` sí es un dato, y dice que no ocupa nada;
- las partes de un bloque son los elementos o los atributos del objeto. Un elemento se llama por su índice o por su clave, como `[0]` o `['ana']`. Los de un conjunto, que no tienen orden, van ordenados por su valor;
- después de la última línea hay un instante más, con `linea` a `null`, que enseña cómo ha quedado todo. En Java solo está si cambia algo respecto a la llave de `main`. Si pides `funciones` o `region`, no está;
- solo se sigue un hilo. Con más, la orden falla y lo dice.

Mirar un objeto no llama a ninguno de sus métodos, así que un `__repr__` o un `toString` que escriban algo no estropean la salida.

En **Python**, los valores que no cambian y no llevan a nada más (números, textos, `None`, fechas) se escriben en la propia variable, sin bloque aparte. Que dos nombres lleven al mismo número no se ve. Un objeto pasa a `liberado` en el instante en que el intérprete lo destruye, también cuando es el recolector el que deshace un ciclo. Hace falta CPython 3.13 o posterior. No se enseñan los módulos importados ni lo que llega con un `import`, pero sí las variables de los otros módulos del ejemplo. Mirar los atributos de un objeto hace que CPython le cree su diccionario, que también cuenta `gc.collect()`: no escribas el número que devuelve.

En **Java**, compila con `javac -g`: sin esa opción no se guardan los nombres de las variables. Todo lo que no es primitivo es un bloque, también un `String` o un `Integer`, y así se ve cuándo dos variables llevan al mismo. Un objeto al que ya no lleva nadie sigue `reservado`, porque sigue en la memoria hasta que pasa el recolector. Las variables `static` van en una región por clase. De la biblioteca se enseñan por dentro las listas, los mapas, los conjuntos, las colas, `StringBuilder`, `Optional` y el mensaje de una excepción; de cualquier otra clase, solo su nombre. Lo que recuerda una lambda se ve cuando se ejecuta.

La segunda pasada cambia el reparto de los textos en los conjuntos de Python y los números con los que Java identifica sus objetos. Un programa que escribe `{"uno", "dos"}` o `new Object()` no sale igual las dos veces, y no se puede guardar como determinista.

### Varios hilos

Solo avanza un hilo cada vez, y los turnos son de una línea, así que la grabación sale siempre igual. Es un orden posible entre muchos. Si un hilo espera un cerrojo que tiene otro, pierde el turno hasta que se lo devuelvan, y se ve parado. Si todos esperan a otro, la grabación acaba ahí y cuenta que se han bloqueado: es la manera de enseñar un interbloqueo.

## Rayos X

Unos rayos X enseñan una construcción a varias profundidades: el código, el árbol del compilador, la representación intermedia, el ensamblador y los bytes. Al señalar un trozo del código se ilumina lo que sale de él en cada capa, porque cada línea de cada capa guarda el trozo de código del que sale. Ese dato lo da el propio compilador en su información de depuración.

Viven en su propia carpeta, `rayosx/rx-<nombre>/`, con un solo archivo de código y su manifiesto:

```json
{
  "id": "rx-suma",
  "titulo": "Una suma, de la fuente a los bytes",
  "archivo": "suma.c",
  "capas": [
    { "id": "arbol", "genera": "arbol-clang" },
    { "id": "ir-o0", "genera": "llvm-ir", "opciones": "-O0" },
    { "id": "x86-o2", "genera": "ensamblador", "opciones": "-O2" },
    { "id": "riscv-o2", "genera": "ensamblador", "arquitectura": "riscv64", "opciones": "-O2" },
    { "id": "bytes-o2", "genera": "codigo-maquina", "opciones": "-O2" }
  ],
  "notas": [
    { "capa": "x86-o2", "de": "a + b", "contiene": "lea", "texto": "Suma con la instrucción que calcula direcciones, que no toca las banderas." }
  ]
}
```

Con `pnpm rayosx rx-suma` se genera `capas.json`, que se sube con lo demás. Mientras no esté, `pnpm evidencia:comprobar` avisa sin fallar y la página dice que está en obras. Sabe hacer las capas de C, C++, Rust, Java, Python y CUDA.

Si una nota no encuentra su línea, la orden falla y te enseña las líneas que hay, pero deja escrito `capas.json`: corriges la nota y no hace falta volver a compilar. Cambiar un texto tampoco obliga a generar nada.

| Campo | Qué es |
|---|---|
| `id` | `rx-` y un nombre estable, igual que la carpeta. |
| `titulo` | Lo que enseña. |
| `archivo` | El código, en la misma carpeta. La extensión dice el lenguaje: `.c`, `.cpp`, `.cc`, `.cxx`, `.cu`, `.rs`, `.java` o `.py`. |
| `region` | Opcional. Se enseña solo esa región y, de cada capa, lo que procede de ella. |
| `capas` | Las que escribe una herramienta. Al menos una. |
| `explicadas` | Opcional. Las que no escribe ninguna herramienta (gramática, semántica, máquina): las explica alguien que ha leído el documento. |
| `notas` | Opcional. Explicaciones para líneas sueltas de las capas generadas o del código. |

Cada capa generada:

| Campo | Qué es |
|---|---|
| `id` | Nombre estable. Con él la eligen el capítulo (`<RayosX id="rx-suma" capas={["x86-o2"]} />`) y las notas. `fuente` está reservado para la capa del propio código. |
| `genera` | Qué capa (tabla siguiente). |
| `compilador` | Solo en C y C++: `gcc`, que es el de omisión, o `clang`. El árbol, el LLVM IR, la disposición y todo lo que no es para x86-64 solo lo da Clang, y ahí no hace falta decirlo. |
| `arquitectura` | `x86-64`, que es la de omisión, `aarch64` o `riscv64`. Solo cuenta en el LLVM IR, el ensamblador, el código máquina y la disposición. En CUDA es la de la GPU, como `sm_89`, y hay que decirla siempre, porque cada generación tiene sus instrucciones. |
| `opciones` | Lo que se añade a la orden: `-O2`, `-std=c++23 -O2 -march=x86-64-v3`. En Rust, `-C opt-level=2`, y `--crate-type=lib` si el archivo no tiene `main`. Ni `-g`, ni `-S`, ni `-c`, ni `-o`, ni `--emit`: eso lo pone la herramienta según la capa. En CUDA, tampoco `-arch`, `-ptx`, `-cubin` ni `-lineinfo`. |
| `fichas` | Solo en el LLVM IR: qué etiquetas se enseñan, como `["tbaa"]`. Las instrucciones las llevan detrás (`!tbaa !5`), y al final de la capa salen las fichas a las que apuntan (`!5 = !{…}`). Si no pides ninguna, se quitan todas, que suelen estorbar. |

| `genera` | Profundidad | Lenguajes |
|---|---|---|
| `arbol-clang` | árbol | C, C++ |
| `llvm-ir` | intermedia | C, C++, Rust |
| `mir` | intermedia | Rust |
| `bytecode-jvm` | intermedia | Java |
| `bytecode-cpython` | intermedia | Python |
| `ptx` | intermedia | CUDA |
| `ensamblador` | ensamblador | C, C++, Rust |
| `sass` | ensamblador | CUDA |
| `codigo-maquina` | bytes | C, C++, Rust |
| `disposicion` | bytes: desplazamiento, tamaño y relleno de cada campo | C, C++ |

Cada capa explicada lleva `id`, `explica` (`gramatica`, `semantica` o `maquina`), `variante` (qué documento y qué parte), `categoria` (`norma`, `implementacion`, `abi`, `observacion` o `ilustracion`), `cita` (`{ "recurso": "<id del catálogo>", "lugar": "§6.5" }`) y `lineas`. Cada línea tiene su `texto` y, si quieres, `en`, el trozo del código del que habla, y `sigueEn`, los elementos por los que seguir leyendo: `termino:entero`, `seccion:…`.

### De dónde sale cada línea

La herramienta compila dos veces. Lo que se enseña es lo que escribe el compilador con tus opciones y nada más, para que quien copie la orden vea lo mismo. La segunda vez le pide además la información de depuración, que dice de qué línea y de qué columna sale cada instrucción. Si las dos veces no sale el mismo código, si los bytes del listado no son los del objeto o si el listado y el objeto dicen sitios distintos, la orden falla: no se enseña una correspondencia dudosa.

El compilador señala un punto, como la línea 11, columna 11, donde está el `+=`. Con el árbol de Clang se busca la expresión más pequeña que lo contiene, `s += v[i]`, y ese es el origen. Conviene saber algunas cosas antes de escribir una nota:

- Si una función se ha integrado en otra, sus instrucciones tienen dos orígenes: la expresión de dentro y la llamada.
- De un `for`, un `switch` o una llave, el origen es solo esa palabra o esa llave. De un `if` también, salvo que el compilador apunte su comparación en la condición, como hace GCC en C.
- Cada compilador apunta las expresiones a su manera. En `return a + b;`, g++ apunta la suma en la `b`, y Clang apunta en la `a` pasar el resultado a otro tipo. Cuando en un punto coinciden varias expresiones y no se sabe de cuál es la instrucción, el origen es la que contiene a las demás. Por eso, con g++, hasta leer la `b` sale de `a + b`.
- Con `-O2`, GCC pierde a menudo el sitio de lo último que calcula una función, como la suma de `int r = a + b; return r;`. Esa instrucción se queda sin origen. Clang sí lo sabe.
- Lo que g++ añade para dar valor a las variables globales antes de `main`, `_GLOBAL__sub_I_…`, no sale de ninguna línea. Dentro, cada valor sale de su variable.
- En `p->t->area(p)`, Clang sitúa en la primera `p` todo lo que hace falta para llamar. De ahí solo se sabe que una lectura busca a quién llamar, y sale de `p->t->area`. Lo demás sale de la llamada entera.
- Si dos ramas acaban en lo mismo, el compilador las junta. GCC dice entonces que sale de la primera, y Clang, que de ninguna: quien señale la segunda no verá nada encendido.
- Una instrucción no siempre sale de donde esperas. En `int saldo = 100;`, Clang con `-O2` no atribuye el 100 a la declaración, sino a la función entera. Mira la capa antes de decir en `de` de dónde sale algo, o no pongas `de`.
- Hay líneas sin origen: las etiquetas de los saltos, los textos y los números que el compilador guarda aparte, el relleno entre funciones y un `__asm__` escrito fuera de ellas.
- Con `-O2` hay además instrucciones que el compilador no sabe de dónde salen, porque las ha creado él al mover o al juntar cuentas. Un depurador diría que son de la línea anterior. Aquí se quedan sin origen. Una nota sobre una de ellas no puede llevar `de`.

### Los programas en Rust, Java, Python y CUDA

Se hace igual: una vez como lo pide el autor, y otra pidiendo además de dónde sale cada cosa. Cambia lo que sabe decir cada herramienta.

- **Rust.** En la capa `mir`, rustc dice dónde empieza y dónde acaba el código de cada línea. Más abajo solo dice dónde empieza, y el origen es la expresión más grande que empiece ahí: en `s > 9`, leer `s` también sale de `s > 9`. Con optimización, los saltos de `a && b` se funden, y salen de la condición entera. Lo que se destruye al acabar un bloque sale de su llave de cierre. Lo que viene de una macro de la biblioteca, como `println!`, sale de la llamada en el ensamblador, y de ningún sitio en el MIR. Las funciones de la biblioteca que rustc copia en tu programa se enseñan sin origen: con `--crate-type=lib`, sin `main`, hay muchas menos.
- **Java.** javac dice de qué sentencia y de qué condición sale cada instrucción. Dentro de ellas, la herramienta recorre las expresiones en el orden en que Java obliga a evaluarlas y reparte las instrucciones. Si no cuadran todas, no reparte ninguna, y la sentencia entera es el origen. En `for (int x : v)`, el índice y la longitud que nadie ha escrito salen de `for (int x : v)`. No tienen origen el constructor que añade javac, lo que genera un `record` ni las comparaciones con `hashCode` de un `switch` sobre textos.
- **Python.** CPython guarda dónde empieza y dónde acaba el código de cada instrucción, y es lo que enseña el módulo `dis`. Cuando una no sale de ninguna parte, como el `return None` del final o el salto que cierra un bucle, CPython le copia el sitio de la anterior: aquí se queda sin origen. De la salida de `dis` se quitan los números de línea y las direcciones de los objetos, que cambian cada vez.
- **CUDA.** nvcc apunta dónde empieza cada sentencia, y no cada expresión, así que todo lo que hace falta para `c[i] = a[i] + b[i]` sale de la sentencia entera. Si hay varias en una línea, solo sitúa la primera, y el origen va desde ella hasta el final de la línea. Para el SASS, nvdisasm dice de qué línea del PTX viene cada instrucción, y con eso se llega a la misma sentencia. Lo que se añade al pasar de PTX a SASS lo sitúa donde no es, y la herramienta le busca su sitio: una barrera sale del `release`, del `acquire` o de la valla que la pide, y `BSSY` y `BSYNC`, del salto que separa a los hilos. No tienen origen `NOP`, `YIELD` ni las funciones que nvcc añade por su cuenta, como la división lenta. Con una `region`, esas funciones no se enseñan.

La capa `bytecode-jvm` lleva todas las clases del archivo, también las que no tienen nombre. La `bytecode-cpython` lleva el módulo y, detrás, cada función y cada clase.

El código no puede llevar la directiva `#line`, porque con ella el compilador cuenta otras líneas. Tampoco vale `-march=native`: compila para el procesador de tu máquina, y quien copie la orden vería otra cosa. Di cuál, como `-march=x86-64-v4`.

El ensamblador de x86 sale en la sintaxis de AT&T, que es la del libro. Si una capa tiene que ir en la de Intel, pon `-masm=intel` en sus `opciones`.

Para AArch64 y RISC-V no hay biblioteca de C instalada, así que `#include <stdio.h>` falla. Declara tú la función que uses (`int puts(const char *);`), o pon `-ffreestanding` si te basta con las cabeceras del compilador, como `<stdint.h>` o `<stdatomic.h>`.

### Las notas

Una nota tampoco guarda números de línea: cambian con cada versión del compilador. Encuentra su línea así: de las que salen del trozo `de`, la única que contiene `contiene`. Los tabuladores del compilador cuentan como un espacio, así que se escribe `"movl $7, (%rsp)"`. Puedes dejar una palabra a medias, y `mov` encuentra `movslq`, pero no un número: `addl $1` no encuentra `addl $12`. En la capa `fuente`, `contiene` es el propio trozo de código. Si un compilador nuevo deja la nota sin línea, o con dos, la nota deja de valer y la comprobación lo dice; entonces lee la capa nueva y decide si la explicación sigue siendo cierta. Los trozos de código (`de`, `en`) se copian tal cual y tienen que aparecer una sola vez en el archivo. Si no, alárgalos.

## Los modelos

| Ejemplo | Lenguaje | Enseña a esperar |
|---|---|---|
| `_modelos/suma-en-ensamblador` | C y ensamblador x86-64 | `termina-con` y `no-enlaza` |
| `_modelos/carrera-entre-hilos` | C++ con hilos | `exito` con `patron`, y `detectado-por` ThreadSanitizer, en un ejemplo que no es determinista |
| `_modelos/prestamo-que-no-compila` | Rust | `no-compila` y la versión arreglada |
| `_modelos/colgante-en-rust` | Rust con Miri | `exito` sin que nadie mire, y `detectado-por` Miri |
| `_modelos/absoluto-en-rust` | Rust con Kani | `termina-con` con `salida` cuando encuentra un fallo, y `exito` cuando demuestra que no lo hay |
| `_modelos/referencias-en-java` | Java | `exito` con `contiene`, y una `ejecucion` con dos referencias al mismo objeto |
| `_modelos/identidad-en-python` | Python | `avisa`, y `no-compila` con los avisos convertidos en errores |
| `_modelos/precision-en-typescript` | TypeScript con Node | `exito` con `contiene` |
| `_modelos/suma-en-la-gpu` | CUDA | `exito` en la tarjeta gráfica |
| `_modelos/trampa-en-llvm` | LLVM IR | `muere-por` `SIGILL` |
| `_modelos/arranque-en-cortex-m4` | C sin sistema operativo | `exito` con `contiene`, seguido con `cortexm` |
| `_modelos/lista-enlazada` | C | una `ejecucion` con `malloc`, punteros y `free` |
| `_modelos/objeto-que-se-mueve` | C++ | una `ejecucion` con constructores, un movimiento y destructores |
| `_modelos/duenos-en-rust` | Rust | una `ejecucion` con dueños, préstamos y un traspaso |
| `_modelos/nombres-en-python` | Python | una `ejecucion` con dos nombres para un objeto, que desaparece con el último |

## Cuando protesta

| Mensaje | Qué hacer |
|---|---|
| `no hace lo que dice el manifiesto` | El programa no hace lo que creías. Antes de cambiar `espera`, averigua por qué: suele ser lo más interesante del capítulo. |
| `solo a veces` | El resultado depende del azar. Haz el ejemplo más robusto o cambia lo que esperas por algo que se cumpla siempre. |
| `dice que el ejemplo es determinista, pero…` | Si el cambio es del programa (hilos, tiempos, `rand`), pon `"determinista": false`. Si es una dirección que no se ha reconocido, imprímela con `%p`. Si es el tiempo que tardó la herramienta, como «Finished … in 0.16s» de cargo o «Configuring done (0.3s)» de CMake, haz que calle (`cargo run -q`, `cmake -S . -B build > /dev/null`) y deja el ejemplo como determinista. |
| `se cortó porque tardó más de…` | Sube `limites.segundos` solo si el ejemplo de verdad lo necesita. |
| `usa «cortexm»… y aquí no está instalado`, `usa «miri»…`, `usa «kani»…` o `usa «vectores»…` | Instálalo con la orden que da el mensaje ([programas para una placa](#programas-para-una-placa-que-no-tienes), [Miri](#programas-de-rust-con-miri), [Kani](#demostrar-con-kani), [Highway y vectorclass](#simd-con-highway-o-con-la-biblioteca-de-agner-fog)). |
| `está en la carpeta, pero el manifiesto no lo nombra` | Suele ser un ejecutable que compilaste a mano. Bórralo. |
| `guardaría una ruta de esta máquina` | El programa escribe una ruta que la limpieza no conoce. Haz que escriba rutas relativas. |
| `no encuentro «nvcc» ni «nvdisasm»` | Instala el CUDA Toolkit. No hace falta tener una GPU. |
| `el depurador no se ha parado en ninguna línea` | Falta `-g` en `preparar`, o el programa no pasa por las `funciones` o la `region` que pides. |
| `el programa pasa de 500 instantes` | Nadie va a recorrer quinientos. Baja las vueltas de los bucles, mira solo una parte con `funciones` o `region`, o di con `instantes` dónde se corta. |
| `con el depurador escribe…, y sin él…` | El programa se comporta de otra manera cuando lo siguen. Suele depender del tiempo o del orden de los hilos: pon `"determinista": false`. |
| `la nota de «…» no encuentra su línea` | Detrás vienen las líneas que sí salen de ese trozo. O el compilador ha hecho otra cosa, y entonces cambia la explicación, o lo ha atribuido a otra parte del código, y entonces cambia `de`. |
| `la capa «…» sale vacía` | El compilador ha quitado todo lo que pedías enseñar. Baja la optimización, usa el resultado en el programa o quita la `region`. |
| `la nota de «…» puede ser de 2 líneas` | Copia más de la línea en `contiene`: `addq (%rdi)` en vez de `addq`. |
| `genera otro código al pedirle información de depuración` | Es muy raro. Avisa a quien lleva esta herramienta con el archivo y las opciones. |
| `alárgalo hasta que solo aparezca una` | Un trozo de código de una nota o de un comentario sale en varios sitios. Copia un poco más de la línea. |

Un aviso que no es de esta herramienta, pero que vas a ver al pasar `pnpm verificar` antes de subir los ejemplos: si las pruebas de navegador fallan todas a la vez con `Socket path too long`, tu `TMPDIR` es demasiado largo. Chrome crea un socket dentro de esa carpeta y Linux no admite rutas de socket de más de 107 caracteres. Pásalo con el temporal por omisión: `env -u TMPDIR pnpm verificar`.
