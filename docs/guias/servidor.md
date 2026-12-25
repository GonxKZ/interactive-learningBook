# El servidor local y los documentos

La biblioteca no se publica. Quien la tiene en su máquina puede abrir los documentos desde el libro; quien no la tiene ve la ficha de cada obra y el enlace a su edición oficial.

```bash
pnpm dev                       # mientras se escribe, en http://127.0.0.1:4321/
pnpm build && pnpm servir      # el libro ya construido, en http://127.0.0.1:4322/
pnpm servir --puerto 5000      # en otro puerto; también vale la variable PUERTO
BIBLIOTECA_RAIZ=/no/existe pnpm build   # como lo ve quien no tiene la biblioteca
```

Los documentos están en `/documentos/`, con la misma ruta que en la biblioteca. `/biblioteca/<obra>/` es otra cosa: la página del libro que habla de la obra.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/servidor-oscuro.svg">
  <img src="../diagramas/servidor.svg" alt="Qué mira el servidor local antes de contestar. Primero, que la petición venga de esta máquina, con el nombre de esta máquina y desde una página del libro. Después, si pide una página, la entrega. Si pide un documento, solo lo entrega si su ruta es la de una obra del catálogo." width="838">
</picture>

## Lo que se comprueba antes

`pnpm build`, `pnpm dev` y `pnpm servir` empiezan igual. Buscan la biblioteca y, si está:

1. leen los dos maestros y comprueban que la instantánea versionada es la que sale de ellos;
2. miran cada documento del catálogo: que está, que es un archivo corriente, que ocupa lo que debe y que su SHA-256 es el suyo.

Si algo no cuadra, se detienen y lo dicen. Si no está la biblioteca, usan la instantánea, que trae su sello. La construcción escribe siempre cuál de los dos modos ha usado, y las páginas solo enlazan documentos en el primero.

La huella de cada archivo se guarda en `.cache/biblioteca/huellas.json` con su tamaño y su fecha. La primera vez se leen los 2,3 GiB enteros, unos segundos. Después solo lo que ha cambiado, y tarda menos de uno. Quien cambie un archivo y le deje el tamaño y la fecha de antes engaña a la caché; para comprobarlo todo otra vez, se borra ese archivo.

## Qué se sirve y qué no

Un documento sale solo si su ruta, tal cual, es la de una obra del catálogo. No se enseñan carpetas, ni los maestros, ni los dos documentos de `00_fuentes_origen`, ni los archivos que resultaron ser otra obra y a los que una corrección quitó de su ficha. Los enlaces simbólicos no se siguen.

| Formato | Cómo llega |
|---|---|
| PDF | Se abre en el visor del navegador, que pide los trozos que necesita |
| HTML | Se lee aislado: no ejecuta programas, no envía formularios y no carga nada de fuera. Por eso algunas páginas pierden imágenes o estilos. Las etiquetas con las que Chrome se adelanta a la política (`link`, `iframe` y `frame`) salen apagadas, con una letra cambiada; el archivo del disco no se toca |
| Texto y código fuente | Como texto |
| EPUB, presentaciones y comprimidos | Se descargan |

El servidor escucha en `127.0.0.1` y solo admite leer. Además mira tres cosas de cada petición: de qué máquina viene, porque `pnpm dev --host` escucha en toda la red; con qué nombre, porque un sitio de fuera puede hacer que su dominio apunte a esta máquina; y qué página la ha hecho. Otro sitio puede enlazar un documento y el lector lo abre, pero no puede pedirlo desde un programa ni meterlo en un marco: recibe un 403.

## Dónde está cada parte

| Archivo | Qué hace |
|---|---|
| `src/application/documentos/` | Lo que no toca el disco: leer una dirección, un rango o una cabecera, y decidir cómo se entrega cada formato |
| `src/infrastructure/biblioteca/verificar.ts` y `completa.ts` | La comprobación de los documentos y de la instantánea |
| `servidor/archivos.ts` | Abrir un archivo sin salir de su carpeta |
| `servidor/documentos.ts` y `estaticos.ts` | Entregar un documento y entregar una página del libro |
| `servidor/servidor.ts`, `arrancar.ts` y `principal.ts` | El servidor y la orden `pnpm servir` |
| `servidor/desarrollo.ts` e `integraciones/biblioteca.ts` | Lo mismo dentro de Astro |

Las páginas del libro se comprimen en memoria al arrancar, con Brotli y con gzip. No se guarda nada en `dist/`.

## Cuando no abre

| El mensaje dice | Qué hacer |
|---|---|
| «Falta «…» en la biblioteca» | Recuperar el archivo; el libro no toca la biblioteca |
| «… no es el archivo del catálogo: su SHA-256 es …» | El archivo ha cambiado: recuperar el original |
| «La instantánea no está al día» | `pnpm instantanea`, y mirar el cambio antes de hacer commit |
| «No hay nada construido en dist/» | `pnpm build` |
| «El puerto … ya está en uso» | `pnpm servir --puerto` con otro |
