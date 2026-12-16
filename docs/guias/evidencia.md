# Ejemplos ejecutables

Lo que el libro enseña como salida de un programa lo ha escrito ese programa al ejecutarse en esta máquina, nunca una persona ([ADR 0008](../adr/0008-evidencia-generada.md)). Esta guía cuenta cómo se escribe un ejemplo, qué hace la herramienta con él y qué hacer cuando protesta.

## Un ejemplo en cinco minutos

**1. Crea su carpeta.** `ejemplos/<capítulo>/<nombre>/`, con nombres en minúsculas, cifras y guiones: `ejemplos/memoria-virtual/copia-en-escritura/`. El identificador del ejemplo es `memoria-virtual/copia-en-escritura`.

**2. Escribe el programa.** Quince líneas que enseñen una sola cosa valen más que cien que lo enseñen todo.

**3. Escribe `manifiesto.json`** al lado:

```json
{
  "id": "memoria-virtual/copia-en-escritura",
  "titulo": "El hijo no copia la memoria hasta que escribe",
  "archivos": ["copia.c"],
  "pasos": [
    {
      "id": "ejecutar",
      "titulo": "Compilar y ejecutar",
      "orden": "gcc -std=c23 -Wall -O0 copia.c -o copia && ./copia",
      "espera": { "clase": "exito", "salida": { "contiene": "el padre sigue viendo 1" } }
    }
  ],
  "determinista": true
}
```

**4. Ejecútalo:**

```sh
pnpm ejemplos memoria-virtual/copia-en-escritura
```

Si todo va bien, aparece `resultados.json` en la carpeta. Léelo: es exactamente lo que verá el lector.

**5. Úsalo en el capítulo** y sube la carpeta entera, con `resultados.json`:

```mdx
<Codigo ejemplo="memoria-virtual/copia-en-escritura" archivo="copia.c" region="hijo" />
<Salida ejemplo="memoria-virtual/copia-en-escritura" paso="ejecutar" />
```

Los ocho ejemplos de `ejemplos/_modelos/` sirven de plantilla: hay uno por lenguaje y por cada forma de fallar.

## El manifiesto

| Campo | Qué es |
|---|---|
| `id` | `<capítulo>/<nombre>`, igual que la carpeta. |
| `titulo` | Lo que enseña, como lo diría el capítulo. |
| `archivos` | Todo lo que el ejemplo necesita, en el orden en que quieres mostrarlo. Puede haber subcarpetas: `src/main.rs`. Lo que no está aquí no se copia y no existe para el programa. |
| `pasos` | Lo que se ejecuta, en orden. Al menos uno. |
| `determinista` | `true` si dos ejecuciones escriben lo mismo. `false` si hay hilos que compiten, tiempos, números al azar o memoria sin inicializar. |

Cada paso:

| Campo | Qué es |
|---|---|
| `id` | Nombre corto y estable: `compilar`, `ejecutar`, `con-detector`. El capítulo lo usa para enseñar su salida. |
| `titulo` | Lo que hace, para el lector. |
| `orden` | Se ejecuta con `bash -c` en la carpeta del ejemplo. Los pasos comparten la carpeta: lo que compila uno lo puede ejecutar el siguiente. |
| `espera` | Qué tiene que ocurrir (ver abajo). |
| `limites` | Opcional: `{ "segundos": 300, "memoriaMiB": 4096 }`. Por omisión, 120 s y 2.048 MiB. |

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

`salida` es `{ "contiene": "texto" }` o `{ "patron": "^total: \\d+$" }`, una expresión regular de JavaScript en la que `^` y `$` marcan principio y fin de línea. `diagnostico` y `aviso` se buscan en la salida y en los errores, porque cada herramienta escribe por donde quiere.

Los mensajes salen en inglés: los pasos se ejecutan con `LANG=C.UTF-8`, que es lo que verá la mayoría de los lectores y lo que encontrarán si lo buscan. GCC escribe algunos nombres entre comillas tipográficas, ‘así’. Elige un trozo del mensaje sin comillas, o cópialo de `resultados.json`.

## Dónde se ejecuta

Cada ejecución empieza en una copia nueva de los archivos declarados, montada en `/tmp/ejemplo`. El programa:

- es el usuario `usuario`, en la máquina `estratos`, con `HOME=/home/usuario`;
- no ve tu carpeta personal ni el repositorio, y no puede escribir fuera de su carpeta;
- no tiene red;
- ve las mismas herramientas del sistema que tú, en el mismo orden. Rust y Node, si los instalaste en tu carpeta personal, se montan aparte;
- tiene como mucho 120 s de reloj, 2.048 MiB de memoria (contando lo que escriba en `/tmp`), 512 procesos, archivos de 256 MiB y 1 MiB de salida por canal. Lo que se pase se corta y el paso falla, sin guardar nada;
- si usa la tarjeta gráfica (un `.cu`, o `nvcc`, `compute-sanitizer` o `nvidia-smi` en una orden), espera su turno en `/tmp/estratos-gpu.lock`. La espera no cuenta en el límite.

## Dos ejecuciones, y qué se guarda

`pnpm ejemplos` ejecuta cada ejemplo dos veces, cada una en su copia. Lo que espera cada paso se tiene que cumplir las dos veces; si se cumple solo una, el paso falla con «solo a veces». Si el manifiesto dice `"determinista": true`, las dos ejecuciones tienen que escribir lo mismo y, si no, te dice la primera línea que cambia. Si dice `false`, se guarda la primera.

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

## Los modelos

| Ejemplo | Lenguaje | Enseña a esperar |
|---|---|---|
| `_modelos/suma-en-ensamblador` | C y ensamblador x86-64 | `termina-con` y `no-enlaza` |
| `_modelos/carrera-entre-hilos` | C++ con hilos | `exito` con `patron`, y `detectado-por` ThreadSanitizer, en un ejemplo que no es determinista |
| `_modelos/prestamo-que-no-compila` | Rust | `no-compila` y la versión arreglada |
| `_modelos/referencias-en-java` | Java | `exito` con `contiene` |
| `_modelos/identidad-en-python` | Python | `avisa`, y `no-compila` con los avisos convertidos en errores |
| `_modelos/precision-en-typescript` | TypeScript con Node | `exito` con `contiene` |
| `_modelos/suma-en-la-gpu` | CUDA | `exito` en la tarjeta gráfica |
| `_modelos/trampa-en-llvm` | LLVM IR | `muere-por` `SIGILL` |

## Cuando protesta

| Mensaje | Qué hacer |
|---|---|
| `no hace lo que dice el manifiesto` | El programa no hace lo que creías. Antes de cambiar `espera`, averigua por qué: suele ser lo más interesante del capítulo. |
| `solo a veces` | El resultado depende del azar. Haz el ejemplo más robusto o cambia lo que esperas por algo que se cumpla siempre. |
| `dice que el ejemplo es determinista, pero…` | Si el cambio es del programa (hilos, tiempos, `rand`), pon `"determinista": false`. Si es una dirección que no se ha reconocido, imprímela con `%p`. |
| `se cortó porque tardó más de…` | Sube `limites.segundos` solo si el ejemplo de verdad lo necesita. |
| `está en la carpeta, pero el manifiesto no lo nombra` | Suele ser un ejecutable que compilaste a mano. Bórralo. |
| `guardaría una ruta de esta máquina` | El programa escribe una ruta que la limpieza no conoce. Haz que escriba rutas relativas. |
