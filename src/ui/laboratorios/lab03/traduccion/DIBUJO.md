# Cómo se dibuja `lab03/traduccion`

Diseño por escrito, según `DIRECCION.md`: es una lámina de un libro, y lo que no tiene cuerpo se hace de papel. Cada sólido lleva el identificador de una pieza que ya existe en el motor.

## La idea

**La dirección es una tira de papel perforada, y cada tabla, un cuaderno estrecho de 512 líneas.** La tira tiene 64 casillas: agujero es uno, papel entero es cero. Al empezar un recorrido se corta por los bits 47, 38, 29, 20 y 11, y salen cuatro tiras de nueve casillas y una de doce. Cada tira de nueve se mete en su cuaderno, el cuaderno se abre por esa línea y de la línea sale un hilo hasta el cuaderno siguiente. El último hilo llega a una hoja de la pila de marcos, y la tira de doce se apoya en ella y señala el byte. Esa tira es la única que nunca se cambia por nada: se ve viajar entera de la dirección virtual a la física.

Lo que se queda en la memoria: nueve, nueve, nueve, nueve y doce no es una fórmula, son cinco trozos de papel con sus tamaños.

Los datos son lo único con luz. La luz entra por la tira, pasa de cuaderno en cuaderno por el hilo y acaba en la hoja. Se puede seguir con el dedo.

## Qué hay en la lámina

| Pieza | De qué está hecha |
|---|---|
| `direccion`, `direccion/indice-0`…, `direccion/desplazamiento`, `direccion/altos` | Tira de papel con 64 casillas de 8 × 12 px. Los bits que sobran están plegados hacia atrás, y se despliegan al tocarlos. |
| `nucleo-0/registro` | Una chincheta de la que cuelga el hilo del primer cuaderno. Cambiar de proceso es llevar el hilo a otro cuaderno. |
| `tabla-1000` | Cuaderno cerrado de 512 líneas, con su grosor real: 512 rayas en el canto. Se abre por la línea que se busca. |
| `tabla-1000/linea-254` | Renglón con 64 casillas, igual que la tira: el número del marco en el centro y los permisos en los extremos. |
| `…/bit-rw`, `…/bit-us`, `…/bit-a`… | Cada casilla es una pestañita: levantada es uno. El procesador levanta la de acceso al pasar. |
| `nucleo-0/tlb-1`, `/tlb-2` | La chuleta: una tarjeta con cuatro huecos y otra con ocho. Cada traducción es una tirita con la página a la izquierda y el marco a la derecha. |
| `nucleo-0/niveles` | Señaladores que asoman de los cuadernos por los que ya se ha pasado. |
| `ram/marco-abc` | Hoja de la pila de marcos. Los números que faltan entre dos hojas son el grosor de la pila. |
| `nucleo-1/avisos` | Una nota doblada que va de un núcleo a otro. |
| `cuentas` | Palitos a lápiz al pie de la lámina: uno por línea de tablas leída y uno relleno por dato. |

Los permisos se ven sin leerlos: el hilo pasa por un ojal en cada cuaderno, y un ojal cerrado lo para. Por eso «basta con que una tabla lo prohíba» se entiende mirando dónde se ha quedado la luz.

## Cómo se descompone

Al tocar la lámina se levanta en este orden, y cada pieza trae su texto (la `explicacion` de `examinar`):

1. La tira se corta y sus cinco trozos se separan.
2. Los cuadernos se escalonan de izquierda a derecha, cada uno a la altura de su trozo.
3. Se abre el primero y sale el renglón. Tocarlo otra vez separa sus casillas, cada una con lo que dice y lo que pasaría si valiera lo contrario.
4. El hilo baja al siguiente.
5. La pila de marcos se abre como una baraja por la hoja que toca.

## Qué se toca

- Una casilla de la tira: `cambiar-bit`. El trozo entero se mueve hasta el renglón nuevo y el hilo cambia de sitio.
- La tira entera: se escribe otra dirección encima, a lápiz (`escribir-direccion`).
- Una casilla de un renglón: `cambiar-bit-de-linea`. La chuleta no se mueve, y esa es la gracia: si la página estaba apuntada, sigue yendo al sitio viejo.
- El hilo de la chincheta: se engancha en el cuaderno de otro proceso (`cambiar-de-proceso`).
- Una hoja de la pila: se la quitas al proceso (`quitar`).
- La chuleta: tirarla es `vaciar`.
- La nota doblada de un núcleo: abrirla es `atender-aviso`.

## Escena a escena

- `la-chuleta` y `una-pagina-de-mas`: los cuadernos se quedan al fondo y la chuleta pasa delante. Se ve qué tirita se cae.
- `paginas-grandes`: el hilo del tercer cuaderno salta por encima del cuarto, que no existe, y cae en un taco de 512 hojas grapadas. El trozo de nueve que sobra se pega al de doce: son los 21 bits del desplazamiento.
- `dos-procesos-la-misma-direccion`: la misma tira, dos juegos de cuadernos, dos hojas.
- `compartir-un-marco`: dos hilos que llegan a la misma hoja.
- `avisar-a-los-demas`: dos núcleos, cada uno con su chuleta. Sin aviso, la luz del segundo sale de su chuleta y cae en una hoja que ya tiene el nombre de B.
- `cinco-niveles`: un cuaderno más delante y un trozo más en la tira.
- `sv39-de-xv6`: tres cuadernos. `dos-raices-en-aarch64`: dos chinchetas, y los bits de arriba dicen de cuál se cuelga el hilo.

## Medidas

**1.440 px**, doble página con 1.120 px útiles. La tira cruza las dos páginas arriba: 64 casillas de 14 px, 896 px, con 6 px entre trozos. Debajo, cuatro cuadernos de 176 × 260 px (cinco de 148) en la mitad alta y la pila de marcos, de 200 px, a la derecha. La chuleta, de 224 px, ocupa el margen izquierdo, junto a la chincheta. Los rótulos van al margen de su pieza. En las comparaciones, cada historia ocupa una página: tira de 7 px por casilla y cuadernos de 104 px.

**320 px**, una página con 288 px útiles. La tira se parte en cinco renglones, uno por trozo, con casillas de 24 × 28 px en los de nueve (216 px) y en el de doce (288 px); tocar una casilla abre su renglón a 44 px. Los cuadernos van apilados como fichas de archivador, con 32 px de solapa a la vista y el que toca abierto a 288 × 168 px. La chuleta se despliega desde el borde izquierdo. Las comparaciones ocupan dos páginas seguidas.

## En reposo, en papel y sin ver

En reposo es un grabado: los cuadernos abiertos por su línea, el hilo entero y los cinco trozos con su número. Impreso ya cuenta el recorrido completo. En blanco y negro bastan el agujero, el ojal cerrado y el hilo. Con teclado, las flechas izquierda y derecha recorren la tira, arriba y abajo pasan de cuaderno en cuaderno, y el espacio cambia un bit. Con movimiento reducido cada cosa aparece ya en su sitio. Quien no lo ve recibe los textos de `pruebas/lab03/traduccion/relatos/`.

El estado con más piezas es `libre`: unas 15 tablas, 20 líneas y 130 bits. Los cuadernos cerrados son un solo sólido con sus 512 rayas en copias, y los bits de una línea solo se crean al abrirla.
