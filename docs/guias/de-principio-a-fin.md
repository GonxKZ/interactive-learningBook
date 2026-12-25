# De principio a fin

Esta guía sigue un capítulo desde que se planea hasta que alguien pasa sus páginas. El capítulo es «DRAM por dentro», del primer volumen, el que cuenta cómo guarda un bit la memoria del ordenador. Todo lo que se nombra existe, así que puedes ir abriendo los archivos mientras lees.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/de-principio-a-fin-oscuro.svg">
  <img src="../diagramas/de-principio-a-fin.svg" alt="El camino del libro, en siete pasos. Uno, la biblioteca, que no se publica. Dos, las fichas de sus obras. Tres, el plan. Con eso se escriben los textos, las láminas, los programas y los simuladores. Cuatro, los programas se ejecutan. Cinco, todo se comprueba. Seis, se construye. Siete, se lee en el navegador." width="838">
</picture>

## El plan dice qué hay que contar

Antes de escribir una línea, el capítulo ya tiene su ficha en `contenido/plan/volumen-1.ts`. Empieza por la pregunta que tiene que contestar:

> ¿Por qué la memoria principal tarda cien veces más que la caché, y cómo puede una lectura cambiar un bit que nadie ha tocado?

Debajo va lo que se compromete a enseñar, tema por tema. Uno de ellos es el refresco: por qué el condensador pierde la carga y hay que repasar cada celda. La ficha dice también qué capítulos conviene haber leído, qué palabras se explican aquí por primera vez, qué láminas y simuladores lleva y en qué obras se apoya.

El plan no es un documento aparte que alguien tenga que recordar. El libro lo lee: de ahí salen la portadilla, el índice y las recomendaciones de lectura, y contra él se comprueba después que no falte nada. Por qué se hizo así está en el [ADR 0007](../adr/0007-contenido-y-plan-como-codigo.md).

## Las obras en las que se apoya

La ficha cita, entre otras, el artículo de 2014 que descubrió que leer mucho una fila de memoria cambia bits de las de al lado. Su identificador es `kim-mutlu-2014-rowhammer`, y es una de las 1840 obras de la biblioteca.

Los documentos no están en el repositorio. Lo que hay es una copia de sus fichas en `datos/instantanea/`, con un sello que impide cambiarlas a mano, y varias tablas que sí se escriben a mano para corregir una fecha, poner una tilde o contar en dos frases de qué trata cada obra.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/datos-oscuro.svg">
  <img src="../diagramas/datos.svg" alt="De la biblioteca al libro. Los dos archivos maestros solo se leen. De ellos sale una copia con las fichas, sellada para que nadie la cambie a mano. Encima se ponen las tablas que sí se escriben a mano: correcciones, tildes, resúmenes y obras añadidas. Todo junto se comprueba y se abre con una sola función." width="838">
</picture>

Cómo se corrige una ficha o se añade una obra está en [los datos de la biblioteca](datos.md).

## El texto

El capítulo es un solo archivo, `contenido/v1/dram.mdx`. Está escrito en Markdown, con unas pocas marcas que ponen en su sitio lo que no es texto. Este trozo tiene dos, una cita y una lámina:

```mdx
Con una sola dirección, el mismo bucle no estropea nada <F id="kim-mutlu-2014-rowhammer" en="§4, p. 4" />.

<Lamina id="lam-organizacion-de-la-dram" recorrido="bajar" />
```

La cita dice la página, no solo la obra. La lámina va por su nombre, porque está en su propia carpeta y puede salir en más de un capítulo.

En el archivo no están el título, el número ni los enlaces a otros capítulos, que salen del plan. Las marcas que se pueden usar, con un ejemplo de cada una, están en [los componentes de un capítulo](componentes/README.md), y cómo se escribe uno entero, en [su guía](escribir-un-capitulo.md).

## Los programas se ejecutan

A mitad del capítulo hay un programa que lee 800 000 veces de la memoria y busca un ritmo en las lecturas que tardan de más. Encuentra uno, cada 1,949 microsegundos: es el refresco, oído desde un programa corriente.

Ese número no lo ha escrito nadie. El programa está en `ejemplos/dram/latido/`, junto a un `manifiesto.json` que dice cómo se compila y qué tiene que salir. Esta orden, que pide Linux y los compiladores ([qué hace falta](evidencia.md#qué-hace-falta)), lo compila, lo ejecuta aislado del resto de la máquina y guarda lo que escribe en `resultados.json`, con la versión del compilador:

```sh
pnpm ejemplos dram/latido
```

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/la-evidencia-oscuro.svg">
  <img src="../diagramas/la-evidencia.svg" alt="De dónde sale un resultado. Un programa y lo que se espera de él se ejecutan aparte, sin red y con límites. Lo que ocurre se guarda junto a la huella del programa. El capítulo enseña ese archivo. Si alguien cambia el programa y no lo vuelve a ejecutar, la huella no coincide y la comprobación lo dice." width="838">
</picture>

El capítulo solo pide que se enseñe, con `<Salida ejemplo="dram/latido" paso="ejecutar" />`. Si alguien cambia el programa y no lo vuelve a ejecutar, la construcción se da cuenta, porque el resultado guarda la huella del archivo del que salió. Todo lo que se puede pedir, desde un error de compilación hasta ver cómo baja una línea de C++ hasta la máquina, está en [la evidencia](evidencia.md).

## Los dibujos

Este capítulo tiene de los dos tipos.

### Una lámina se dibuja con medidas

`contenido/laminas/lam-organizacion-de-la-dram/` describe un módulo de memoria por dentro. `lamina.ts` enumera sus piezas y qué tiene que ver cada una con las demás. `montaje.ts` les da forma y tamaño, del módulo de trece centímetros al condensador. `relatos.ts` cuenta qué es cada una, y `casos.ts` calcula cómo queda todo en cada paso al leer una fila o al refrescarla.

De esos archivos salen las dos cosas que se ven: el grabado impreso en la página y lo que se levanta al tocarlo.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/una-lamina-oscuro.svg">
  <img src="../diagramas/una-lamina.svg" alt="Cómo se hace una lámina. Los datos dicen qué piezas hay, cuánto miden y dónde van. Al construir el libro salen impresas como un grabado de líneas: aquí, un módulo de memoria. Cuando alguien toca una pieza, el mismo dibujo se levanta del papel y se separa en placa, chips y bancos. Al tocar fuera de ella, vuelve al papel." width="838">
</picture>

### Un simulador hace la cuenta de verdad

`ins-banco-de-dram` es un banco de memoria con su cola de peticiones. La parte que piensa está en `src/domain/instrumentos/ins-banco-de-dram/`: recibe un estado y una acción, y devuelve el estado siguiente y lo que ha ocurrido. No sabe que existe una pantalla. La parte que dibuja está en `src/ui/instrumentos/ins-banco-de-dram/` y solo mira ese estado.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/un-simulador-oscuro.svg">
  <img src="../diagramas/un-simulador.svg" alt="Un simulador por dentro. Alguien elige una acción, o la elige el piloto automático. El motor la aplica al estado y da un estado nuevo y lo que ha pasado. El dibujo enseña ese estado. Todos los estados quedan en una historia por la que se avanza y se retrocede; actuar desde un paso anterior cambia lo que viene después." width="838">
</picture>

Gracias a esa separación se puede volver atrás, repetir una partida exactamente igual y probar el motor con miles de casos al azar sin abrir un navegador. Cómo se hacen está en [las láminas](componentes/laminas.md), [las láminas que se levantan](laminas-que-se-levantan.md) y [los simuladores](componentes/laboratorios.md).

## Se comprueba que no falte nada

Con el texto escrito, esta orden lo lee como lo leería alguien que ha empezado el libro por la primera página:

```sh
pnpm contenido:comprobar dram
```

Dice, con su línea, si se usa una palabra antes de haberla explicado, si un tema del plan se ha quedado sin contar, si una cita apunta a una obra que no existe o si falta un dibujo.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/sin-huecos-oscuro.svg">
  <img src="../diagramas/sin-huecos.svg" alt="Seis capítulos en fila, en el orden en que se leen. En el cuarto se explica qué es la TLB. Usarla en el segundo es un hueco y detiene la construcción. En el tercero se adelanta lo imprescindible en una frase, y vale para ese capítulo. En el quinto y en el sexto se usa sin más, porque ya está explicada." width="838">
</picture>

Otra orden, `pnpm prosa contenido/v1/dram.mdx`, busca las frases hechas y los giros que delatan un texto escrito sin pensar. Las dos señalan el sitio y dicen cómo se arregla ([comprobar el contenido](comprobar-el-contenido.md), [revisar el estilo](revision-de-estilo.md)).

## Lo lee otra persona

Quien revisa no ha escrito el capítulo, e intenta demostrar que está mal. Abre cada obra por la página citada, compila los programas con otras opciones y hace los ejercicios con lo que dice el texto, sin saber nada más. Lo que encuentra vuelve al autor con la prueba. [Cómo se revisa](revisar.md) tiene la lista completa.

## Entra en `main`

Todo cambio viaja en una rama y un Pull Request. GitHub repite las comprobaciones en unas veinte máquinas a la vez: construye el libro entero, lo abre en Chrome y mide cada dibujo. Cuando está en verde, se fusiona.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/un-cambio-oscuro.svg">
  <img src="../diagramas/un-cambio.svg" alt="El camino de un cambio en siete pasos. Una rama con su propia carpeta, el trabajo y sus pruebas, el Pull Request, la lectura de otra persona, las comprobaciones de GitHub, la fusión en main y, al final, la prueba de las pruebas. Si alguien encuentra un fallo, se vuelve al segundo paso." width="838">
</picture>

Las reglas de las ramas y de los mensajes están en [cómo trabajamos](../../CONTRIBUTING.md), y qué comprueba cada prueba, en [las pruebas](pruebas.md).

## Se construye el libro

`pnpm build` abre la biblioteca, el contenido y los resultados de los programas, y se detiene si algo no cuadra. Después convierte cada capítulo en una página HTML completa. En la del capítulo de la memoria ya están el texto, las fórmulas, los programas con sus colores, el grabado de cada lámina y el primer paso de cada simulador.

Al acabar, la carpeta `dist/` tiene el libro entero, con sus índices para buscar. Se puede copiar a cualquier servidor de archivos: no necesita ningún programa detrás.

## Se abre en el navegador

El texto llega de una vez y se lee sin esperar a nada más. Un programa pequeño lo reparte en páginas del tamaño de la ventana: dos en un portátil, una en un teléfono. El mismo capítulo tiene más o menos páginas según la pantalla y la letra que prefiera quien lee.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/paginas-oscuro.svg">
  <img src="../diagramas/paginas.svg" alt="Cómo se convierte un capítulo en páginas. El capítulo es una sola tira de texto y dibujos, en orden. El navegador la corta en columnas del tamaño de la pantalla. En un portátil se ven dos páginas y la hoja se dobla al pasar. En un teléfono se ve una, y salen más. Un mismo párrafo, el 12, tiene la misma dirección en todas: almohadilla p12." width="838">
</picture>

Sin JavaScript también se lee, se navega y se imprime. Lo que se pierde es lo que se mueve, y en su lugar quedan el grabado, todos los textos y varios momentos de cada simulador. El reparto en páginas se cuenta en [el libro y sus páginas](pagina-de-lectura.md).

## Qué pasa al tocar un chip

Quien lee llega a la lámina y toca uno de los chips del módulo. Esto es lo que ocurre, en orden:

1. Antes del toque, al acercarse a esa página, el navegador ha pedido el código de las láminas (`src/ui/libro/al-acercarse.ts`). Quien nunca llega a una lámina no lo descarga.
2. El toque cae en una línea del grabado, que sabe de qué pieza es. El texto de debajo cambia: deja de hablar del módulo y pasa a contar qué es un chip.
3. La primera vez se pide el motor que dibuja en tres dimensiones (`src/ui/motor/`). Mientras llega, el grabado sigue ahí.
4. El motor recibe los mismos sólidos con los que se imprimió el grabado y pinta primero la misma imagen, línea por línea. Por eso no hay ningún salto.
5. Las piezas viajan a su sitio nuevo. Cada una va sujeta a un resorte calculado, y si se toca otra a mitad de camino, cambia de rumbo con la velocidad que llevaba ([ADR 0005](../adr/0005-fisica-de-resortes-propia.md)).
6. Cuando todo se queda quieto, se afinan las sombras y el motor deja de dibujar. Una lámina quieta no gasta batería.

Al pulsar Escape, o al pasar la página, las piezas vuelven a su sitio y queda otra vez el grabado.

## Lo que el libro recuerda

La página en la que lo dejaste, los apartados leídos y lo que contestaste en cada pregunta se guardan en tu navegador. No salen de ahí: el libro no tiene cuentas ni manda nada a ningún servidor.

## Dónde está cada cosa

El código está repartido en capas, y cada una solo conoce a las de dentro.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/capas-oscuro.svg">
  <img src="../diagramas/capas.svg" alt="Las capas del programa, de fuera adentro. Las páginas juntan todas las piezas. Debajo están lo que se ve y lo que lee y guarda datos. Más adentro, lo que se puede pedir. En el centro, lo que calcula, que no conoce a ninguna de las demás. Las flechas van siempre hacia dentro." width="838">
</picture>

| Carpeta | Qué hay |
|---|---|
| `contenido/` | El libro: el plan, los capítulos por volumen, las láminas, las palabras del glosario, las ecuaciones y los mitos |
| `ejemplos/`, `rayosx/` | Los programas, con lo que escribieron al ejecutarse y en qué los convirtió el compilador |
| `datos/` | Las fichas de la biblioteca y las tablas que las corrigen |
| `src/domain/` | Las reglas y los motores: no saben nada del navegador ni del disco |
| `src/application/` | Lo que se hace con ellos: buscar, filtrar, repartir en páginas, seguir una ruta |
| `src/infrastructure/` | Leer del disco y guardar en el navegador |
| `src/ui/`, `src/pages/` | Lo que se ve y las direcciones del sitio |
| `integraciones/`, `servidor/` | Lo que se añade al construir, y el servidor para leerlo en tu máquina |
| `herramientas/` | Las órdenes de `pnpm`: comprobar, ejecutar, medir, dibujar los diagramas de esta documentación |
| `pruebas/` | Las que necesitan un navegador o el libro entero. Las demás están al lado de lo que prueban |

Por qué cada cosa va donde va está en el [ADR 0002](../adr/0002-arquitectura-hexagonal.md).
