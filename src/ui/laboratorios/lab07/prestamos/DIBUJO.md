# Cómo se dibuja la mesa de los préstamos

Es un **listado con cintas**. El programa va impreso en la página, como cualquier otro del libro, y cada préstamo es una cinta de papel que nace en su línea y baja por el margen hasta la última línea en la que hace falta. El lector ve en el margen lo mismo que calcula `rustc`: hasta dónde llega cada uno y dónde dos no caben juntos.

La mesa no dibuja la memoria. Lo que se comprueba aquí son líneas de código, así que el dibujo es el propio código.

## Qué es cada cosa

| Pieza | De qué está hecha | Qué le pasa |
|---|---|---|
| Programa | Tipografía de la página, con los números de línea que usa `rustc` | Se lee con un señalador de papel que baja línea a línea. Lo que está por debajo se imprime en tinta más clara |
| Préstamo para leer | Una cinta **calada**, de papel vegetal: deja ver lo que tiene debajo | Crece con el señalador. Varias pueden ir juntas, y se transparentan unas a otras |
| Préstamo exclusivo | Una cinta **maciza**, del ancho de todo su carril | Mientras dura, tapa. Otra cinta del mismo sitio no puede entrar en su carril |
| Préstamo reservado, el de `v.push(…)` | La cinta maciza, todavía de canto | Se pone de frente al entrar en la función. Hasta entonces se puede leer por delante |
| Carril | Una columna del margen por cada cosa prestada, con su nombre arriba | Dos campos de una estructura son dos carriles. `v[0]` y `v[1]` son el mismo |
| Último uso | El remate de la cinta, cortado recto en su línea | Al señalarlo se marca la palabra que la mantenía viva |
| Préstamo que pide la firma | La cinta no se corta: sale por el borde de abajo de la función | Tira de la firma, que es quien lo exige |
| Variable | La palabra donde se declara. La vida de la variable es una raya fina que baja hasta su llave | Si se muda, la raya se corta ahí y la palabra se queda en hueco, solo el contorno. Con un campo menos, la raya se parte |
| Vuelta de un bucle | La cinta sale por debajo del bucle y entra otra vez por arriba | Se ve cómo un préstamo de una vuelta choca con la siguiente |
| Error | La cinta y la línea que chocan quedan **montadas**, y el sello del código, `E0502`, en el margen | El sello sale en la línea que señala `rustc`. Si se descubre más abajo, como en E0597, una raya de puntos une las dos |

## El choque

Es la única parte que se mueve de golpe, y por eso tiene que entenderse sin leer nada:

| Código | Qué se ve |
|---|---|
| E0499, E0502 y E0503 | Alguien quiere entrar en un carril que ya ocupa una cinta. La que llega se queda doblada en la entrada, sin apoyarse |
| E0505 y E0506 | La raya de la variable se corta, o cambia, con una cinta pegada encima. La cinta se levanta por esa punta |
| E0597, E0515 y E0716 | Se cierra la llave y la raya acaba, y la cinta sigue bajando sin nada detrás. Es la que más se parece a lo que pasa de verdad |
| E0382 y E0381 | No hay cinta. La palabra que se usa está en hueco, y una raya de puntos sube hasta la línea donde se fue lo que tenía |
| E0106 y E0261 | La firma tiene un sitio en blanco, del tamaño de `'a`, donde falta escribir |

Los demás son de permisos, como cambiar una variable sin `mut`. No tienen dibujo propio: el sello y la palabra subrayada bastan.

## Lo que se toca

- Una línea se mueve cogiéndola por el número y subiéndola o bajándola. Las cintas se vuelven a cortar mientras se arrastra, antes de soltarla. Es lo mejor de la mesa: muchos errores se arreglan cambiando dos líneas de sitio, y se ve en el momento en que la cinta deja de llegar.
- Para escribir se toca la línea y se cambia. La respuesta llega al levantar la mano, con el código del error.
- Tirar del remate de una cinta enseña qué la sujeta: se destaca la variable que la lleva y su último uso.
- Las reglas de antes de 2018 son una pestaña en la llave de cierre, que baja todas las cintas hasta ella. En `nll-ultimo-uso` las dos historias son el mismo listado con las cintas cortadas en sitios distintos.
- Todo se hace también con botones: subir, bajar, quitar, cambiar. Quien use el teclado mueve la línea con las flechas.

Si la mesa no entiende una línea, la subraya y dice qué parte de Rust no conoce. No sale ningún sello, para que nadie lo confunda con un error del programa.

## Tinta y papel

En reposo es un listado impreso con un margen de rayas: calado de puntos para leer, relleno de trama para el exclusivo. Se distinguen sin color, y el color solo repite lo que ya dice la trama. Al tocarlo, las cintas se despegan de la página, cogen grosor y sombra, y se ve cuál está encima de cuál.

El montaje es una función del estado y usa los identificadores del motor: `linea-4`, `prestamo-1`, `variable-2`, `fallo-1`. Señalar un préstamo destaca su cinta, su carril y la palabra de la variable que lo lleva, porque el motor da esas relaciones.

## Medidas

**Página grande (516 × 400):**

- Renglón de 20 px con letra de 12, así que caben 20 renglones.
- El código ocupa 360 px, 50 caracteres. Tres líneas de `libre` no caben (la más larga tiene 69) y se doblan con sangría. Con sus 17 líneas hacen los 20 renglones justos. Es la escena más larga.
- El margen tiene 156 px. Cada carril mide 28 px, con 4 de separación: caben cuatro. Las escenas usan dos como mucho; con más de cuatro, los que no toca la línea actual se estrechan.
- Cinta de 20 px dentro del carril. Sello del error de 52 × 18 px, encima de la línea que señala.
- Con dos historias, una debajo de otra si las dos caben, y si no, una en cada página.

**Teléfono (310 × 360):**

- Renglón de 20 px con letra de 12. El código ocupa 226 px, 31 caracteres, y se dobla lo que no quepa.
- El margen baja a 84 px, con carriles de 24. Los nombres de los carriles salen al tocarlos.
- Para mover una línea, el asa es el número, con 44 px de alto al tacto aunque el renglón mida 20: la línea tocada se separa de las demás antes de moverla.
- Las dos historias se pasan como dos hojas, con el mismo renglón a la misma altura para que se vea qué ha cambiado.

## Sin movimiento, sin JavaScript y en papel

Con movimiento reducido, las cintas aparecen ya cortadas en cada línea leída. En papel sale el listado entero con todas sus cintas y el sello, que es como se dibuja la solución en una pizarra. La narración va al lado, línea a línea.

## Lo que hay que probar primero

1. Que se entienda, sin leer la leyenda, que una cinta maciza no deja entrar a nadie y una calada sí.
2. Que al mover una línea se vea acortarse la cinta mientras se arrastra. Si la comprobación tarda más que un fotograma, se dibuja la última respuesta y se corrige al soltar. En la máquina de trabajo, a 1,4 GHz, un programa de las escenas está muy por debajo de los 14 ms que cuesta uno de trece funciones.
3. Que en un teléfono se pueda mover una línea sin mover la página.
