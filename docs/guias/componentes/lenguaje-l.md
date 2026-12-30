# El lenguaje L

L es el lenguaje pequeño que construye el volumen 3. Todo está en `#dominio/lenguaje-l/index.ts` y no depende de nada de fuera, así que lo puede usar cualquier capítulo, en la construcción o en el navegador.

Hay cuatro cosas que se pueden hacer con él: analizar un programa y enseñar lo que sale, enseñar un error, ejecutar el programa, y montar un instrumento que recorra una etapa paso a paso.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../diagramas/lenguaje-l-oscuro.svg">
  <img src="../../diagramas/lenguaje-l.svg" alt="El camino de un programa de L. El texto se parte en fichas, las fichas forman un árbol, se averigua a qué se refiere cada nombre y qué tipo tiene cada trozo. Si no hay errores, se puede ejecutar de cuatro maneras: recorriendo el árbol, en una máquina de pila, traducido a LLVM o llevado a x86-64. Las cuatro dan lo mismo." width="838">
</picture>

## Analizar un programa

`analizar` acepta cualquier texto. Devuelve lo que ha conseguido leer y todos los errores, en el orden del programa.

```ts
import { analizar, aplicarArreglo, escribirError } from '#dominio/lenguaje-l/index.ts';

const { texto, errores, comprobado } = analizar(`fn principal() {
  sea total = 1 + 2.0;
}`);

for (const error of errores) {
  console.log(escribirError(texto, error));
  if (error.arreglo !== null) console.log(aplicarArreglo(texto, error.arreglo));
}
```

Escribe el error como lo haría un compilador en la consola, y después el programa arreglado:

```
Error de tipos en la línea 2, columna 15. `+` no puede con un `Ent` y un `Num`.
2 |   sea total = 1 + 2.0;
                  ^^^^^^^
L no pasa un `Ent` a `Num` por su cuenta, porque un entero de más de 53 bits puede perder cifras al convertirse.
Escribe `1.0`, que ya es un `Num`.
fn principal() {
  sea total = 1.0 + 2.0;
}
```

| Campo | Qué es |
| --- | --- |
| `texto` | El programa normalizado a NFC. Todas las posiciones se cuentan sobre él. |
| `fichas` | Las fichas del léxico, con su sitio. La última es siempre `fin`. |
| `programa` | El árbol. Con errores de sintaxis lleva solo lo que se ha podido leer entero. |
| `nombres` | A qué se refiere cada nombre, qué ranura tiene cada variable y qué captura cada función. `null` si la sintaxis está mal. |
| `tipos` | El tipo de cada expresión, por el número de su nodo. `null` si la sintaxis está mal. |
| `errores` | Todos, en el orden del texto. |
| `comprobado` | Lo que aceptan las etapas que ejecutan o traducen. `null` si hay algún error. |

Cada posición tiene la línea y la columna para quien lee, los bytes de UTF-8 para quien mira el archivo y el índice de JavaScript para cortar la cadena con `trozoDe(texto, tramo)`.

## Los errores

Un error dice qué ha pasado (`mensaje`), por qué (`motivo`) y qué se puede escribir en su lugar (`sugerencia`). Si hay otro sitio del programa que ayude a entenderlo, está en `relacionado`: la llave que falta cerrar, la primera declaración de un nombre repetido. Si el cambio es claro, `arreglo` lo trae hecho y con el texto de su botón.

Los textos usan el [marcado mínimo](../datos.md) de los datos, con `` `código` ``, y ya siguen las normas de estilo del libro. No hace falta reescribirlos en el capítulo. El catálogo completo, con el programa más corto que provoca cada uno, está en `src/domain/lenguaje-l/_pruebas/errores.txt`.

## Ejecutar un programa

`ejecutar` hace todo lo que haría el anfitrión: calcula los `sea` del nivel superior y llama a `principal`.

```ts
import { analizar, ejecutar, interpretar } from '#dominio/lenguaje-l/index.ts';

const { comprobado } = analizar('fn principal() { escribe("hola"); escribe(texto(7 / 0)); }');
if (comprobado !== null) {
  const { salida, fallo, gastado } = ejecutar(interpretar, comprobado);
  console.log(salida); // ['hola']
  console.log(fallo); // { clase: 'division-por-cero', sitio: { linea: 1, columna: 51 } }
  console.log(gastado); // 1
}
```

El primer argumento dice con qué se ejecuta. Las dos opciones dan lo mismo, hasta la columna del fallo y la última unidad de presupuesto, y las pruebas lo comprueban con programas al azar:

| Implementación | Qué hace | Cuándo usarla |
| --- | --- | --- |
| `interpretar` | Recorre el árbol con funciones recursivas | Para saber qué da un programa. Es la más rápida |
| `ejecutarEnMaquina` | Compila a instrucciones de una pila y las ejecuta | Para lo mismo, si el capítulo va de la máquina virtual |

`EXPLICACION_DE_FALLO` dice de cada clase de fallo qué ha pasado, por qué L se para ahí y qué se puede cambiar. Todos los programas acaban, porque una llamada del anfitrión puede gastar como mucho 1 000 000 de unidades de presupuesto. El tercer argumento de `ejecutar` cambia ese límite y las dimensiones de la caja; lo que no se diga está en `CONDICIONES`.

### Mover partículas con las reglas del lector

Una implementación, llamada con el programa, lo deja cargado. `moverParticulas` pasa cada partícula por todas las reglas, en el orden en que están escritas:

```ts
import { PROGRAMAS, analizar, ejecutarEnMaquina, moverParticulas } from '#dominio/lenguaje-l/index.ts';

const { comprobado } = analizar(PROGRAMAS.REGLAS);
if (comprobado !== null) {
  const programa = ejecutarEnMaquina(comprobado);
  const particula = { id: 7n, x: 10, y: 1.5, vx: 2, vy: -3, edad: 0n };
  const { particulas } = moverParticulas(programa, [particula], 0.1);
  console.log(particulas[0]?.vy); // -3.9800000190734863
}
```

Las partículas se guardan en 32 bits, como en el modelo «P», y por eso el resultado lleva esas cifras. Las que entran se redondean también, antes de la primera regla.

Si el programa falla al cargarse, por ejemplo en `sea a = 1 / 0;`, no tiene reglas que aplicar: `moverParticulas` deja las partículas donde estaban y `fallos` sale vacío. Ese fallo está en `programa.inicio.fallo`, así que míralo antes de mover nada.

### Leer el código de la máquina

`compilar` devuelve el módulo con las funciones compiladas. `escribirModulo` lo escribe entero y `desensamblar` da las instrucciones de una función una a una, con sus operandos y los bytes en los que está cada una. `glosar` dice qué hay detrás de un operando: el valor de una constante, el nombre de una variable o el byte al que lleva un salto.

```
doble:
    0     1  LOCAL_CARGA 0
    3     1  CONST 0  # 2
    6     1  MUL_E
    7     1  DEVUELVE
```

La primera columna es el byte y la segunda, la línea del programa.

## Traducir un programa a LLVM IR

`emitirIr` traduce un programa comprobado y `escribirModuloDeIr` lo pone en texto. La función `doble` de antes queda así:

```llvm
define internal i64 @f.doble(ptr %l.entorno, i64 %n.arg) {
  %n = alloca i64
  store i64 %n.arg, ptr %n
  %1 = load i64, ptr %n
  %2 = call { i64, i1 } @llvm.smul.with.overflow.i64(i64 %1, i64 2)
  %3 = extractvalue { i64, i1 } %2, 1
  br i1 %3, label %mul.1.no_cabe, label %mul.1.cabe
mul.1.cabe:
  %4 = extractvalue { i64, i1 } %2, 0
  ret i64 %4
mul.1.no_cabe:
  call void @l_error(i32 1, i32 1, i32 38)
  unreachable
}
```

Cada instrucción de `funciones[…].bloques[…].instrucciones` lleva además su `glosa`, que dice qué hace en una frase, y el `nodo` del programa del que sale. Con eso se puede encender a la vez una línea de L y todo lo que ha dado.

Para que compile hay que poner delante `PRELUDIO_DE_IR` y enlazarlo con el anfitrión en C. En `ejemplos/lenguaje-l/hasta-la-maquina/` están los dos juntos, con seis programas de referencia traducidos y lo que escriben al ejecutarlos:

| Paso | Qué enseña |
| --- | --- |
| `hola`, `contador`, `reglas` | Compilar con Clang y ejecutar |
| `en-caliente` | Lo mismo con `lli`, que compila en memoria |
| `sin-huecos`, `con-phi` | Lo que hace `mem2reg` con los huecos de la pila |
| `optimizado` | Lo que queda de `principal` con `-O2` |
| `desborda`, `justo`, `agotado` | Los programas que fallan y los que están a punto |

El anfitrión no devuelve la memoria hasta que acaba el programa. Uno que cree muchas estructuras o muchos textos dentro de un bucle puede llenar la que tiene y salir con el código 70, aunque el intérprete lo termine bien.

Un capítulo los enseña como cualquier otra [evidencia](../evidencia.md). En los `.ll`, cada función es una región con su nombre, y las que no tienen nombre llevan delante el de la función en la que están: `contador-1`.

El emisor, el preludio y el anfitrión en C se han probado con mil programas al azar, comparando con el intérprete la salida, el fallo, su sitio y el presupuesto que se gasta. Si cambias alguno de los tres hay que repetirlo, y una prueba lo recuerda:

```sh
node pruebas/lenguaje-l/comparar-con-llvm.ts 1000
pnpm ejemplos lenguaje-l/hasta-la-maquina
```

## Optimizar un programa y llevarlo a los registros

Todo lo de esta parte está en `#dominio/lenguaje-l/intermedio/index.ts`. La representación intermedia de L es una lista de instrucciones de tres direcciones repartidas en bloques:

```ts
import { analizar } from '#dominio/lenguaje-l/index.ts';
import { bajar, enSsa, escribirProgramaIr, optimizar } from '#dominio/lenguaje-l/intermedio/index.ts';

const { comprobado } = analizar('fn doble(n: Ent) -> Ent { devuelve n * 2; }');
if (comprobado !== null) {
  const programa = optimizar(enSsa(bajar(comprobado)), ['copias', 'muertas']);
  console.log(escribirProgramaIr(programa));
}
```

| Función | Qué hace |
| --- | --- |
| `bajar` | Traduce el programa comprobado a bloques con instrucciones de tres direcciones |
| `calcularDominancia` | El árbol de dominadores y las fronteras de una función |
| `construirSsa`, `construirSsaDeBraun` | La pasan a forma SSA, con el método de Cytron (mínima o podada) o con el de Braun |
| `resolverFlujo` | Resuelve un análisis de flujo de datos: `vivas`, `definiciones`, `disponibles`, `constantes` o `signos` |
| `optimizar` | Aplica pases en el orden que se le diga. Hay ocho, y `FICHAS_DE_PASES` explica cada uno |
| `quitarPhis` | Sale de SSA y deja copias en su lugar |
| `repartir` | Da a cada valor un registro de los que haya, por coloreado o por barrido, y derrama lo que no cabe |
| `generarX86` | Elige las instrucciones y escribe ensamblador de x86-64 para Linux |

En el texto, los resultados intermedios se llaman `%0`, `%1` y así. En L un nombre no puede llevar `%`, de modo que no se confunden con una variable. Las de una función copiada dentro de otra llevan delante el nombre de la suya y el número de la copia: `doble.1.n.1`.

`glosarX86` explica en una frase cada instrucción del ensamblador. Hay que darle las de un trozo entero, porque lo que hace un salto depende de la comparación que tenga delante.

`ejecutarIr(programa)` es otra manera de ejecutar L. Las pruebas la usan después de cada transformación con programas al azar: el resultado tiene que ser el mismo, hasta la columna del fallo y la última unidad de presupuesto.

En `PROGRAMAS_DE_EJEMPLO` hay tres programas pensados para enseñar algo: `PHI_DE_SOBRA` tiene el doble de phi en la forma mínima que en la podada, `IMPORTA_EL_ORDEN` sale peor con los mismos pases en otro orden, y `CON_HUECOS` obliga al barrido sin huecos a usar la pila cuando los otros dos métodos no la necesitan.

El ensamblador se ha compilado y ejecutado en Linux con mil programas al azar, sin optimizar y con todos los pases. Si cambias algo que lo afecte, una prueba te pedirá que lo repitas:

```sh
node pruebas/lenguaje-l/comparar-con-x86.ts 1000
```

Para enseñar una misma función traducida de las dos maneras, `ejemplos/lenguaje-l/hasta-la-maquina/` tiene `reparte.l` y su ensamblador, en la región `reparte` de `reparte.s`. Lo que escribe `llc` a partir del mismo programa es la salida del paso `reparte-llc`. Se diferencian en la división entre 3: el generador del libro usa `idiv`, y `llc` multiplica por 6 148 914 691 236 517 206 y se queda con la parte alta.

### Sus instrumentos

Los cinco enseñan una función del programa. Si no se dice cuál en `funcion`, es `principal`, y si no la hay, la primera. Admiten programas de hasta 8000 letras. Con uno más largo, lo dicen en `errores` y no enseñan nada.

| Instrumento | Motor | Qué más se elige | Qué se ve |
| --- | --- | --- | --- |
| `ins-construir-ssa-de-l` | `motorDeSsa` | `metodo` y `forma` | Los bloques, quién domina a quién, las fronteras, dónde cae cada phi y cómo se renombra cada variable |
| `ins-marco-de-flujo-de-l` | `motorDeFlujo` | `analisis`, `estrategia`, `orden` y `enSsa` | Lo que se sabe al entrar y al salir de cada bloque, y cuántas veces se ha evaluado cada uno |
| `ins-optimizador-de-l` | `motorDeOptimizador` | `pases` | Lo que quita, pone y mueve cada pase, y cuántas instrucciones se ejecutan antes y después |
| `ins-asignador-de-registros` | `motorDeRegistros` | `metodo`, `registros` y `pases` | Quién interfiere con quién, en qué orden se decide y qué acaba en la pila |
| `ins-generador-x86-de-l` | `motorDeX86` | `pases` | Qué instrucciones de la representación intermedia cubre cada una de la máquina |

```ts
import { PROGRAMAS_DE_EJEMPLO, motorDeRegistros } from '#dominio/lenguaje-l/intermedio/index.ts';

const estado = motorDeRegistros.iniciar({
  fuente: PROGRAMAS_DE_EJEMPLO.CON_HUECOS,
  funcion: 'elige',
  metodo: 'barrido',
  registros: 4,
});
```

El optimizador ejecuta el programa entero después de cada pase para comprobar que no ha cambiado nada, y para eso le da 20 000 unidades de presupuesto. Se puede cambiar con `presupuesto`.

## Recorrer una etapa paso a paso

Cada motor sigue el contrato de los [laboratorios](../../adr/0006-contrato-de-laboratorio.md): hace el trabajo de verdad al empezar y después lo repite suceso a suceso.

| Instrumento | Motor | Qué se ve |
| --- | --- | --- |
| `ins-lexer-de-l` | `motorLexico` | El cursor, las fichas y las reglas que encajaban en cada sitio, con la que ha ganado |
| `ins-descenso-recursivo-de-l` | `motorDescensoRecursivo` | La pila de reglas abiertas, la ficha que mira y el árbol, que crece desde las hojas |
| `ins-pratt-de-l` | `motorPratt` | Lo mismo con una expresión sola, y cada comparación entre la fuerza de un operador y la que hace falta |
| `ins-resolutor-de-nombres-de-l` | `motorDeNombres` | Los ámbitos abiertos, por cuáles pasa cada búsqueda, las ranuras y las capturas |
| `ins-comprobador-de-tipos-de-l` | `motorDeTipos` | Los nombres que ya tienen tipo, los trozos que esperan y cada regla aplicada con sus premisas |
| `ins-interprete-de-l` | `motorDeInterprete` | Las llamadas abiertas con sus variables, lo que queda por hacer en cada una y los valores que ya se saben |
| `ins-maquina-virtual-de-l` | `motorDeMaquina` | La instrucción que toca, la pila con el nombre de cada hueco, los marcos y las variables capturadas |
| `ins-emisor-llvm-de-l` | `motorDeLlvm` | Los bloques de cada función según se llenan, los trozos a medio traducir y los valores que esperan a que alguien los use |

```ts
import { FUERZAS_DE_L, motorPratt } from '#dominio/lenguaje-l/index.ts';

// ¿Qué árbol sale si la suma atrae con más fuerza que el producto?
const suma = { fuerza: 75, asociatividad: 'izquierda' } as const;
const fuerzas = { ...FUERZAS_DE_L, infijos: { ...FUERZAS_DE_L.infijos, '+': suma } };

let estado = motorPratt.iniciar({ fuente: '1 + 2 * 3', fuerzas });
for (let accion = motorPratt.siguiente(estado); accion !== null; accion = motorPratt.siguiente(estado)) {
  const paso = motorPratt.reducir(estado, accion);
  for (const suceso of paso.sucesos) console.log(motorPratt.narrar(suceso).texto);
  estado = paso.estado;
}
console.log(estado.vista.nodos.at(-1)?.rotulo); // `*`: ahora la raíz es el producto
```

En los que analizan y en `motorDeLlvm` el lector tiene dos acciones. `'paso'` aplica el suceso siguiente, y `'salir'` avanza hasta que termina lo último que se ha abierto: una regla, un ámbito, un trozo. `motorLexico` solo tiene `'paso'`, porque cada ficha es una sola cosa.

Los motores de sintaxis, de nombres y de tipos enseñan los mismos errores de léxico y de sintaxis que `analizar`, y en el mismo orden. Los de nombres y de tipos necesitan un árbol completo. Si el programa está mal escrito enseñan esos errores y no dan ningún paso. Los dos que ejecutan y el que traduce necesitan un programa sin ningún error, y si lo tiene hacen lo mismo.

### Los dos que ejecutan

Tienen cuatro acciones: `'paso'` hace lo más pequeño que se puede hacer, `'linea'` llega hasta otra línea de la función en la que está, sin pararse dentro de las que llama, `'volver'` sale de la función en la que está y `'final'` termina la llamada del anfitrión. Las tres últimas se paran también justo donde el programa falla.

Los dos aceptan la misma configuración:

```ts
import { PROGRAMAS, motorDeMaquina } from '#dominio/lenguaje-l/index.ts';

const particula = { id: 7n, x: 10, y: 1.5, vx: 2, vy: -3, edad: 0n };
const estado = motorDeMaquina.iniciar({
  fuente: PROGRAMAS.REGLAS,
  encargo: { clase: 'reglas', particula, dt: 0.1 },
});
```

Sin `encargo`, ejecutan `principal`. Con él, aplican las reglas a esa partícula y enseñan en qué se queda al guardarla.

El estado guarda el programa entero sin compilar y la situación de la máquina en ese momento, así que se puede guardar uno de cada muchos para ir hacia atrás. Un paso cuesta una copia de la pila: para recorrer un millón de ellos usa `'final'` o `ejecutar`.

`'linea'`, `'volver'` y `'final'` hacen todo su trabajo de una vez, y mientras tanto la página no responde. El presupuesto cuenta vueltas, llamadas y texto, no segundos: con un millón de vueltas vacías, `'final'` ha llegado a tardar 11 segundos en una máquina cargada, y si el cuerpo es largo tarda más. Si el lector puede escribir el programa, dale en `condiciones` un presupuesto menor o ejecútalo en un trabajador.

## Enseñar la gramática

`GRAMATICA_DE_L` es la gramática como datos, y las pruebas comprueban que el analizador acepta sus frases y rechaza todas las demás. Con ella se puede:

- escribir una regla en la notación de ISO/IEC 14977, con `escribirEbnf`, o la gramática entera, con `escribirGramatica`;
- calcular con qué fichas puede empezar cada regla y cuáles pueden venir detrás, con `conjuntosDe`;
- encontrar los sitios donde no basta con mirar una sola ficha, con `conflictosLL1`. L tiene cinco.

Las tres funciones aceptan también otras gramáticas, así que un instrumento puede dejar que el lector escriba la suya.

`REGLAS_DE_TIPO` tiene cada regla de tipos con su enunciado y con su juicio formal: las premisas, que van encima de la raya, y la conclusión.

## Escribir un programa desde el árbol

`escribirPrograma`, `escribirSentencia`, `escribirExpresion` y `escribirTipo` devuelven texto de L con la sangría puesta y solo los paréntesis que hacen falta. Al leerlo otra vez sale el mismo árbol.

`PROGRAMAS` reúne los programas que el libro usa de ejemplo, como `PROGRAMAS.HOLA` o `PROGRAMAS.REGLAS`.

## Poner el taller en un capítulo

El taller ocupa un pliego. En la primera página están un programa que se puede cambiar, los cambios que propone y la caja con las partículas que mueve; en la segunda, lo que ha dado el trozo elegido en cada etapa, de las fichas al código máquina. Con la ventana baja o en los teléfonos más pequeños ocupa cuatro.

```mdx
<TallerDeL programa="viento" hojas={['arbol', 'pila', 'navegador']} conProgramas={false} />
```

| Propiedad | Qué hace |
| --- | --- |
| `programa` | Con cuál empieza: `cuadrado`, `rebotan`, `giran`, `fuente`, `viento` o `se-para` |
| `hojas` | Las etapas que se enseñan: `fichas`, `arbol`, `pila`, `llvm`, `intermedio`, `procesador` y `navegador`. Si no se dice, todas |
| `abierta` | La que aparece abierta, con cada línea explicada: cualquiera menos `fichas` y `arbol`, que se dibujan siempre. Si no se dice, la primera que haya |
| `conProgramas` | Si se pueden poner los demás programas desde las lengüetas. Si no se dice, sí |
| `prefijo` | Hace falta cuando hay más de un taller en la página, y tiene que ser distinto en cada uno |

El texto de alrededor no puede decir «a la izquierda» ni «a la derecha», porque en un teléfono las dos páginas van una detrás de otra.

Cada programa lleva sus cambios en `variaciones`, dentro de `src/domain/lenguaje-l/taller/programas.ts`. Para añadir uno hacen falta los trozos que cambian, cada uno una sola vez en el programa, el que queda elegido y lo que ha pasado, en 180 letras como mucho. `programas.prueba.ts` comprueba que se puede poner y quitar, y ahí se añade la prueba de lo que cuenta.

Al construir la página, el taller queda impreso con el programa, el principio del camino de cuarenta partículas y las líneas de cada etapa, y así se lee sin JavaScript y en papel. El compilador y React se descargan cuando el lector está a una página de él.

Las partículas las mueve el programa del lector compilado a WebAssembly, y hay hasta 20 000. A la que se sigue la ejecuta además el intérprete, y de ahí salen los valores del margen y los del árbol. Si el programa tiene una función `principal`, se ejecuta cada vez que cambia y lo que escribe se lee debajo.

### Las piezas por separado

Un instrumento que solo necesite una parte puede usar los motores del taller, que están en `src/domain/lenguaje-l/taller/` y `src/domain/lenguaje-l/wasm/`:

- `ponerEnHojas` da un programa en todas las etapas, con cada línea unida al trozo del que sale, y `extraer` saca lo que ha dado un trozo;
- `seguirParticula` y `seguirPrincipal` ejecutan y apuntan lo que ha valido cada trozo y por dónde se ha pasado;
- `ejecutarEnWasm` es otra manera de ejecutar L, y `abrirCaja` mueve muchas partículas sin salir del módulo. Las dos necesitan la función `instanciar` de `src/ui/lenguaje-l/instanciar-wasm.ts`.

El presupuesto del taller es de 100 000 unidades por llamada, diez veces menor que el de L, porque el programa se ejecuta mientras se escribe.
