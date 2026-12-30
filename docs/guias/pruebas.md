# Las pruebas

Qué comprueba cada una, cómo lanzar solo la que te interesa y qué hace GitHub con un Pull Request. Por qué hay de tantas clases está en el [ADR 0010](../adr/0010-estrategia-de-pruebas.md).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/pruebas-oscuro.svg">
  <img src="../diagramas/pruebas.svg" alt="Las comprobaciones, de la más frecuente a la menos. Al escribir: tipos (¿encajan las piezas entre sí?), ejemplos (¿hace lo que esperaba en este caso?), propiedades (¿qué es cierto siempre, con datos al azar?). Al entregar: contenido (¿está todo lo prometido y bien enlazado?), construcción (¿sale bien un libro, y se para uno con errores?), navegador (¿funciona con el ratón, el dedo, el teclado o un lector de pantalla?). A mano: auditoría visual (¿algo se pisa, se corta o no se lee?), rendimiento (¿sigue siendo rápido?). Y aparte, la mutación: si se estropea el código, ¿alguna prueba lo nota?" width="838">
</picture>

## Mientras escribes

| Quieres saber | Orden |
|---|---|
| Si pasa la prueba de lo que tocas | `pnpm pruebas src/domain/fisica` |
| Lo mismo, cada vez que guardas | `pnpm pruebas:vigilar src/domain/fisica` |
| Si los tipos encajan | `pnpm tipos:app` |
| Si tu capítulo tiene algún hueco | `pnpm contenido:comprobar dram` |
| Si suena natural | `pnpm prosa contenido/v1/dram.mdx` |
| Si un programa sigue dando lo mismo | `pnpm ejemplos dram/latido` |
| Si un dibujo cabe, se lee y se toca | `pnpm navegador vistas -g 'ins-banco-de-dram:'` |

Escribe la prueba antes que el cambio y mírala fallar. Una prueba que nunca ha estado en rojo puede estar comprobando otra cosa, o nada.

Las pruebas van al lado de lo que prueban: `resorte.ts` tiene junto a él `resorte.prueba.ts` y `resorte.propiedades.ts`. En `pruebas/` quedan las que necesitan un navegador, el libro construido o varias partes a la vez.

## Ejemplos y propiedades

Una prueba de **ejemplo** fija un caso: con esta entrada sale esto. Una **propiedad** dice algo que tiene que cumplirse siempre, y la herramienta busca datos al azar que lo desmientan. Las dos hacen falta. Los ejemplos comprueban lo que se te ha ocurrido, y las propiedades encuentran lo que no.

Esta es de los resortes que mueven las piezas de una lámina. Dice que cortar un movimiento a la mitad y seguirlo da el mismo recorrido que no cortarlo:

```ts
test.prop([resortes, estados, tiempos, tiempos])(
  'interrumpir y seguir hacia el mismo objetivo no cambia la trayectoria',
  (resorte, inicial, antes, despues) => {
    const seguido = evaluar(resorte, inicial, antes + despues);
    const interrumpido = evaluar(resorte, evaluar(resorte, inicial, antes), despues);
    const escala = 1 + Math.abs(inicial.distancia) + Math.abs(inicial.velocidad);
    expect(Math.abs(seguido.distancia - interrumpido.distancia) / escala).toBeLessThan(1e-6);
  },
);
```

Cada pasada prueba cien casos. Antes de subir una propiedad nueva, pásala con mil:

```sh
CASOS=1000 pnpm pruebas src/domain/fisica/resorte.propiedades.ts
```

Cuando falla, enseña el caso más pequeño que ha encontrado y la semilla para repetirlo. Si una propiedad necesita más o menos de cien casos, escribe `numRuns: casos(400)`, de `src/domain/compartido/_pruebas/casos.ts`. Con el número a secas, `CASOS` no la cambia.

Siempre que se pueda, compara con algo de fuera. Un motor puede ser coherente consigo mismo y estar equivocado. Los resortes se comparan con una integración numérica escrita de otra manera, y la disposición de una `struct`, con la que da Clang.

## Qué mira cada comprobación

| Orden | Qué garantiza |
|---|---|
| `pnpm guardia` | No se sube ningún documento de la biblioteca, ningún dato personal y ninguna contraseña |
| `pnpm formato:comprobar` | Todo está escrito con el mismo formato. `pnpm formato` lo arregla |
| `pnpm tipos` | Las piezas encajan, y el código de dentro no usa nada del navegador ni del disco |
| `pnpm lint` | Ninguna capa conoce a una de fuera, y no se usan las construcciones que hemos prohibido |
| `pnpm contenido:comprobar` | El libro no tiene huecos ni nombres que no existan ([guía](comprobar-el-contenido.md)) |
| `pnpm pruebas` | Los ejemplos y las propiedades. También que los enlaces, las órdenes y las rutas de esta documentación existan |
| `pnpm pruebas:construccion` | Un libro pequeño se construye bien, y uno con errores se detiene |
| `pnpm navegador` | Lo que solo se puede saber en Chrome: pasar páginas, tocar, arrastrar, imprimir, leer sin JavaScript, y que sirva también a quien no ve o no usa el ratón |
| `pnpm visual` | Nada se pisa, se corta ni se sale en ninguna página ([guía](auditoria-visual.md)) |
| `pnpm rendimiento` | El libro se abre en menos de un segundo, pasa la hoja en menos de 50 ms y lleva menos de 60 kB de código |
| `pnpm mutacion` | Las pruebas se dan cuenta si el código se estropea |

`pnpm verificar` lanza seguidas las que hacen falta antes de pedir una revisión. Tarda un buen rato. Si tu cambio es pequeño, basta con las de tu parte y con lo que haga GitHub.

Las pruebas de navegador usan el Chrome que tengas instalado.

## Probar las pruebas

Que todo esté en verde no dice nada si las pruebas no son capaces de fallar. La mutación lo comprueba: cambia un `<` por un `<=`, quita una línea, devuelve otra cosa, y mira si alguna prueba se queja. Cada archivo tiene que descubrir al menos tres de cada cuatro de esos cambios.

```sh
pnpm mutacion src/domain/fisica              # una carpeta
pnpm mutacion --desde origin/main            # lo que has cambiado
```

Es lenta, así que no se pasa mientras se escribe. El informe queda en `reports/mutacion/`, con cada cambio que nadie notó y su línea. Casi siempre falta comprobar un límite.

## Lo que hace GitHub

Al abrir un Pull Request empiezan todas a la vez, en máquinas distintas. Un borrador no empieza nada hasta que lo marcas como listo. Los tiempos son de varias ejecuciones de diciembre de 2026.

| Trabajo | Qué hace | Tarda |
|---|---|---|
| Higiene del repositorio | Guardia, nombre de la rama, mensajes y formato | 1 min |
| Tipos y arquitectura | Los tipos y las capas | de 5 a 8 min |
| Pruebas unitarias (4) | Ejemplos y propiedades, repartidos | de 2 a 11 min |
| Cobertura | Que no quede código sin ejecutar en ninguna prueba | menos de 1 min |
| Mil casos al azar | Las propiedades que cambian, con mil casos nuevos | 1 min |
| Construcción | El contenido entero y el libro construido | de 14 a 18 min |
| Páginas en Chrome (8) | El libro, abierto y usado, con sus comprobaciones de accesibilidad | de 10 a 20 min |
| Dibujos en Chrome (10) | Cada simulador que tenga que ver con el cambio, medido en todos sus pasos | de 7 a 33 min |
| Láminas en 3D (2) | Levantar una lámina, moverla y devolverla al papel | de 3 a 10 min |
| Lista para fusionar | Reúne lo anterior y dice qué falta | unos segundos |

La mutación va aparte, porque ocupa hasta seis máquinas. En un PR suelto corre antes de fusionar, cuando alguien lo ha leído y le pone la etiqueta `revisado`. En un lote de varios corre después ([ADR 0018](../adr/0018-comprobar-y-fusionar-por-lotes.md)). Mientras no haya corrido, «Lista para fusionar» sale en rojo si se toca lógica.

Hay dos cosas que GitHub no hace solo: la auditoría visual del libro entero, que se lanza con `pnpm visual`, y el rendimiento, con `pnpm rendimiento`.

Cuatro trabajos se lanzan a mano, sobre cualquier rama y sin abrir un PR. Hace falta permiso para escribir en el repositorio. En una copia tuya también se pueden lanzar, pero GitHub los trae apagados: enciéndelos antes en su pestaña «Actions».

Son estos:

```sh
gh workflow run entrega.yml -f rama=feat/mi-capitulo          # lo que tiene que cumplir una rama para darla por acabada
gh workflow run medir.yml -f rama=feat/mi-dibujo -f cuales='ins-banco-de-dram:'   # un solo dibujo, medido en Chrome
gh workflow run construir.yml -f rama=main                    # el libro entero, construido y listo para bajar
gh workflow run rendimiento.yml -f rama=feat/mi-cambio        # cuánto tarda y pesa, comparado con sus límites
```

`entrega.yml` busca las pruebas a las que llega tu cambio, aunque estén en otra carpeta o tengan otro nombre. Al acabar dice qué se ha quedado sin mirar. Una hoja de estilos, por ejemplo, se ve en Chrome, así que hay que pedírsela a `medir.yml`. En tu máquina las pasa todas seguidas `node herramientas/entrega/pruebas.ts`.

A `medir.yml` se le pueden pedir también las fotos, con `-f fotos=true`: devuelve cinco de cada simulador. El libro que deja `construir.yml` se baja con `gh run download` y se abre con cualquier servidor de archivos.

## Cuando algo sale en rojo

```sh
gh run list --branch feat/mi-rama       # las últimas ejecuciones, con su número
gh run view 123456789 --log-failed      # solo lo que ha fallado
```

- Falla algo que no has tocado. Mira si `main` lo tiene también en rojo. Si no, tu cambio lo ha movido aunque no lo parezca.
- Falla en GitHub y en tu máquina no. Suele ser el tiempo o la letra: allí van más despacio, y algunas fuentes son otras. Repite con `CASOS=1000`, y si es un dibujo, mídelo con `medir.yml`.
- Falla una de cada muchas veces. Es un fallo de verdad, del código o de la prueba. No la repitas hasta que salga bien: busca el dato que la rompe, que la propiedad lo escribe al fallar.
