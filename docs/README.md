# La documentación

Si es la primera vez que miras el proyecto, empieza por [De principio a fin](guias/de-principio-a-fin.md): sigue un capítulo desde que se planea hasta que alguien lo lee, y dice dónde está cada cosa.

## Para escribir

| Guía | De qué trata |
|---|---|
| [Escribir un capítulo](guias/escribir-un-capitulo.md) | Qué tiene que llevar, en qué orden hacerlo y cuándo está terminado |
| [Escribir con naturalidad](guias/escribir-con-naturalidad.md) | Cómo tiene que sonar, con ejemplos de lo que no vale |
| [Los componentes de un capítulo](guias/componentes/README.md) | Todas las marcas que se pueden usar dentro del texto |
| [La evidencia](guias/evidencia.md) | Poner un programa, lo que escribe al ejecutarse, una medida o en qué lo convierte el compilador |
| [Comprobar el contenido](guias/comprobar-el-contenido.md) | Qué dice cada aviso de `pnpm contenido:comprobar` y cómo se arregla |
| [Revisar el estilo](guias/revision-de-estilo.md) | Lo mismo con los avisos de `pnpm prosa` |

## Para dibujar

| Guía | De qué trata |
|---|---|
| [La dirección visual](guias/direccion-visual.md) | Cómo tiene que ser lo que se ve y lo que se toca |
| [El sistema visual](guias/sistema-visual.md) | Colores, letra, tramas y medidas |
| [Las láminas](guias/componentes/laminas.md) | Describir una lámina y sus piezas |
| [Las láminas que se levantan](guias/laminas-que-se-levantan.md) | Darle volumen, cámaras y relatos |
| [Los simuladores](guias/componentes/laboratorios.md) | El motor, la vista y las piezas que ya están hechas |
| [Las disecciones](guias/componentes/disecciones.md) | Explicar un programa trozo a trozo |
| [Las figuras de la evidencia](guias/componentes/evidencia.md) | Cómo se enseñan los programas, las medidas y los rayos X |

## Para entender una parte

| Guía | De qué trata |
|---|---|
| [El libro y sus páginas](guias/pagina-de-lectura.md) | Cómo se reparte el texto en páginas y cómo se pasan |
| [Los datos de la biblioteca](guias/datos.md) | De dónde salen las fichas y cómo se corrigen |
| [El servidor local](guias/servidor.md) | Leer el libro en tu máquina y abrir los documentos |
| [El buscador](guias/buscador.md) | Qué se busca y en qué orden sale |
| [El explorador](guias/explorador.md) | Cómo se filtran 1840 obras sin que se note |
| [El lenguaje L](guias/componentes/lenguaje-l.md) | El lenguaje pequeño con el que se explican los compiladores |
| [Las partículas](guias/componentes/particulas.md) | La simulación que aparece en todos los volúmenes |

## Para comprobar

| Guía | De qué trata |
|---|---|
| [Las pruebas](guias/pruebas.md) | Qué comprueba cada una y cómo lanzar solo la que te interesa |
| [La auditoría visual](guias/auditoria-visual.md) | Encontrar textos que se pisan, se cortan o no se leen |
| [Cómo se revisa](guias/revisar.md) | Leer el trabajo de otra persona intentando demostrar que está mal |

## Por qué es así

Las [decisiones de arquitectura](adr/README.md) cuentan qué problema había, qué se eligió, qué se descartó y lo que cuesta. Cómo se propone un cambio está en [Cómo trabajamos](../CONTRIBUTING.md), y qué está terminado, en el [estado del proyecto](../ESTADO_WEB.md).

## Los diagramas y las capturas

Los diagramas de estas páginas salen de `herramientas/diagramas/`, uno por archivo en `dibujos/`. Se escriben como texto: qué cajas hay, qué dicen y qué flecha va de cuál a cuál. La herramienta mide cada palabra con la letra del libro, reparte el sitio y dibuja la versión clara y la oscura. Si algo no cabe, se pisa o una flecha atraviesa una caja, lo dice y no guarda nada.

```sh
pnpm diagramas                 # rehace los de docs/diagramas/
pnpm diagramas --comprobar     # solo dice si están al día
```

Las capturas se hacen con el libro construido y servido en tu máquina. Se graban fotograma a fotograma, con el reloj de la página parado entre uno y otro, así que salen igual en una máquina rápida que en una lenta:

```sh
pnpm build && pnpm servir --puerto 4321     # en una terminal
pnpm capturas                               # en otra: rehace las de docs/imagenes/
```
