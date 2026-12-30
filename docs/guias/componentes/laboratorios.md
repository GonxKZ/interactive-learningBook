# Laboratorios e instrumentos

Esta guía es para quien construye una simulación del libro. Con ella se hace un instrumento en una tarde: el motor, las escenas y las pruebas. Quien no haya hecho ninguno puede leer antes [cómo se hizo el primero](instrumentos.md). Lo que hace falta para dibujarlo está explicado en `src/ui/laboratorio/vista.ts`, y hay un dibujo entero en `src/ui/laboratorio/_muestra/ins-muestra/`.

Si es tu primera mesa, empieza por el final: ahí hay una [entera](#un-instrumento-mínimo-entero), con su cerrojo, sus dos historias y su pregunta. Cópiala y cámbiala.

El contrato está en `src/domain/laboratorios/nucleo/motor.ts`, las búsquedas en `src/domain/laboratorios/nucleo/historias.ts`, los identificadores y `Cita` en `src/domain/compartido/identificadores.ts`, `FichaDePieza` en `src/domain/anatomia/anatomia.ts`, los dieciséis verbos de relación en `src/domain/anatomia/relacion.ts` y el porqué de cada decisión en el ADR 0006. Hay otra mesa pequeña en `src/application/laboratorio/_pruebas/cuenta.ts`.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../diagramas/un-simulador-oscuro.svg">
  <img src="../../diagramas/un-simulador.svg" alt="Un simulador por dentro. Alguien elige una acción, o la elige el piloto automático. El motor la aplica al estado y da un estado nuevo y lo que ha pasado. El dibujo enseña ese estado. Todos los estados quedan en una historia por la que se avanza y se retrocede; actuar desde un paso anterior cambia lo que viene después." width="838">
</picture>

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
| Un instrumento | `src/domain/instrumentos/<ins-nombre>/instrumento.ts` | `registrar(mesa)` |

Nadie mantiene una lista. El registro encuentra los archivos por su nombre y su carpeta, y comprueba que todo dice lo mismo: la carpeta `lab02/cache` (o `ins-turno`), el `id` de la ficha y el del motor. Los identificadores siguen `labNN/<mesa>` para mesas e `ins-<nombre>` para instrumentos (`src/domain/compartido/identificadores.ts`). La portada nombra sus mesas en el orden en que se presentan. Si algo no encaja, las pruebas y la construcción se detienen y dicen qué carpeta mirar y qué cambiar.

Una portada (los textos son de ejemplo):

```ts
import type { Laboratorio } from '#dominio/laboratorios/nucleo/motor.ts';

const portada: Laboratorio = {
  id: 'lab02',
  titulo: 'La memoria vista desde un núcleo',
  resumen: 'Qué pasa entre que un núcleo pide un dato y lo tiene.',
  mesas: ['cache', 'coherencia'],
  previstas: ['orden'],
};

export default portada;
```

En `previstas` van las mesas que faltan por hacer. Un capítulo ya puede citar sus escenas, y la comprobación del contenido las da por pendientes. Al entregar una mesa se pasa su nombre a `mesas`: si se queda en `previstas`, la comprobación falla y lo dice. Una escena de una mesa que no está en ninguna de las dos listas es un error.

Una mesa exporta por defecto lo que devuelve `registrar`, y además la mesa con sus tipos, que es lo que usan sus propias pruebas:

```ts
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';

export const mesaDeCache: Mesa<Configuracion, Estado, Accion, Suceso> = { ficha, motor, escenarios };

export default registrar(mesaDeCache);
```

## Un instrumento en una tarde

1. **La ficha.** Antes de programar, escribe qué reproduce el modelo (`representa`), qué deja fuera y por qué importa (`omite`) y de dónde sale (`fuentes`: cada entrada es una `Cita` con `{ recurso, lugar }`). El `recurso` es el identificador de una obra del catálogo, y el arnés comprueba que existe. Se busca con `rg '"id":"[^"]*ostep[^"]*"' -o datos/instantanea/obras.jsonl`. El `lugar` lo compruebas tú: abre la obra y mira que diga lo que le atribuyes. Si no sabes qué poner en `omite`, todavía no conoces el modelo.
2. **Los tipos.** Configuración, estado, acción y suceso. Todo son datos planos (más abajo se explica qué significa).
3. **`reducir`**, que acepta cualquier acción en cualquier estado.
4. **`siguiente`**, **`alternativas`**, **`describir`** y **`narrar`**: qué pasaría si nadie toca nada, qué podría pasar, cómo se llama cada acción y cómo se cuenta cada suceso.
5. **Las piezas**: `piezas` da las de primer nivel y `examinar` cuenta cómo está cada una.
6. **Los invariantes**, al menos uno, con el nombre que les da la teoría.
7. **Las escenas**, con su comparación y su pregunta. En un laboratorio, la última se llama `libre` y deja cambiarlo todo.
8. **`instrumento.ts`** con `export default registrar(mesa)`.
9. **`pnpm pruebas pruebas/laboratorio`.** El arnés recorre las escenas y dice, regla por regla, lo que falta. Para pasar también las pruebas propias de la mesa, añade su carpeta: `pnpm pruebas pruebas/laboratorio src/domain/instrumentos/ins-turno`.
10. **Las acciones del lector**, en `motor.propiedades.ts`, con `probarAccionesDelLector`.
11. **El capítulo** la cita: `<Instrumento id="ins-turno" escena="con-y-sin-cerrojo" />`.

## El dibujo, con las piezas que ya hay

Lo caro de un dibujo es que quepa: en media página, en un teléfono, con la letra al doble y en papel, sin cambiar de alto de un paso a otro. Casi todos los simuladores enseñan las mismas pocas cosas, y esas ya están hechas en `src/ui/instrumentos/formas`. Se ajustan solas al ancho que les dejes y cumplen las reglas de más abajo.

| Pieza | Para qué | Lo que hay que decirle |
|---|---|---|
| `Dibujo`, `Cede`, `Zonas`, `Zona`, `Frase` | Repartir la página | `Dibujo` lleva todo y sigue lo que se está tocando. Lo que va en `Cede` se encoge y se desliza si no cabe. `Zonas` pone una cosa al lado de otra cuando hay ancho. |
| `Celdas` | Un array, unos registros, una línea de caché, unos bits | Las letras que caben en cada casilla y cuántas van por fila. Si no caben todas, parte por la mitad y luego por la cuarta parte. Lleva señales debajo: `i`, `medio`, `fin`. |
| `Listado` | Un programa y el renglón por el que va | El renglón actual, contando desde cero. |
| `Valores` | Variables y cuentas, cada nombre con su valor | Las letras del nombre y del valor más largos. |
| `Pila` | Marcos, colas, lo que se va amontonando | Cuántos llega a haber: se les guarda el sitio. |
| `Arbol` | Cualquier árbol, con texto en las ramas | Las letras de cada nodo. Va de pie, y si no cabe a lo ancho se tumba, como el índice de un libro. |
| `Carriles` | Qué hace cada hilo en cada momento | Lo que mide el eje. Si hay que llevarlo atrás con el dedo, usa `linea-de-tiempo/Rollo.tsx`. |
| `Barras` | Comparar cantidades | La barra más larga de toda la historia. |
| `Grafo` | Nodos sueltos y lo que los une | El sitio de cada nodo, de 0 a 1. Ninguno se sale. |
| `Grafica` | Curvas con sus ejes y el punto que se mira | Los dos ejes, con su unidad, y si multiplican en vez de sumar. |

A cada cosa se le dice cómo está con `marca`: `activa` es lo que se toca en este paso; `usada`, lo que entra en juego; `apagada`, lo que ya no cuenta; `vacia`, un hueco; `mal`, algo que se incumple. Cada una cambia la tinta y también el borde o la trama, así que se distinguen sin color.

La hoja de la vista empieza por `@import '../formas/formas.css';` y añade solo lo suyo. Hay un ejemplo con todas en `src/ui/laboratorio/_muestra/ins-formas`.

```tsx
function Vista({ estado, paso, pieza }: PropsDeVista<typeof mesa>) {
  return (
    <Dibujo paso={paso}>
      <Celdas
        celdas={estado.lista.map((numero, lugar) => ({
          id: `lista/${lugar}`,
          texto: String(numero),
          marca: lugar === estado.mira ? 'activa' : undefined,
        }))}
        cifras={2}
        senales={[{ id: 'desde', texto: 'desde', en: estado.desde }]}
        pieza={pieza}
      />
      <Cede>
        <Listado renglones={RENGLONES} actual={estado.renglon} pieza={pieza} />
      </Cede>
    </Dibujo>
  );
}
```

Son el andamio, y el dibujo lo pones tú. Si la idea tiene una figura propia (una balanza, un reloj, un cable con ruido, una mesa de puertas), dibújala, y deja las piezas comunes para lo que la rodea. Un simulador hecho solo de casillas y letreros se entiende, y no se recuerda.

## Forma de los tipos principales

Resumen de campos obligatorios y opcionales del contrato (`motor.ts`, `anatomia.ts`, `relacion.ts` e `identificadores.ts`):

- **`FichaDeMesa`**: `id` (`IdMotor`), `titulo`, `resumen`, `representa` (lista no vacía de frases), `omite` (lista no vacía de frases), `fuentes` (lista no vacía de `{ recurso: IdRecurso; lugar: string }`), `matices?` (`{ id, verbo, directa, inversa, ingles?, queSignifica }`).
- **`Narracion`**: `texto` (frase completa), `categoria?` (`CategoriaEpistemica`), `piezas?` (`readonly IdPieza[]`).
- **`Invariante<Estado>`**: `nombre` (sin punto final), `seCumple: (estado) => boolean`, `exigible?: (estado) => boolean`.
- **`PiezaViva`** (amplía `FichaDePieza`): obligatorios `id`, `padre` (`IdPieza | null`), `nombre`, `valor`, `explicacion`, `partes`, `relaciones`; opcionales heredados de `FichaDePieza` (`src/domain/anatomia/anatomia.ts`): `ingles`, `categoria`, `cifras` (`{ nombre, valor, categoria, matiz?, cita? }`), `termino`, `capitulo`, `hito`, `abre`, `cita`.
- **`RelacionViva`**: `tipo`, `hacia`, `explicacion`, y opcionales `enLamina`, `matiz`, `categoria`, `cita`. El campo `tipo` admite solo estos dieciséis verbos cerrados (`src/domain/anatomia/relacion.ts`): `alimenta`, `controla`, `traduce`, `apunta`, `posee`, `describe`, `protege`, `espera`, `invalida`, `copia`, `transforma`, `precede`, `necesita`, `compite`, `acuerda`, `equivale`.
- **`Comparacion<Configuracion, Accion>`**: `rotulos: readonly [string, string]` (primero el de la escena), `configuracion`, `preparacion?`.
- **`Prediccion<Estado>`**: discriminada por `segun`:
  - `'esta-historia'`: `correcta` y `explicacion` reciben `readonly [Final<Estado>]`;
  - `'las-dos-historias'`: reciben `readonly [Final<Estado>, Final<Estado>]` (segundo final garantizado);
  - `'todas-las-historias'`: reciben `Finales<Estado>` (`readonly [Final<Estado>, ...Final<Estado>[]]`).
  En las tres, `correcta` devuelve el índice de la opción correcta dentro de `opciones` (contando desde cero).

## El motor, función por función

Entre corchetes, la regla con la que el arnés señala cada fallo.

### Datos planos [dato-plano]

La configuración, el estado, las acciones y los sucesos son objetos literales, listas, textos, números, booleanos y `null`. Nada de `Map`, `Set`, `Date`, clases, funciones, símbolos, propiedades calculadas ni ciclos. Así el estado se compara, se guarda en un punto de control, se imprime y se copia con `structuredClone` sin perder nada. Si necesitas un instante, guarda un número; si necesitas un conjunto, una lista ordenada.

### `iniciar(configuracion)` [totalidad, determinismo, inmutabilidad]

Construye el estado inicial sin modificar `configuracion`. No lee el reloj ni `Math.random`: el arnés llama dos veces con la misma configuración y exige el mismo resultado. Si el modelo necesita azar, la semilla va en la configuración y el generador en el estado. Se crea con `crearAzar(semilla)`, de `#dominio/azar/azar.ts`, y cada tirada devuelve el valor y el generador siguiente, que se guarda en el estado nuevo.

### `reducir(estado, accion)` [totalidad, determinismo, inmutabilidad, sucesos]

- **Total.** Cualquier acción en cualquier estado, también la que no procede. Entonces devuelve el mismo estado y un suceso que explica por qué, con palabras que ayuden a quien se ha equivocado.
- **Pura.** La misma entrada da siempre la misma salida. El arnés llama dos veces y compara estado y sucesos.
- **No toca lo que recibe.** El arnés congela el estado y la acción antes de pasártelos y comprueba además cambios silenciosos sobre copias sin congelar. Para cambiar algo, crea un objeto nuevo con lo que cambia y comparte el resto (`{ ...estado, cuenta }`).
- **Cuenta lo que ha pasado.** `sucesos` nunca está vacío, y va en orden.
- **Pasos del tamaño de una idea.** Un paso hace una cosa que se puede contar en una frase. Si una operación real son siete movimientos, son siete pasos, y además puede existir la acción que los da de un golpe.
- **Objetivo de rendimiento (recomendación).** Conviene que cada paso tarde menos de 1 ms en las escenas publicadas, porque el arnés llama a `reducir` miles de veces y el lector desliza la línea de tiempo. El arnés no mide tiempos con reloj (los tests comparten CPU y corren bajo Stryker); si quieres medirlo, hazlo aparte con `flock /tmp/estratos-cpu.lock`.

### `siguiente(estado)` y `alternativas(estado)` [alternativas, determinismo]

`siguiente` es lo que haría la simulación si nadie interviene, y `null` cuando ya no queda nada por ocurrir. `alternativas` es todo lo que podría ocurrir cuando el orden no está decidido: qué hilo avanza, qué mensaje llega primero.

Si el motor tiene `alternativas`, mandan ellas: `siguiente` es siempre una de ellas, y es `null` justo cuando no queda ninguna. Las alternativas no se repiten. Dos distintas pueden llevar al mismo estado: quitar cualquiera de dos copias iguales deja una copia, y las dos se pueden elegir. `siguiente` no puede proponer una acción que deje el estado igual: como el motor es determinista, el piloto la repetiría hasta el horizonte. Ambas funciones dan siempre lo mismo para el mismo estado.

### `describir(accion, estado)` [descripcion, determinismo]

Qué hace una acción en ese estado, en pocas palabras, empezando en mayúscula y sin punto final: «El hilo 1 suma uno», «Llega el mensaje de B a C». Se escribe antes de aplicarla. La leen el selector de alternativas, la línea de tiempo, el lector de pantalla y el aviso de que se ha descartado un futuro. Da siempre lo mismo para la misma entrada, y dos alternativas distintas de un mismo estado deben tener descripciones distintas para que el lector sepa cuál elige.

### `narrar(suceso)` [narracion, determinismo]

Una frase completa, con su punto, que se entiende sin mirar el dibujo. `piezas` nombra las que afecta el suceso; tienen que existir antes o después del paso. Si un paso cambia piezas (`haCambiado`) y sus narraciones rellenan `piezas`, el arnés señala cuando queda una pieza cambiada sin citar mientras se cita otra que no cambió. La narración no cambia de una vez a otra. La lámina guarda desde el principio el sitio del paso que más texto lleva, para que nada se mueva al avanzar. Si uno solo se alarga mucho más que los otros, todos tendrán un hueco debajo.

Los textos que genera un motor (`narrar`, `describir`, `examinar`, `reloj.describir`, `explicacion`) pasan por `faltasDeTexto`, que también señala `undefined`, `NaN`, `Infinity` y `[object Object]` fuera del código. Si necesitas nombrar `NaN` en un laboratorio de coma flotante, escríbelo como código (`` `NaN` ``) y usa `+∞` o `−∞` para los infinitos.

### `reloj` [reloj, determinismo]

Solo si el tiempo del modelo no avanza al ritmo de los pasos: ciclos, nanosegundos, instrucciones. `momento(estado)` es un número finito determinista que nunca retrocede de un paso al siguiente, y `describir(momento)` es determinista y lo dice como se lee: «40 ns», «ciclo 12». Con reloj, dos historias se comparan en el mismo momento; sin él, en el mismo número de paso.

### `piezas(estado)` y `examinar(estado, id)` [anatomia, identidad, determinismo]

`piezas` da las de primer nivel y `examinar` dice cómo está una pieza, o `null` si en ese estado no existe. Ambas funciones son deterministas (también el orden de `piezas`). El arnés recorre todas las piezas a partir de las de primer nivel y exige:

- Identificadores en minúsculas, con números, guiones y barras: `hilo-2/registro-a`.
- Que cada pieza de `piezas` y de `partes` se pueda examinar, y que `examinar` devuelva la pieza que se le ha pedido.
- Que cada parte diga que su padre es quien la contiene, y que las de primer nivel tengan `padre: null`.
- Que cada relación apunte a una pieza que existe, salvo las que van a otra lámina (`enLamina`), y que un `matiz` esté declarado en la ficha con el mismo verbo.
- Un nombre como rótulo («Hilo 2»), un valor y una explicación que sea una frase.

Una pieza conserva su identificador toda la vida. Si cambia de sitio, cambia su `padre`, nunca su `id`: si no, no se podría preguntar qué paso la dejó como está, ni verla moverse. Si en un paso desaparece una pieza y aparece otra con el mismo `nombre`, el arnés lo señala; con piezas pasajeras que se crean y mueren a menudo (como mensajes en red), dales nombres que las distingan («Latido #3 a S2»).

### `invariantes` [invariante, determinismo]

Lo que dice la teoría que siempre se cumple, con su nombre en una frase sin punto final: «un solo escritor o muchos lectores». Cada mesa declara al menos un invariante, con nombres únicos, funciones deterministas (`seCumple` y `exigible`) que lean el estado y algún invariante capaz de notar un estado estropeado.

Una escena que quita una protección para enseñar qué pasa sin ella declara `exigible`, que dice en qué estados se exige. Donde no se exige, el invariante puede romperse y la mesa lo enseña roto. El arnés pide entonces que se rompa de verdad en algún estado de esa escena: si nunca se rompe, la escena promete algo que no ocurre.

## Las escenas [escenario, prediccion]

- `id`: nombre estable, único dentro de la mesa. Una vez publicado no cambia, porque los capítulos lo citan.
- `titulo`, como un rótulo, e `invitacion`: qué hacer y qué mirar en una o dos frases, sin dar la respuesta.
- `configuracion`: datos planos.
- `preparacion`: acciones que se aplican antes de ceder el control. El paso 0 es el estado que dejan. Cada paso de `preparacion` (y de `comparar.preparacion`) debe cambiar el estado: si alguno no procede, el arnés lo señala.
- `horizonte`: cuántos pasos dura la historia como mucho, contados desde el paso 0. Acaba antes si no queda nada por ocurrir.
- `fotogramas`: los pasos que se imprimen en papel y se ven sin JavaScript. De menor a mayor, entre 0 y el horizonte, y el piloto automático tiene que llegar a todos.
- `comparar`: la misma escena con una sola cosa distinta, para ver las dos historias una al lado de la otra. Lleva el rótulo de cada historia, primero el de la escena (`['Con búfer', 'Sin búfer']`), la configuración de la otra y, si cambia, su preparación; si no se da, la otra se prepara igual. El arnés comprueba que las dos historias del piloto no sean iguales paso a paso. Las dos historias se alinean por el reloj del motor o, si no tiene, por el número de paso. Los fotogramas son pasos de la historia de la escena, y la otra se imprime a su lado.
- `prediccion`: la pregunta que se hace antes de revelar el resultado (más abajo).

Conviene que cada mesa tenga al menos una comparación A/B, con `comparar` o dentro del propio motor si compara más de dos variantes (esto último es pauta de diseño, no una regla automática del arnés). La última escena de una mesa de laboratorio se llama `libre` y deja cambiarlo todo; el arnés exige `libre` a las mesas de laboratorio, no a los instrumentos.

Lo que el lector elige antes de empezar es configuración, y cambiarla empieza una historia nueva desde el paso 0. Lo que pasa con la máquina en marcha es una acción. Vale para todas las escenas y sobre todo para `libre`, que deja cambiarlo todo (ADR 0006).

## Las predicciones y la búsqueda de caminos [prediccion]

La pregunta va entre «¿» y «?», tiene al menos dos opciones distintas e incluye el error que comete casi todo el mundo. Las predicciones son de una sola opción y se hacen desde la partida (paso 0): si quieres preguntar «¿cuáles de estos finales pueden salir?», divídelo en preguntas de sí o no; si la pregunta va a mitad de una ejecución, crea otra escena con su `preparacion`.

La respuesta nunca se escribe a mano: `correcta` la calcula a partir de los finales y `explicacion` cuenta por qué ha salido así y de dónde viene el error. El arnés pasa los finales envueltos en un `Proxy` y señala si `correcta` o `explicacion` no lee su argumento. Cada final es un estado y si la historia ha terminado o el horizonte la ha cortado. `segun` dice qué finales se miran:

- `'esta-historia'`: el final de lo que ocurre si nadie interviene (`[final]`).
- `'todas-las-historias'`: los finales de todas las historias posibles (`[primero, ...resto]`), recorriendo las `alternativas` y juntando las que llegan al mismo estado en el mismo paso. Se miran como mucho `MAXIMO_DE_ESTADOS` (10 000) estados, la misma cifra en el sitio y al construir (`src/application/laboratorio/limites.ts`). Aquí se cuentan parejas de estado y paso: dos hilos que giran esperando un cerrojo pasan por ocho estados distintos, y con un horizonte de 200 pasos se miran casi 1400.
- `'las-dos-historias'`: los finales de las dos historias de `comparar`, primero el de la escena (`[primera, segunda]`).

Una historia que llega al horizonte sin terminar está cortada, y no sirve para decir que algo no puede ocurrir. Si alguna lo está, la pregunta no tiene respuesta, salvo que declare `hastaElHorizonte: true`: entonces habla solo de los pasos que caben en el horizonte y el libro lo dice al lado de la pregunta («en los primeros doce pasos»). Si todas terminan, `hastaElHorizonte` sobra.

Ninguna búsqueda se fía del motor. En cada estado que mira comprueba que `siguiente` lleve a uno de los estados a los que llevan las `alternativas`, y que no proponga nada solo cuando no queda ninguna. También comprueba que dos estados con la misma clave sean de verdad iguales. Si algo de eso falla, la pregunta se queda sin respuesta y el motivo lo dice. La historia que ocurre sola tampoco pasa de `MAXIMO_DE_ESTADOS`, aunque el horizonte sea mayor.

Cuando una mesa necesita encontrar la historia más corta hasta un estado intermedio que cumpla una condición (por ejemplo, dos hilos a la vez en una sección crítica o un invariante roto), usa `caminoMasCorto(motor, escenario, condicion, limites)` o su versión por tramos `buscarCamino(...)` en `src/domain/laboratorios/nucleo/historias.ts`. No vuelve a visitar estados ya vistos, así que los ciclos no agotan el límite.

El arnés contesta cada pregunta igual que el sitio, con `responderEscena`. Si no tiene respuesta, el defecto dice por qué: demasiados estados, una historia cortada, una opción que no existe, una comparación que falta o un motor que se contradice. Si la tiene, comprueba que leyó los finales y revisa la explicación como una frase.

## Citar una escena desde un capítulo

```mdx
<Laboratorio id="lab02" escena="cache/cuatro-recorridos" />
<Instrumento id="ins-turno" escena="con-y-sin-cerrojo" />
```

En un laboratorio, la forma completa `mesa/escena` vale siempre y es la que conviene escribir. El nombre solo, `escena="cuatro-recorridos"`, vale mientras ninguna otra mesa del laboratorio tenga una escena que se llame igual; si alguna la tiene, la construcción se detiene y da las formas completas entre las que elegir. Todas las mesas tienen una escena `libre`, así que esa se cita siempre con su mesa: `escena="cache/libre"`. Sin `escena`, se abre la primera escena de la primera mesa.

## Las pruebas

### Las que se hacen solas

`pruebas/laboratorio/mesas.propiedades.ts` pasa el arnés por cada mesa y cada instrumento que encuentra el registro. No hay que pedirlo. Para cada mesa:

1. Revisa la ficha y las escenas sin ejecutar nada (y las citas contra el catálogo si se entrega `recursos`).
2. Sigue al piloto automático de cada escena desde la preparación hasta el horizonte. Si la escena compara, hace lo mismo con la otra historia y comprueba que no sean iguales paso a paso.
3. Recorre los estados a los que se puede llegar en cada historia, primero los que están a un paso, luego los que están a dos, hasta `MAXIMO_DE_ESTADOS` (10 000). En todos comprueba los invariantes, que cada paso se pueda dar y que cuente algo. Los primeros 300 los revisa enteros: piezas, textos, alternativas, dobles llamadas y tres acciones a deshora, que son las que ha visto en otros momentos y ahora nadie propone. Si algo falla, dice el camino de acciones que lleva hasta allí.
4. Comprueba que ningún invariante ignore el estado y que alguno note un estado estropeado.
5. Contesta la pregunta de cada escena y verifica que `correcta` y `explicacion` lean los finales.
6. Prueba cien historias al azar que mezclan el piloto, las alternativas y esas acciones.
7. Comprueba que cada estado vuelve igual de `structuredClone`.

### Hasta dónde ha mirado

El arnés anota cuántos estados ha visto en cada historia y si son todos. Se lee así:

```text
$ pnpm pruebas pruebas/laboratorio --reporter=verbose
escena «libre»: 54 estados, son todos
escena «giro»: 63 estados, son todos los que caben en el horizonte
escena «bus»: 10000 estados, hasta el límite, y quedan otros sin mirar
```

«Son todos» quiere decir que el invariante se cumple siempre en esa escena. Con las otras dos, solo que no ha fallado hasta ahí. Si tu mesa afirma algo que tiene que ser cierto siempre, exígelo en sus pruebas con `probarMesa(mesa, { espacioCompleto: true })`: falla si se corta en el horizonte o en el límite. Con más de 10 000 estados, sube `limite`.

Un número que crece en cada paso, como un contador de ciclos o la lista de lo que ha ocurrido, multiplica los estados: dos caminos que acaban igual ya no se juntan. Guárdalo solo si lo enseñas.

### Las acciones del lector

El arnés solo conoce las acciones que ha visto. Las que trae el lector, como escribir una dirección o cortar un cable, se prueban en las pruebas de la mesa con un generador de fast-check:

```ts
// src/domain/instrumentos/ins-turno/motor.propiedades.ts
import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelTurno } from './instrumento.ts';

probarAccionesDelLector(mesaDelTurno, fc.record({ hilo: fc.integer({ min: -1, max: 3 }) }));
```

Incluye acciones que no proceden (un hilo que no existe, un valor fuera de rango): `reducir` tiene que aceptarlas.

Se prueban cien historias, o las que diga la mesa en `historias`. Si las pides con `CASOS=1000 pnpm pruebas <archivo>`, son mil en todas, y es lo que hace la CI con las propiedades que cambian en un PR.

Cuando una historia del azar encuentre un defecto, arréglalo y déjala escrita en `guardadas`, porque puede pasar un mes hasta que vuelva a salir. Se prueba siempre, antes que las demás, y empieza en la escena que dice el mensaje:

```ts
probarAccionesDelLector(mesaDelTurno, acciones, {
  guardadas: [
    {
      en: 'escena «con-y-sin-cerrojo», historia «Con cerrojo»',
      decisiones: [{ tipo: 'piloto' }, { tipo: 'propia', accion: { hilo: -1 } }],
    },
  ],
});
```

### Las del dibujo

Tampoco hay que pedirlas: en cuanto una mesa tiene su `Vista.tsx`, se dibujan los momentos de todas sus escenas y se comparan con lo que dice el motor. Las hacen `pruebas/laboratorio/cada-dibujo.ts`, sin navegador, y `pruebas/navegador/vistas.navegador.ts`, que mide en Chrome.

| Regla | Qué se exige |
|---|---|
| `dibujo` | Se dibuja en cualquier estado, también si es el de partida o si la pregunta está sin contestar, y siempre igual. No cambia lo que recibe. |
| `piezas` | Cada pieza que existe, también las partes, está en un elemento y solo en uno, con todos los atributos de `pieza(id)`. No se dibuja ninguna que no exista. Una pieza que lleva dentro otra, o un mando, declara sus `partes`: si no, con el teclado no se llega a lo de dentro. Si algo no se ve hasta abrir su caja, dilo con `guardadaEn`, y la caja tiene que verse. |
| `relaciones` | Cada flecha es una relación que declara la pieza de la que sale. |
| `cambios` | Dos estados en los que alguna pieza está distinta no se dibujan igual, ni en pantalla ni en papel. El número del paso no cuenta. |
| `valores` | Hay como mucho un `data-valor` por pieza, y empieza por un texto. Si el valor de la pieza ha cambiado, ella se dibuja de otra manera: no basta con que cambie el resto. |
| `viajes` | El dato sale de una pieza que existía en el paso anterior, llega a una que existe y dice qué es. |
| `identificadores` | Ningún `id` está escrito a mano: la vista sale varias veces en la misma página. Se hacen con `useId`. |
| `papel`, `controles` | En papel no queda ningún botón, campo ni enlace. En pantalla, todos los botones dicen qué hacen. |
| `ajustes` | Salen en alguna escena, se leen como se ponen y, con cada valor que admiten, la mesa funciona y se dibuja. De un número con más de 33 valores se prueban 33 repartidos. |
| `acciones` | Lo que se ofrece en un botón cambia algo. |

En Chrome se mira en todos los momentos que quepa, que no cambie de alto y que se vea y se pueda tocar cada pieza. Lo que más tarda (los rótulos, los colores, la accesibilidad y si dos momentos se distinguen) se mira en 16: los que más texto llevan, los que tienen algo donde no está en ningún otro, y otros repartidos. Cada fallo dice en qué momento está. Cada dibujo se mide en el sitio que le deja el banco: la hoja entera o, si la escena compara dos historias y hay ancho, la mitad.

- **Cabe en su página.** En una página de 516 × 670 px y en la de un teléfono, de 310 × 480, el dibujo no pasa del ancho ni de `--alto-de-dibujo`. Tampoco cambia de alto de un paso a otro de la misma historia, porque movería lo que hay debajo.
- **Cabe con su tira en el libro.** El dibujo y su tira van juntos y enteros en una página. En una ventana baja, como un teléfono tumbado, la tira puede ir en la siguiente. El título, la pregunta y el pie son texto y pueden seguir en la siguiente. Nada se sale de lado, ningún renglón pisa al siguiente, y no queda ninguna página en blanco ni papel sin nada encima. Se mira en el paso 0, en un capítulo con la lámina de cada escena, a 320 × 568, 390 × 844, 1366 × 768, 844 × 390 y 667 × 320, y otras dos veces a 390 con la letra al doble, con 844 y con 664 de alto.
- **Se lee.** A 320, 768 y 1280 px, con la letra al doble y en papel, ningún rótulo pisa a otro, se corta ni se sale.
- **Se toca.** Toda pieza se ve y responde al dedo, y axe no encuentra fallos de accesibilidad.
- **No mueve la página.** La lámina mide lo mismo en la historia del libro y en la que empieza el lector. Lo mira `pruebas/navegador/sitio-de-tu-historia.navegador.ts`, a 320, 768 y 1024 px: cambia los ajustes, elige lo que se ofrece, toca los mandos del dibujo, sigue la historia nueva y vuelve a la del libro. Lo que no cabe en el sitio guardado se lee dándole la vuelta, y ninguna cara corta un renglón.
- **Se distingue.** Dos momentos distintos no se ven iguales. Un `data-fase` que la hoja de estilos no usa pasa la revisión sin navegador, y aquí falla.

Los mandos pueden ir en el propio dibujo. Lo que se toca es un `<button>` o una pieza con `{...pieza(id)}`, y ESLint rechaza un `onClick` en cualquier otro sitio. Una tira que se desliza va en su propio `<input type="range">` con su `aria-label`, al lado de la pieza que mueve y no dentro. En papel, las dos cosas son solo tinta.

De lo que el lector puede elegir se dibujan 60 estados por escena; la historia que se cuenta sola, entera. En Chrome se mide el dibujo tal como sale del servidor, sin tocar nada: no se ve un fallo de un `useEffect` ni una pieza que al tocarla crece y se sale.

El sitio que hay para el dibujo está en `--alto-de-dibujo`, y cambia con la ventana y con la letra. Ponle a tu dibujo `max-block-size: var(--alto-de-dibujo)` y no midas nada en píxeles.

Lo que no cabe se enseña por partes: el trozo que se mueve lleva la clase `banco__desliza` y la medida que le dé tu hoja. Al ir de pieza en pieza con el teclado, se desliza solo. Si dentro no hay piezas, ponle `tabIndex={0}`, `role="group"` y un `aria-label`. La cabecera de una tabla se queda arriba con `position: sticky; inset-block-start: 0` y un fondo opaco. Dale entonces al trozo un `scroll-padding-block-start` del alto de esa cabecera: sin él, tapa la pieza a la que se llega con el teclado. En papel sale entero.

No se comprueba que el dibujo explique bien la idea, ni que un color signifique lo mismo en toda la mesa. Eso lo mira una persona.

### Pasarlas para una sola vista

Mientras dibujas `ins-turno`, estas tres órdenes miran solo lo suyo:

```sh
pnpm pruebas pruebas/laboratorio/vistas -t 'ins-turno '
pnpm navegador vistas.navegador --grep 'ins-turno:' --workers=1
pnpm navegador sitio-de-tu-historia --grep 'ins-turno:' --workers=1
```

La primera no abre el navegador y tarda alrededor de medio minuto: pásala cada vez que cambies la vista. La segunda hace ocho pruebas y tarda uno o dos minutos. La tercera toca la lámina como lo haría un lector, y tarda más cuantas más escenas y ajustes tenga la mesa. Para una mesa de laboratorio, pon su nombre entero: `'lab02/canal '` y `'lab02/canal:'`. El espacio y los dos puntos evitan que entren otras que empiezan igual.

No construyen el sitio ni hay que registrar nada. Si la orden dice que no hay pruebas, la vista no está en su carpeta o el identificador no es ese.

Para mirar varias en Chrome, dilas en `DIBUJOS`:

```sh
DIBUJOS=ins-turno,lab02/canal pnpm navegador vistas.navegador
```

En un PR lo pone la CI. `herramientas/calidad/dibujos-afectados.ts` sigue las importaciones y elige los dibujos que usan algo de lo que cambia. Si cambia algo que usan todos, como el banco, el arnés o los estilos comunes, o algo que no se sabe a cuáles afecta, como `package.json`, los mira todos. En `main` se miran siempre todos. Entre los resultados hay una línea con cuántos se han mirado y por qué, y los demás salen como saltados.

### Medirlas y verlas sin gastar tu máquina

Chrome ocupa bastante, y medir varios simuladores a la vez puede dejar el ordenador parado. GitHub lo hace aparte, sobre una rama ya subida y sin abrir un PR ([ADR 0020](../../adr/0020-medir-los-dibujos-en-github.md)):

```sh
gh workflow run medir.yml -f rama=feat/mi-simulador -f cuales='(ins-turno|lab02/canal):' -f fotos=true
gh run list --workflow medir.yml --limit 1      # el número de la ejecución
gh run download 123456789 -n fotos              # cuando acabe, unos tres minutos después
```

De cada simulador vuelven cinco fotos: sus momentos en una hoja, el teléfono, la letra al doble, el tema oscuro y la página del libro. Míralas todas. Las medidas dicen si algo se pisa o no cabe, y ninguna sabe si se entiende.

### Cómo se lee un fallo

```text
[invariante] escena «libre», a 9 pasos del principio (El hilo 2 suma uno → … → El hilo 4 suma uno): Se incumple «la cuenta es la suma de las vueltas de todos los hilos»
```

Primero la regla, luego dónde (la ficha, una escena, la historia si la escena compara dos, un paso, la preparación o una distancia con su camino desde el paso 0) y luego qué pasa. De cada regla se cuentan tres defectos como mucho: el resto suele ser el mismo con otras palabras. Cuando falla una historia al azar, fast-check la reduce hasta la más corta que sigue fallando e imprime la semilla; `SEMILLA=<número> pnpm pruebas` la repite.

Para mirar más estados en detalle en una mesa grande, llama tú a `probarMesa(mesa, { estados: 1000, historias: 300 })` desde sus pruebas.

## Un instrumento mínimo entero

Dos hilos quieren entrar en la misma sección crítica. Es una mesa entera y pasa todas las pruebas. Vive en `src/application/laboratorio/_pruebas/turno.ts`, y otra prueba comprueba que lo que lees aquí es lo mismo.

```ts
// src/domain/instrumentos/ins-turno/instrumento.ts
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';

/** Lo que se elige antes de empezar. */
interface Configuracion {
  readonly conCerrojo: boolean;
}

type Fase = 'antes' | 'dentro' | 'despues';

interface Estado {
  readonly conCerrojo: boolean;
  /** En qué fase está cada hilo: entra una vez en la sección crítica y sale. */
  readonly hilos: readonly Fase[];
  /** Los que más han llegado a coincidir dentro. */
  readonly coincidencia: number;
}

/** Lo que puede pasar con la máquina en marcha: que un hilo dé su siguiente paso. */
interface Accion {
  readonly hilo: number;
}

type Suceso =
  | { readonly tipo: 'entra'; readonly hilo: number; readonly dentro: number }
  | { readonly tipo: 'sale' | 'espera' | 'ha-terminado' | 'no-existe'; readonly hilo: number };

const cuantosDentro = (hilos: readonly Fase[]): number => hilos.filter((fase) => fase === 'dentro').length;

const tieneQueEsperar = ({ conCerrojo, hilos }: Estado, fase: Fase): boolean =>
  conCerrojo && fase === 'antes' && hilos.includes('dentro');

const alternativas = (estado: Estado): readonly Accion[] =>
  estado.hilos.flatMap((fase, lugar) =>
    fase === 'despues' || tieneQueEsperar(estado, fase) ? [] : [{ hilo: lugar + 1 }],
  );

function examinar(estado: Estado, id: string): PiezaViva | null {
  const dentro = estado.hilos.flatMap((fase, lugar) => (fase === 'dentro' ? [`hilo-${lugar + 1}`] : []));
  if (id === 'seccion') {
    return {
      id,
      padre: null,
      nombre: 'La sección crítica',
      valor: dentro.length === 0 ? 'vacía' : `${dentro.length} dentro`,
      explicacion: 'El trozo de programa que toca los datos compartidos.',
      partes: dentro,
      relaciones: [],
    };
  }
  const numero = Number(/^hilo-(\d+)$/u.exec(id)?.[1]);
  const fase = estado.hilos[numero - 1];
  if (fase === undefined) return null;
  const espera = tieneQueEsperar(estado, fase);
  const valores = { antes: espera ? 'espera' : 'va a entrar', dentro: 'dentro', despues: 'ha terminado' };
  return {
    id,
    // Al entrar cambia de sitio, y conserva su identificador: así se ve moverse.
    padre: fase === 'dentro' ? 'seccion' : null,
    nombre: `Hilo ${numero}`,
    valor: valores[fase],
    explicacion: 'Entra una vez en la sección crítica, hace su trabajo y sale.',
    partes: [],
    relaciones: espera
      ? [{ tipo: 'espera', hacia: 'seccion', explicacion: 'No entra hasta que salga quien está dentro.' }]
      : [],
  };
}

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-turno',
  iniciar: ({ conCerrojo }) => ({ conCerrojo, hilos: ['antes', 'antes'], coincidencia: 0 }),
  reducir: (estado, { hilo }) => {
    const fase = estado.hilos[hilo - 1];
    if (fase === undefined) return { estado, sucesos: [{ tipo: 'no-existe', hilo }] };
    if (fase === 'despues') return { estado, sucesos: [{ tipo: 'ha-terminado', hilo }] };
    if (tieneQueEsperar(estado, fase)) return { estado, sucesos: [{ tipo: 'espera', hilo }] };
    const nueva = fase === 'antes' ? 'dentro' : 'despues';
    const hilos = estado.hilos.map((otra, lugar) => (lugar === hilo - 1 ? nueva : otra));
    const dentro = cuantosDentro(hilos);
    return {
      estado: { ...estado, hilos, coincidencia: Math.max(estado.coincidencia, dentro) },
      sucesos: [nueva === 'dentro' ? { tipo: 'entra', hilo, dentro } : { tipo: 'sale', hilo }],
    };
  },
  // Entra quien pueda entrar: sin cerrojo, los dos a la vez.
  siguiente: (estado) => {
    const posibles = alternativas(estado);
    return posibles.find(({ hilo }) => estado.hilos[hilo - 1] === 'antes') ?? posibles[0] ?? null;
  },
  alternativas,
  describir: ({ hilo }, { hilos }) =>
    `El hilo ${hilo} ${hilos[hilo - 1] === 'dentro' ? 'sale de' : 'entra en'} la sección crítica`,
  narrar: (suceso) => {
    const piezas = [`hilo-${suceso.hilo}`, 'seccion'];
    switch (suceso.tipo) {
      case 'entra': {
        const compania = suceso.dentro > 1 ? ' y se encuentra con el otro dentro' : '';
        return { texto: `El hilo ${suceso.hilo} entra en la sección crítica${compania}.`, piezas };
      }
      case 'sale':
        return { texto: `El hilo ${suceso.hilo} sale de la sección crítica.`, piezas };
      case 'espera':
        return { texto: `El hilo ${suceso.hilo} no puede entrar: el cerrojo está echado.` };
      case 'ha-terminado':
        return { texto: `El hilo ${suceso.hilo} ya ha terminado.` };
      case 'no-existe':
        return { texto: `No hay ningún hilo ${suceso.hilo}.` };
    }
  },
  // Un hilo que está dentro cuelga de la sección crítica, así que aquí no sale.
  piezas: ({ hilos }) => [
    'seccion',
    ...hilos.flatMap((fase, lugar) => (fase === 'dentro' ? [] : [`hilo-${lugar + 1}`])),
  ],
  examinar,
  invariantes: [
    {
      nombre: 'nunca hay dos hilos dentro a la vez',
      seCumple: ({ hilos }) => cuantosDentro(hilos) <= 1,
      exigible: ({ conCerrojo }) => conCerrojo,
    },
  ],
};

export const mesaDelTurno: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-turno',
    titulo: 'Dos hilos y un cerrojo',
    resumen: 'Dos hilos quieren entrar en la misma sección crítica, con cerrojo y sin él.',
    representa: ['Quien llega con el cerrojo echado espera a que salga el que está dentro.'],
    omite: ['Coger el cerrojo es un solo paso. En una máquina hace falta una instrucción atómica.'],
    fuentes: [{ recurso: '03-libro-2023-ostep-28-threads-locks', lugar: '§28.1' }],
  },
  motor,
  escenarios: [
    {
      id: 'con-y-sin-cerrojo',
      titulo: 'Con cerrojo y sin él',
      invitacion: 'Los dos hilos quieren entrar. Mira qué hace el segundo en cada historia.',
      configuracion: { conCerrojo: true },
      comparar: { rotulos: ['Con cerrojo', 'Sin cerrojo'], configuracion: { conCerrojo: false } },
      horizonte: 6,
      fotogramas: [0, 1, 4],
      prediccion: {
        pregunta: '¿En qué historia coinciden los dos hilos dentro?',
        opciones: ['En ninguna', 'Solo con cerrojo', 'Solo sin cerrojo', 'En las dos'],
        segun: 'las-dos-historias',
        // El lugar que ocupa la respuesta en `opciones`, contando desde cero.
        correcta: ([con, sin]) =>
          (con.estado.coincidencia > 1 ? 1 : 0) + (sin.estado.coincidencia > 1 ? 2 : 0),
        explicacion: ([con, sin]) =>
          `Con cerrojo llega a haber ${con.estado.coincidencia} dentro, y sin él, ${sin.estado.coincidencia}.`,
      },
    },
  ],
};

export default registrar(mesaDelTurno);
```
