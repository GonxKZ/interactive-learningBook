# Dibujo de `lab11/almacenamiento`

## Lo que se ve

Una mesa partida por una raya. Encima de la raya está la memoria: un módulo de verdad, tumbado, con hojas de papel
apoyadas en sus chips. Debajo está el disco: una unidad abierta, con sus chips, y sobre ellos el mismo papel, pero
ordenado y atado. Lo que escribe un cliente entra por arriba como un renglón encendido. Es la única luz.

En el árbol, cada página es una hoja con renglones, y las ramas son fichas de las que salen hilos hacia sus hijas. En
el LSM, cada tabla es un cuadernillo cosido que ya no se puede cambiar, y los niveles son estantes, cada uno más ancho
que el de encima. A un lado corre siempre una tira de papel continuo, el registro.

Lo que se recuerda es el corte de luz. La mitad de arriba se queda a oscuras y sus hojas se deshacen. Abajo queda una
hoja rasgada por la mitad. Vuelve la luz, la tira del registro pasa de nuevo renglón a renglón, y las hojas se
rehacen solas.

Los árboles y las tablas son de papel, porque son maneras de ordenar datos. La memoria y el disco tienen cuerpo, y el
papel está apoyado en ellos.

## De qué está hecho

| Pieza | Qué es en el dibujo | Material |
|---|---|---|
| `memoria` | Un módulo de memoria con sus chips. Sin luz, se apaga entero | `resina` y `oro` en los contactos |
| `disco` | La placa de una unidad de estado sólido, sin tapa | `resina`, `silicio` |
| `cache` | Un atril con tantos huecos como páginas caben | `carton` |
| `marco-3` | Una copia de la hoja 3 en su hueco. Si tiene cambios, lleva una esquina doblada. Mientras falte apuntarlos, el renglón nuevo está escrito a lápiz | `papel` |
| `pagina-3` | La hoja 3 en el disco. Rota, está rasgada por la mitad y las dos partes no casan | `papel` |
| `pagina-3-clave-20` | Un renglón: la clave a la izquierda y el número de versión a la derecha | `papel`, con `luz` mientras viaja |
| `registro` | Una tira continua que solo crece por la derecha | `papel` |
| `apunte-7` | Un trozo de la tira. Los que llevan una página entera son tan altos como ella | `papel` |
| `memtable` | Una bandeja con renglones sueltos, siempre en orden | `carton` |
| `nivel-1` | Un estante, con los huecos de las tablas que caben | `carton` |
| `tabla-12` | Un cuadernillo cosido, tan ancho como el tramo de claves que ocupa | `papel` y `hilo` |
| `filtro-12` | Una tira perforada en la tapa del cuadernillo, con un agujero por bit | `papel` |
| `sueltas` | Los cuadernillos sin estante, encima de la mesa | `papel` |
| `cuentas` | Tres tiras de papel milimetrado al margen, que crecen con cada paso | `papel` |
| `clientes` | Un taco de peticiones. La que ya tiene respuesta lleva un taladro | `papel` |

Una lápida es un renglón en negativo, con la clave tachada: se reconoce sin color.

## En qué orden se descompone y qué se dice

1. Se separan los dos pisos. «Arriba se borra cuando se va la luz. Abajo, no. Todo lo que hace un motor de
   almacenamiento sale de esa diferencia.»
2. Sale una hoja del disco con su copia de arriba, y se ponen una al lado de la otra. Los renglones que no coinciden
   se encienden. «El disco todavía tiene la versión de antes.»
3. Se desenrolla el registro. Cada apunte tira de un hilo hasta el renglón que cambió. Al llegar a uno de página
   entera se ve la hoja completa dentro de la tira. «Está aquí por si la otra se rompe.» Cada
   apunte lleva su número en la esquina, y cada hoja, el del último que tiene. Al rehacer se comparan los dos.
4. En el árbol, las hojas se levantan por alturas y los hilos quedan a la vista. Tocar una clave recorre su camino
   desde la raíz, y en cada ficha se enciende entre qué dos números cae.
5. En el LSM se abre un cuadernillo por la página en la que estaría la clave. Antes se prueba su filtro: la clave
   enciende sus agujeros, y si uno está sin perforar, el cuadernillo no se llega a abrir.
6. Una fusión se ve con las manos: los cuadernillos que entran se descosen, sus renglones se barajan en orden, los
   que ya no valen caen a la mesa y los demás se cosen en cuadernillos nuevos. Solo entonces cambia la lista de los
   que valen, y los viejos se retiran.

## Lo que se toca

- Escribir en una petición del taco y arrancarla: `pedir`, para guardar, leer o borrar una clave.
- Bajar el interruptor de la pared: `cortar-la-luz`. Si en ese momento una hoja está pasando de arriba abajo, se
  puede bajar cuando va por la mitad, y se rasga. Si no está pasando ninguna, el interruptor no tiene punto medio.
  Subirlo: `encender`.
- Empujar el atril o la bandeja hacia el disco: `poner-al-dia`. Empujar una sola hoja con la esquina doblada:
  `escribir-pagina`.
- La hoja de las reglas, en el margen, trae cinco. Tachar una con el lápiz la quita y empieza la historia de nuevo. De
  debajo asoma entonces una tira doblada, la historia que lo rompe: al tirar de ella se prueba a cortar la luz en cada
  paso. La de apuntar antes de escribir la página necesita dos cortes, y su tira es la escena `el-registro-va-delante`.
- Con teclado, las piezas se recorren en el orden de la lista de piezas y cada una ofrece sus acciones por su nombre.

## Medidas

Las del contrato: una página ancha deja unos 516 × 670 px, y al dibujo le tocan unos 400 px de alto. En un teléfono son
unos 310 × 480, y 360 para el dibujo.

Una página, un motor (516 × 400 px). Los dos pisos ocupan 456 px de ancho: 130 px de alto la memoria y 230 el disco.
Una hoja de cuatro renglones mide 68 × 52 px, y caben seis en fila y cuatro filas en el disco. Un cuadernillo mide lo que
su tramo de claves, sobre un eje común de 448 px, y 24 px de alto, en estantes de 34. El registro ocupa los 34 px de
abajo. Las tres cuentas van en una columna de 48 px, en el canto de fuera, con la misma escala para los dos motores.

Doble página, dos historias. Una por página, con los dos pisos a la misma altura, y las dos avanzan a la vez. Es como
se comparan el árbol y el LSM. El autor del capítulo tiene que pedir la doble página. Si no hay sitio, van en dos páginas
seguidas.

Teléfono (310 × 360 px). Los mismos dos pisos, de 100 y 190 px. Las hojas miden 56 × 44 px, y caben cinco en fila; las
que no se están usando se apilan por su rama. Los cuadernillos comparten un eje de 300 px. El registro se queda en 26 px
y las cuentas pasan a una franja de 36 al pie, una al lado de otra.

Las hojas de cuarenta renglones (`la-pagina-entera-por-un-byte` y `claves-en-orden`) se dibujan como una trama de
rayas de 1 px, y el renglón se lee al coger la hoja, que sale a 200 px. Todo lo que se toca tiene al menos 44 px de lado,
aunque la pieza sea menor.

Las escenas más cargadas son `claves-en-orden` y `las-tres-cuentas`, con algo más de 800 piezas. Casi todas son renglones
de hojas de cuarenta, que van en la trama y solo se dibujan uno a uno al coger la hoja. En `apuntar-ahora-ordenar-luego`
hay 23 páginas en el disco: las que no caben van apiladas por su rama, y al tocar el montón se abren en abanico.

## Quieto, impreso y sin color

Los `fotogramas` se imprimen con los dos pisos separados por la raya. Lo que solo está en memoria va con borde de
puntos, y lo que está en el disco, con borde seguido. La hoja rota se imprime rasgada. Con movimiento reducido, cada
hoja aparece en su sitio nuevo y deja medio segundo su contorno en el anterior.
