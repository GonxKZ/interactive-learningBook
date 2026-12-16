# Laboratorios e instrumentos

Esta guía es para quien construye una simulación del libro. Con ella se hace un instrumento en una tarde: el motor, las escenas y las pruebas. Cómo se dibuja se añadirá aquí con el banco, el componente que pone la simulación en la página.

El contrato está en `src/domain/laboratorios/nucleo/motor.ts`, y el porqué de cada decisión, en el ADR 0006. Un ejemplo completo y pequeño, con todas las piezas en su sitio, es la mesa de pruebas `src/application/laboratorio/_pruebas/cuenta.ts`: unos hilos que suman uno a una cuenta compartida.

## Las palabras

- Una **mesa** es una simulación completa: su ficha, su motor y sus escenas.
- Un **laboratorio** reúne una o varias mesas. `lab02` tiene una para la caché y otra para la coherencia, y cada una se usa en un capítulo distinto.
- Un **instrumento** es una sola mesa que vive dentro de un capítulo, con el mismo contrato.
- Una **escena** es una situación preparada para descubrir una cosa: una configuración, unas acciones de preparación, un horizonte y, a veces, una pregunta.
- La **partida** es el estado en el que el lector toma el control, después de la preparación. Es el paso 0.
- Una **pieza** es todo lo que se puede señalar. Contesta qué es, cuánto vale, de qué se compone y con qué se relaciona.

## Dónde va cada archivo

| Qué | Dónde | Qué exporta por defecto |
|---|---|---|
| Portada de un laboratorio | `src/domain/laboratorios/lab02/laboratorio.ts` | la portada, de tipo `Laboratorio` |
| Una mesa | `src/domain/laboratorios/lab02/cache/mesa.ts` | `registrar(mesa)` |
| Lo que comparten las mesas de un laboratorio | `src/domain/laboratorios/lab02/comun/` | nada: no es una mesa |
| Un instrumento | `src/domain/instrumentos/ins-semaforo/instrumento.ts` | `registrar(mesa)` |

Nadie mantiene una lista. El registro encuentra los archivos por su nombre y su carpeta, y comprueba que todo dice lo mismo: la carpeta `lab02/cache`, el `id` de la ficha y el del motor. La portada nombra sus mesas en el orden en que se presentan. Si algo no encaja, las pruebas y la construcción se detienen y dicen qué carpeta mirar y qué cambiar.

Una portada (los textos son de ejemplo):

```ts
import type { Laboratorio } from '#dominio/laboratorios/nucleo/motor.ts';

const portada: Laboratorio = {
  id: 'lab02',
  titulo: 'La memoria vista desde un núcleo',
  resumen: 'Qué pasa entre que un núcleo pide un dato y lo tiene.',
  mesas: ['cache', 'coherencia'],
};

export default portada;
```

Una mesa exporta por defecto lo que devuelve `registrar`, y además la mesa con sus tipos, que es lo que usan sus propias pruebas:

```ts
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';

export const mesaDeCache: Mesa<Configuracion, Estado, Accion, Suceso> = { ficha, motor, escenarios };

export default registrar(mesaDeCache);
```

## Un instrumento en una tarde

1. **La ficha.** Antes de programar, escribe qué reproduce el modelo (`representa`), qué deja fuera y por qué importa (`omite`) y de dónde sale (`fuentes`, con el identificador de la obra en el catálogo y el lugar exacto). Si no sabes qué poner en `omite`, todavía no conoces el modelo.
2. **Los tipos.** Configuración, estado, acción y suceso. Todo son datos planos (más abajo se explica qué significa).
3. **`reducir`**, que acepta cualquier acción en cualquier estado.
4. **`siguiente`**, **`alternativas`**, **`describir`** y **`narrar`**: qué pasaría si nadie toca nada, qué podría pasar, cómo se llama cada acción y cómo se cuenta cada suceso.
5. **Las piezas**: `piezas` da las de primer nivel y `examinar` cuenta cómo está cada una.
6. **Los invariantes**, con el nombre que les da la teoría.
7. **Las escenas**, con su comparación y su pregunta. La última se llama `libre` y deja cambiarlo todo.
8. **`instrumento.ts`** con `export default registrar(mesa)`.
9. **`pnpm pruebas pruebas/laboratorio`.** El arnés recorre las escenas y dice, regla por regla, lo que falta. Para pasar también las pruebas propias de la mesa, añade su carpeta: `pnpm pruebas pruebas/laboratorio src/domain/instrumentos/ins-semaforo`.
10. **Las acciones del lector**, en `motor.propiedades.ts`, con `probarAccionesDelLector`.
11. **El capítulo** la cita: `<Instrumento id="ins-semaforo" escena="dos-hilos" />`.

## El motor, función por función

Entre corchetes, la regla con la que el arnés señala cada fallo.

### Datos planos [dato-plano]

La configuración, el estado, las acciones y los sucesos son objetos literales, listas, textos, números, booleanos y `null`. Nada de `Map`, `Set`, `Date`, clases, funciones, símbolos, propiedades calculadas ni ciclos. Así el estado se compara, se guarda en un punto de control, se imprime y se copia con `structuredClone` sin perder nada. Si necesitas un instante, guarda un número; si necesitas un conjunto, una lista ordenada.

### `iniciar(configuracion)`

Construye el estado inicial. No lee el reloj ni `Math.random`: si el modelo necesita azar, la semilla va en la configuración y el generador en el estado. Se crea con `crearAzar(semilla)`, de `#dominio/azar/azar.ts`, y cada tirada devuelve el valor y el generador siguiente, que se guarda en el estado nuevo.

### `reducir(estado, accion)` [totalidad, determinismo, inmutabilidad, sucesos]

- **Total.** Cualquier acción en cualquier estado, también la que no procede. Entonces devuelve el mismo estado y un suceso que explica por qué, con palabras que ayuden a quien se ha equivocado.
- **Pura.** La misma entrada da siempre la misma salida. El arnés llama dos veces y compara.
- **No toca lo que recibe.** El arnés congela el estado y la acción antes de pasártelos: si escribes en ellos, salta. Para cambiar algo, crea un objeto nuevo con lo que cambia y comparte el resto (`{ ...estado, cuenta }`).
- **Cuenta lo que ha pasado.** `sucesos` nunca está vacío, y va en orden.
- **Pasos del tamaño de una idea.** Un paso hace una cosa que se puede contar en una frase. Si una operación real son siete movimientos, son siete pasos, y además puede existir la acción que los da de un golpe.
- **Rápida.** Menos de 1 ms en las escenas publicadas: el arnés la llama miles de veces y el lector la usa al deslizar la línea de tiempo.

### `siguiente(estado)` y `alternativas(estado)` [alternativas, determinismo]

`siguiente` es lo que haría la simulación si nadie interviene, y `null` cuando ya no queda nada por ocurrir. `alternativas` es todo lo que podría ocurrir cuando el orden no está decidido: qué hilo avanza, qué mensaje llega primero.

Si el motor tiene `alternativas`, mandan ellas: `siguiente` es siempre una de ellas, y es `null` justo cuando no queda ninguna. Las alternativas no se repiten. Las dos funciones dan lo mismo cada vez que se les pregunta.

### `describir(accion, estado)` [descripcion]

Qué hace una acción en ese estado, en pocas palabras, empezando en mayúscula y sin punto final: «El hilo 1 suma uno», «Llega el mensaje de B a C». Se escribe antes de aplicarla. La leen el selector de alternativas, la línea de tiempo, el lector de pantalla y el aviso de que se ha descartado un futuro.

### `narrar(suceso)` [narracion]

Una frase completa, con su punto, que se entiende sin mirar el dibujo. `piezas` nombra las que afecta el suceso; tienen que existir antes o después del paso. La narración no cambia de una vez a otra.

### `reloj` [reloj]

Solo si el tiempo del modelo no avanza al ritmo de los pasos: ciclos, nanosegundos, instrucciones. `momento(estado)` es un número que nunca retrocede de un paso al siguiente, y `describir(momento)` lo dice como se lee: «40 ns», «ciclo 12». Con reloj, dos historias se comparan en el mismo momento; sin él, en el mismo número de paso.

### `piezas(estado)` y `examinar(estado, id)` [anatomia, identidad]

`piezas` da las de primer nivel. `examinar` dice cómo está una pieza, o `null` si en ese estado no existe. El arnés recorre todas las piezas a partir de las de primer nivel y exige:

- Identificadores en minúsculas, con números, guiones y barras: `hilo-2/registro-a`.
- Que cada pieza de `piezas` y de `partes` se pueda examinar, y que `examinar` devuelva la pieza que se le ha pedido.
- Que cada parte diga que su padre es quien la contiene, y que las de primer nivel tengan `padre: null`.
- Que cada relación apunte a una pieza que existe, salvo las que van a otra lámina (`enLamina`), y que un `matiz` esté declarado en la ficha con el mismo verbo.
- Un nombre como rótulo («Hilo 2»), un valor y una explicación que sea una frase.

Una pieza conserva su identificador toda la vida. Si cambia de sitio, cambia su `padre`, nunca su `id`: si no, no se podría preguntar qué paso la dejó como está, ni verla moverse. Si en un paso desaparece una pieza y aparece otra con el mismo nombre, el arnés lo señala.

### `invariantes` [invariante]

Lo que dice la teoría que siempre se cumple, con su nombre en una frase: «un solo escritor o muchos lectores». Cada nombre es único en la mesa.

Una escena que quita una protección para enseñar qué pasa sin ella declara `exigible`, que dice en qué estados se exige. Donde no se exige, el invariante puede romperse y la mesa lo enseña roto. El arnés pide entonces que se rompa de verdad en algún estado de esa escena: si nunca se rompe, la escena promete algo que no ocurre.

## Las escenas [escenario, prediccion]

- `id`: nombre estable, único dentro de la mesa. Una vez publicado no cambia, porque los capítulos lo citan.
- `titulo`, como un rótulo, e `invitacion`: qué hacer y qué mirar en una o dos frases, sin dar la respuesta.
- `configuracion`: datos planos.
- `preparacion`: acciones que se aplican antes de ceder el control. El paso 0 es el estado que dejan.
- `horizonte`: cuántos pasos dura la historia como mucho, contados desde el paso 0. Acaba antes si no queda nada por ocurrir.
- `fotogramas`: los pasos que se imprimen en papel y se ven sin JavaScript. De menor a mayor, entre 0 y el horizonte, y el piloto automático tiene que llegar a todos.
- `comparar`: la misma escena con una sola cosa distinta, para ver las dos historias una al lado de la otra. Lleva el rótulo de cada historia, primero el de la escena (`['Con búfer', 'Sin búfer']`), la configuración de la otra y, si cambia, su preparación; si no se da, la otra se prepara igual. Las dos historias se alinean por el reloj del motor o, si no tiene, por el número de paso. Los fotogramas son pasos de la historia de la escena, y la otra se imprime a su lado.
- `prediccion`: la pregunta que se hace antes de revelar el resultado (más abajo).

Cada mesa tiene al menos una comparación A/B, con `comparar` o dentro del propio motor si compara más de dos cosas, y su última escena se llama `libre` y deja cambiarlo todo. El arnés exige la escena `libre` a las mesas de un laboratorio, no a los instrumentos.

## Las predicciones [prediccion]

La pregunta va entre «¿» y «?», tiene al menos dos opciones distintas e incluye el error que comete casi todo el mundo. La respuesta nunca se escribe a mano: `correcta` la calcula a partir de los finales y `explicacion` cuenta por qué ha salido así y de dónde viene el error. Cada final es un estado y si la historia ha terminado o el horizonte la ha cortado. `segun` dice qué finales se miran:

- `'esta-historia'`: el final de lo que ocurre si nadie interviene. «¿Cuántos fallos habrá?»
- `'todas-las-historias'`: los finales de todas las historias posibles, recorriendo las `alternativas` y juntando las que llegan al mismo estado en el mismo paso. «¿Pueden leer cero los dos hilos?» Se miran como mucho `MAXIMO_DE_ESTADOS` (10 000) estados, la misma cifra en el sitio y al construir (`src/application/laboratorio/limites.ts`). Un estado al que se puede llegar en pasos distintos se mira una vez por cada uno de esos pasos: dos hilos que giran esperando un cerrojo pasan por menos de diez estados distintos, y con un horizonte de 200 pasos se miran casi 1.400.
- `'las-dos-historias'`: los finales de las dos historias de `comparar`, primero el de la escena. «¿Cuál acaba antes?»

Una historia que llega al horizonte sin terminar está cortada, y no sirve para decir que algo no puede ocurrir. Si alguna lo está, la pregunta no tiene respuesta, salvo que declare `hastaElHorizonte: true`: entonces habla solo de los pasos que caben en el horizonte y el libro lo dice al lado de la pregunta («en los primeros doce pasos»). Si todas terminan, `hastaElHorizonte` sobra.

Ninguna búsqueda se fía del motor. En cada estado que mira comprueba que `siguiente` lleve a uno de los estados a los que llevan las `alternativas`, y que no proponga nada solo cuando no queda ninguna. También comprueba que dos estados con la misma clave sean de verdad iguales. Si algo de eso falla, la pregunta se queda sin respuesta y el motivo lo dice. La historia que ocurre sola tampoco pasa de `MAXIMO_DE_ESTADOS`, aunque el horizonte sea mayor.

El arnés contesta cada pregunta igual que el sitio, con `responderEscena`. Si no tiene respuesta, el defecto dice por qué: demasiados estados, una historia cortada, una opción que no existe, una comparación que falta o un motor que se contradice. Si la tiene, revisa la explicación como una frase.

## Citar una escena desde un capítulo

```mdx
<Laboratorio id="lab02" escena="cache/cuatro-recorridos" />
<Instrumento id="ins-semaforo" escena="dos-hilos" />
```

En un laboratorio, la forma completa `mesa/escena` vale siempre y es la que conviene escribir. El nombre solo, `escena="cuatro-recorridos"`, vale mientras ninguna otra mesa del laboratorio tenga una escena que se llame igual; si alguna la tiene, la construcción se detiene y da las formas completas entre las que elegir. Todas las mesas tienen una escena `libre`, así que esa se cita siempre con su mesa: `escena="cache/libre"`. Sin `escena`, se abre la primera escena de la primera mesa.

## Las pruebas

### Las que se hacen solas

`pruebas/laboratorio/mesas.propiedades.ts` pasa el arnés por cada mesa y cada instrumento que encuentra el registro. No hay que pedirlo. Para cada mesa:

1. Revisa la ficha y las escenas sin ejecutar nada.
2. Sigue al piloto automático de cada escena desde la preparación hasta el horizonte. Si la escena compara, hace lo mismo con la otra historia.
3. Recorre por anchura los estados de cada historia, unos 300 en detalle: en cada uno comprueba los datos planos, los invariantes y las piezas, y prueba todas las alternativas y, por turnos, acciones que han aparecido en otros momentos.
4. Contesta la pregunta de cada escena.
5. Prueba cien historias al azar que mezclan el piloto, las alternativas y esas acciones.
6. Comprueba que cada estado vuelve igual de `structuredClone`.

### Las acciones del lector

El arnés solo conoce las acciones que ha visto. Las que trae el lector, como escribir una dirección o cortar un cable, se prueban en las pruebas de la mesa con un generador de fast-check:

```ts
// src/domain/instrumentos/ins-semaforo/motor.propiedades.ts
import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelSemaforo } from './instrumento.ts';

probarAccionesDelLector(
  mesaDelSemaforo,
  fc.record({ hilo: fc.integer({ min: -1, max: 4 }), orden: fc.constantFrom('esperar', 'senalar') }),
);
```

Incluye acciones que no proceden (un hilo que no existe, un valor fuera de rango): `reducir` tiene que aceptarlas.

### Cómo se lee un fallo

```text
[narracion] escena «dos-hilos», paso 3: La narración del suceso 1 de «El hilo 2 suma uno» no tiene texto
```

Primero la regla, luego dónde (la ficha, una escena, la historia si la escena compara dos, un paso, la preparación o una distancia desde el paso 0) y luego qué pasa. De cada regla se cuentan tres defectos como mucho: el resto suele ser el mismo con otras palabras. Cuando falla una historia al azar, fast-check la reduce hasta la más corta que sigue fallando e imprime la semilla; `SEMILLA=<número> pnpm pruebas` la repite.

Para mirar más estados en una mesa grande, llama tú a `probarMesa(mesa, { estados: 1000, historias: 300 })` desde sus pruebas.
