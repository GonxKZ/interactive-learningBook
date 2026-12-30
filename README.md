# Estratos

Un libro sobre cómo funcionan los ordenadores, del transistor a la GPU y a las máquinas que trabajan juntas. Está en español, se lee en el navegador pasando páginas, y lo que lleva dibujado se toca.

<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="docs/imagenes/memoria-quieta-oscuro.webp">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/imagenes/memoria-quieta.webp">
  <source media="(prefers-color-scheme: dark)" srcset="docs/imagenes/memoria-oscuro.webp">
  <img src="docs/imagenes/memoria.webp" alt="El libro abierto por el capítulo de la memoria DRAM. Se pasa una hoja y aparece un módulo de memoria grabado en la página. Al tocar un chip, el módulo se levanta del papel y los chips se separan. Después se baja a uno de sus bancos y, dentro, hasta los condensadores: los verdes guardan un 1." width="838">
</picture>

Esto es una página del capítulo sobre la memoria. El módulo está impreso hasta que alguien toca un chip. Entonces se levanta del papel, se abre, y desde ahí se puede bajar hasta el condensador que guarda un bit.

## Qué cuenta

Cada cosa que usas al programar se apoya en otra más antigua, y esa en otra, hasta llegar a unos interruptores. El libro recorre esas capas en ocho volúmenes y 292 capítulos. Empieza por qué es calcular y explica cada palabra la primera vez que la necesita, así que no hace falta saber nada de antes.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/diagramas/ocho-volumenes-oscuro.svg">
  <img src="docs/diagramas/ocho-volumenes.svg" alt="Los ocho volúmenes del libro, apilados como las capas de un terreno. De abajo arriba: 1, Silicio, 33 capítulos; 2, Sistema operativo y memoria, 35 capítulos; 3, Lenguajes, 31 capítulos; 4, C y C++, 50 capítulos; 5, Java, Python y Rust, 31 capítulos; 6, Datos, hilos y velocidad, 35 capítulos; 7, Sistemas, 51 capítulos; 8, GPU, 26 capítulos. En total, 292 capítulos." width="838">
</picture>

Casi tres de cada cuatro programas están en C o en C++. Cuando comparar explica algo, el mismo sale también en ensamblador, Java, Python, Rust, TypeScript o CUDA.

Se puede leer en los dos sentidos. Hacia arriba se siguen los problemas que obligaron a inventar cada cosa, desde 1936. Hacia abajo se abre una línea de código de hoy, por ejemplo un `shared_ptr`, hasta ver sus instrucciones y los bytes que mueve.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/diagramas/dos-sentidos-oscuro.svg">
  <img src="docs/diagramas/dos-sentidos.svg" alt="Desde el apartado que se está leyendo se puede seguir en dos sentidos. Hacia arriba están los momentos históricos, los mitos y las obras. Hacia abajo, las láminas, los programas, los simuladores y los rayos X." width="838">
</picture>

## Qué se puede tocar

| En la página hay | Y al tocarlo |
|---|---|
| Una lámina | Se levanta del papel y se separa en sus piezas. Cada una cuenta qué es, para qué está, con qué se conecta y qué pasaría si faltara. Algunas frases llevan a otra pieza y otras ponen en marcha lo que están contando |
| Un simulador | Avanza y retrocede paso a paso. Puedes cambiar los datos, comparar dos maneras de hacerlo y apostar qué va a ocurrir antes de verlo |
| Un programa | Cada trozo dice qué hace. Debajo está lo que escribió al ejecutarlo, con el compilador y las opciones que se usaron |
| Una fórmula o una tabla | Cada símbolo y cada celda dicen de dónde salen |
| Una palabra subrayada | Se abre su ficha: qué es, qué problema resolvió y dónde deja de valer |
| Una cita | La obra, la página exacta y si se puede leer gratis |

## Leerlo en tu ordenador

Hacen falta [Node](https://nodejs.org/es) 24 y [pnpm](https://pnpm.io/es/), que se activa con `corepack enable`.

```sh
git clone https://github.com/GonxKZ/interactive-learningBook.git estratos
cd estratos
pnpm install
pnpm dev
```

El libro queda abierto en <http://127.0.0.1:4321/>. Así cada página se prepara cuando la pides. La primera tarda un minuto o más, porque antes hay que leer el libro entero, y las siguientes, unos segundos.

Para leerlo sin esas esperas hay que construirlo entero. Tarda entre cinco minutos y un cuarto de hora, según el ordenador, y conviene tener 8 GB de memoria libres:

```sh
pnpm build
pnpm servir     # en http://127.0.0.1:4322/
```

## De dónde sale lo que dice

De tres sitios: los programas, que se compilan y se ejecutan antes de enseñarlos; las cuentas que hace la propia página; y una biblioteca de 1840 obras, entre artículos, normas, libros y manuales.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/diagramas/la-evidencia-oscuro.svg">
  <img src="docs/diagramas/la-evidencia.svg" alt="De dónde sale un resultado. Un programa y lo que se espera de él se ejecutan aparte, sin red y con límites. Lo que ocurre se guarda junto a la huella del programa. El capítulo enseña ese archivo. Si alguien cambia el programa y no lo vuelve a ejecutar, la huella no coincide y la comprobación lo dice." width="838">
</picture>

Las afirmaciones importantes llevan su cita, y cada una dice de qué clase es: si lo manda una norma, si es costumbre de un compilador, si se ha medido o si es una simplificación.

La biblioteca no está en este repositorio, porque la licencia de muchas obras deja leerlas pero no repartirlas. Aquí están sus fichas y el enlace al sitio oficial de cada una. Si la tienes en tu disco, los documentos se abren desde el propio libro ([cómo funciona](docs/guias/servidor.md)).

## En qué punto está

El libro no está acabado, y se puede leer desde la primera página. Esto es lo que hay a 30 de diciembre de 2026:

| Parte | Hecho | Lo que falta |
|---|---|---|
| Capítulos | Los 292, con sus programas, citas y ejercicios | Ampliar unos 50 que se quedan cortos |
| Láminas que se levantan del papel | 326 de 358 | 32 enseñan de momento sus piezas en texto |
| Láminas en las que cada pieza cuenta todo lo suyo | 81 de 358 | Las demás llevan una ficha corta por pieza |
| Simuladores que se manejan en la página | 241 de 378 | 137. En su sitio, la página dice que falta |
| Mitos, historia, glosario y biblioteca | Los 21 mitos, la cronología y las fichas de las 1840 obras | Repasarlo todo otra vez al final |

Contándolo todo junto va por el 62 %, más o menos. Es una estimación, y lo que más pesa en ella son los capítulos, las láminas explicadas y los simuladores.

Lo que más trabajo da ahora es la tercera fila. Una lámina no se da por hecha cuando se levanta, sino cuando explica de principio a fin lo que enseña, con los casos en los que falla. Después queda leer el libro entero otra vez, página a página, y medir lo que tarda en abrirse en un teléfono.

Volumen por volumen, y con lo que se ha encontrado al revisar, está en el [estado del proyecto](ESTADO_WEB.md).

Si encuentras algo mal, desde una errata hasta un dato que no cuadra, [cuéntalo aquí](https://github.com/GonxKZ/interactive-learningBook/issues/new?template=errata.yml). Basta con decir en qué página está y qué debería poner.

## Cómo está hecho

Cada capítulo es un archivo de texto. Al construir el libro se comprueba que no falte nada de lo que promete, se le añaden los dibujos, los programas y las citas, y sale una página que se lee aunque el navegador no ejecute ni una línea de JavaScript.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/diagramas/de-principio-a-fin-oscuro.svg">
  <img src="docs/diagramas/de-principio-a-fin.svg" alt="El camino del libro, en siete pasos. Uno, la biblioteca, que no se publica. Dos, las fichas de sus obras. Tres, el plan. Con eso se escriben los textos, las láminas, los programas y los simuladores. Cuatro, los programas se ejecutan. Cinco, todo se comprueba. Seis, se construye. Siete, se lee en el navegador." width="838">
</picture>

[De principio a fin](docs/guias/de-principio-a-fin.md) sigue ese camino con un capítulo de verdad, desde que se planea hasta que alguien pasa la hoja. Es el mejor sitio para empezar si quieres entender el código o cambiar algo.

| Si quieres | Lee |
|---|---|
| Entender el proyecto entero | [De principio a fin](docs/guias/de-principio-a-fin.md) |
| Saber por qué algo es así | [Las decisiones de arquitectura](docs/adr/README.md) |
| Proponer un cambio | [Cómo trabajamos](CONTRIBUTING.md) |
| Escribir un capítulo | [Escribir un capítulo](docs/guias/escribir-un-capitulo.md) y [cómo tiene que sonar](docs/guias/escribir-con-naturalidad.md) |
| Dibujar una lámina o un simulador | [Láminas](docs/guias/componentes/laminas.md), [las que se levantan](docs/guias/laminas-que-se-levantan.md) y [simuladores](docs/guias/componentes/laboratorios.md) |
| Poner un programa, una medida o una cita | [La evidencia](docs/guias/evidencia.md) |
| Probar o revisar | [Las pruebas](docs/guias/pruebas.md) y [cómo se revisa](docs/guias/revisar.md) |

La [lista completa de guías](docs/README.md) dice en una línea de qué trata cada una.

## Licencia

El código y los textos originales se publican con la [licencia MIT](LICENSE). Cada obra citada conserva la suya, que el libro enseña junto a la cita.
