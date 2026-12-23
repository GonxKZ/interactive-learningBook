# Cómo se dibuja `lab03/fallos`

Es una lámina de papel que cabe en la página del libro. A un lado, las hojas de los procesos; al otro, la memoria y el disco. Abajo, las cuentas.

## La idea

**Un proceso es una hoja con ventanas.** Mientras nadie usa una página, su ventana es un contorno de puntos y detrás no hay nada, aunque la dirección ya sea suya. La primera vez que el programa la usa, el sistema operativo la recorta y se ve lo que hay debajo: el número de un marco. Si en dos hojas se ve el mismo número, las dos miran el mismo marco.

- **Reservar** solo gasta lápiz: aparecen ventanas de puntos y la memoria se queda igual.
- **La página de ceros** es un pliego en blanco que no está en la cuenta de los marcos. Todas las ventanas que dan a él ponen «cero».
- **Sin permiso para escribir**, la ventana lleva un papel vegetal a rayas: se ve lo que hay debajo, pero escribir obliga a llamar al sistema operativo.
- **`fork`** pone al lado otra hoja con las mismas ventanas y los mismos números, y vegetal en las dos.
- **Copiar al escribir** cambia un solo número, el de quien ha escrito.
- **Una dirección de nadie** está fuera de las ventanas. La hoja del proceso queda rasgada y con el nombre de la señal.

## Qué hay en la lámina

| Pieza | Cómo se ve |
|---|---|
| `proceso-a` | La letra y lo que tiene en la memoria. Si lo comparte, también lo que le toca pagar. Terminado, la señal. |
| `proceso-a/datos` | El nombre de la región, de qué archivo es, si se comparte y si solo se puede leer. |
| `proceso-a/datos/pagina-1` | La ventana: de puntos, con el número de su marco, con vegetal o con «cero». |
| `fallo` | Lo que le queda al sistema operativo: mirar la región, conseguir el marco, apuntarlo en la tabla y repetir la instrucción. |
| `ram`, `ram/marco-3` | Los marcos. Uno ocupado mide el doble que uno libre: lleva lo que guarda y la letra de quienes lo usan. Con doble raya, si es de un archivo; con el canto rayado, si el disco aún no lo sabe. |
| `ram/ceros` | El pliego en blanco y cuántas páginas dan a él. |
| `archivo-notas-txt/pagina-0` | Una página del disco. De trazo continuo y con el número del marco, si también está en la memoria; tachada, si allí hay algo más nuevo. |
| `cuentas` | Tres tiras a la misma escala: lo reservado, a puntos; lo comprometido, a rayas; lo residente, lleno. Y los fallos. |

El sitio de lo que va a haber está desde el principio: se sigue el guion hasta el final y se guarda lo que ocupará cada cosa. Así ningún paso mueve lo demás.

## Qué se toca

Todo abre su nota. En `libre` y en `rss-frente-a-pss`, tocar una ventana hace que el programa la lea. Con los botones se escribe, se devuelve una página, se termina un proceso y se crean hasta dos hijos de A, que tienen su hoja guardada desde el principio. Antes de empezar se eligen los marcos, qué reservas se aceptan y cómo funciona `fork`.

## Según el sitio

- **Desde 26 rem**: dos columnas.
- **Menos**: una sola. Con tres o cuatro procesos, sus hojas van de dos en dos.
- **Hasta 13 rem** (letra al 200 % en un teléfono): todo en una columna, con los marcos de cuatro en cuatro.

De una región o un archivo de más de 64 páginas se dibujan solo las que se usan, y al lado del nombre se dice cuántas son. Si no cabe a lo alto, se recorre por dentro. En papel sale entera.
