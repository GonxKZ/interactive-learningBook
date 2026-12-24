# Cómo está dibujado `lab02/fuera-de-orden`

## La idea

Una carrera. Cada instrucción que está dentro tiene su renglón, en el orden del programa, y su tira se mueve de lado: entra por la izquierda, espera, trabaja y termina a la derecha. Cuando una se adelanta se la ve pasar a las de arriba. Pero solo se sale por arriba, de una en una, y una tira terminada debajo de otra que no lo está se queda a la derecha, esperando.

A la izquierda de cada renglón está el sitio que esa instrucción tiene guardado en el búfer. Es un hueco hasta que termina, y entonces se tapa. Los tapados de arriba son los que pueden salir.

## Qué es cada cosa

- **Los sitios** (`bufer`, `rob-7`) y las tiras (`inst-7`). La tira lleva su texto, y los registros del texto son las piezas que se tocan: `inst-7/destino`, `inst-7/a` e `inst-7/b`. Debajo de cada nombre va el registro físico que le ha tocado, calado si aún no tiene valor y relleno si lo tiene.
- **El hilo** que va por el margen une a la que espera con la que tiene que darle algo.
- **Las estaciones** (`estaciones`) y la entrada (`frente`). Arriba, cuántas esperan y cuántas entran. Lo que está lleno y no deja entrar a nadie se marca.
- **Los puertos** (`puerto-0`…). Una casilla por puerto con las que están trabajando dentro. Si no caben sus números, dice cuántas son. Uno que no admite otra dice hasta cuándo.
- **Los nombres** (`mapa-x-5`) y sus registros (`fis-x-32`). Cada nombre enseña todos los valores que tiene a la vez. El que leerá la siguiente va el primero, y detrás quedan los que se guardan por si hay que volver atrás.
- **La cola** (`cola-2`), **la caché** (`linea-80`) y **la memoria** (`mem-2000`), al pie. Una línea que trajo una instrucción tirada se queda, y lo dice.
- **La cinta** (`salida`). Un sello por cada una que ha salido. Las tiradas van tachadas. Cuando el programa acaba o se detiene ya no queda nadie en la lista, y el motivo se escribe ahí.

## Lo que se mueve

El valor que acaba de salir va de la que lo calculó a su registro físico y a todas las que lo esperaban. Un registro libre va a su nombre. Lo que escribe un almacenamiento va a la memoria cuando se retira, y no antes. En un salto de muchos ciclos no se dibuja ningún trayecto.

## Medidas

El dibujo mide siempre lo mismo mientras avanza la historia. La lista tiene sitio para todas las que caben en el búfer, o para las del programa si no vuelve atrás. Las que no caben en la página se alcanzan deslizando la lista. Por encima de 25 rem los registros y la memoria van a la derecha. No hay letra de menos de 11 px.

## Las cuentas

`geometria.ts` parte el texto, reparte los registros y traza los hilos, sin nada de pantalla, y tiene sus propias pruebas. `viajes.ts` dice qué dato va de dónde a dónde.
