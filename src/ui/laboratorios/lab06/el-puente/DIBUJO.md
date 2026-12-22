# Cómo se dibuja `lab06/el-puente`

## Qué se ve

Una doble página. En la izquierda, el código como lo escribes, a tinta. En la derecha, lo mismo en papel carbón: lo que ha calcado `javac`. Los tipos genéricos están escritos con lápiz, y al calcar **no pasan**: en la copia queda `Object` donde decía `T`.

En la copia hay un renglón que en el original no está. Va escrito con otra letra, la del compilador, y es una **pasarela de papel** doblada que une dos ranuras: la del nombre que pide quien llama y la del método que escribiste.

Debajo cruza el objeto, una caja con la clase estampada en la tapa, y una línea de código que tira de él. La línea sale con su billete, `poner:(Object)`, y solo entra por una ranura que diga exactamente eso.

Lo que tiene que quedarse en la cabeza: **para la máquina, el nombre de un método lleva sus tipos; el puente existe porque al borrar se han quedado con nombres distintos**.

## De qué está hecha cada pieza

| Pieza del motor | Papel |
|---|---|
| `codigo/C` y `codigo/C/M` | Una ficha a tinta. Los tipos genéricos, a lápiz blando |
| `clases/C` | La copia en papel carbón de esa ficha |
| `clases/C/M` | Un renglón calcado con una ranura al margen. El borde de la ranura tiene la forma de su descriptor |
| `clases/C/puente-M` | La pasarela doblada, con su propia ranura. Lleva una mirilla: por ahí mira el `checkcast` |
| `objeto` | Una caja con la clase estampada. Dentro, `valor` y, si la hay, la cuenta, en un contador de tambor |
| `lineas/linea-N` | Un renglón del que sale el billete. Al volver pasa por su mirilla si lleva `checkcast` |

## Qué se toca

- **Un tipo a lápiz**: se borra con la goma y se ve qué queda debajo. Es la misma acción que un paso.
- **La pasarela**: se despliega y enseña sus cuatro o cinco instrucciones.
- **`Signature`**: una nota pegada al dorso del renglón calcado. Al darle la vuelta se lee la `T` que creías perdida.
- **La pasarela otra vez**, en la escena `el-puente`: se arranca. El billete busca su ranura, no la encuentra y sube a la ficha del padre.
- **Los tres rótulos de la variable** (`propia`, `generica`, `cruda`), en la escena libre: al cambiarlos cambia el billete, y se ve antes de ejecutar nada.

## Movimiento

- **Borrar**: el lápiz se levanta como polvo de grafito y en el calco aparece el límite.
- **Añadir el puente**: dos ranuras que en la izquierda eran una se separan en la derecha. La pasarela se pliega entre ellas.
- **Buscar**: el billete recorre los renglones del objeto de arriba abajo probando cada ranura. Si no entra en ninguna, pasa a la ficha del padre.
- **Cruzar**: el argumento se para en la mirilla. Si su clase no es la que se espera, la pasarela se dobla y el argumento vuelve. El objeto no se ha tocado.
- **El error que llega tarde**: el 42 entra en la caja sin pararse en ningún sitio. Un renglón más abajo, al salir, choca con la mirilla. Un hilo une los dos renglones, el culpable y el que ha fallado.
- Con movimiento reducido, el billete aparece ya en su ranura, y las que ha probado quedan marcadas con un punto.

## Medidas

**1440 px, doble página.** Página útil de 620 × 760 px. Izquierda, original; derecha, calco, renglón con renglón a la misma altura.

- Código a 15 px, 74 caracteres por renglón. El más largo, el `poner` de `NodoDeTextos`, tiene 87 y se parte en dos.
- Un renglón calcado mide 48 px de alto, con la ranura de 28 × 28 px al margen. `NodoDeTextos` con su padre, siete renglones, 336 px.
- El objeto, 260 × 150 px, cruza el lomo a 560 px del borde de arriba. Las líneas van debajo, a 40 px cada una; las doce de la escena libre no caben y se pasa la hoja.

**320 px, una página.** Ancho útil, 288 px. El original y el calco van uno encima del otro: al bajar el dedo se levanta el original y asoma el calco.

- Código a 13 px, 36 caracteres por renglón. Los métodos se parten antes de la llave.
- Ranuras de 44 × 44 px. El objeto y la línea en marcha se quedan fijos al pie, en 132 px.

**Comparación.** Con el puente y sin él, dos calcos del mismo original. A 320 px, el segundo es una hoja que se levanta.

## Sin color y sin pantalla

- Lápiz y tinta se distinguen por el trazo, y el puente, por la letra y por el pliegue.
- En papel se imprimen los pasos de `fotogramas`. En el del error tardío se ven a la vez el renglón culpable y el que falla, con su hilo.
- El orden de lectura es código, clases, objeto y líneas, el de `piezas`.

## Qué necesita del motor de montajes

- Una hoja de calco que se levante de su original sin perder la alineación.
- Ranuras con formas distintas, y un billete que entre o no entre.
- Una pasarela que se pliegue y se despliegue entre dos puntos.
