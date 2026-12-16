# 0003. La biblioteca vive fuera; aquí solo entra una instantánea sellada

**Estado:** aceptada · **Fecha:** 2026-12-16

## Contexto

El libro se apoya en una biblioteca local de 1.840 registros y 2,3 GiB: 1.721 archivos verificados por SHA-256 y 119 referencias comerciales sin copia. Este repositorio es **público**. Muchas de esas obras pueden leerse gratis pero no redistribuirse, y dos archivos son documentos personales.

Al mismo tiempo, quien clone el repositorio y la integración continua deben poder construir el libro sin tener la biblioteca.

## Decisión

1. **La biblioteca no se copia, no se mueve y no se modifica.** Se localiza subiendo por el árbol de directorios hasta encontrar `CATALOGO_MAESTRO.json`, o con `BIBLIOTECA_RAIZ`. El acceso es siempre de lectura.
2. **El repositorio contiene una instantánea derivada** en `datos/instantanea/`: solo metadatos, sin rutas absolutas, una entrada por línea para que los cambios se lean en un *diff*. La acompaña `sello.json`, con los SHA-256 de los archivos maestros y de la propia instantánea.
3. **La construcción tiene dos modos**, y el registro dice siempre cuál se ha usado:
   - *Completo* (hay biblioteca): valida los JSON maestros con Zod, comprueba en disco la existencia, el tamaño y el SHA-256 de cada archivo, regenera la instantánea y falla si no coincide con la versionada.
   - *Instantánea* (no la hay): valida el esquema, el sello y la integridad referencial.
4. **Los documentos locales se sirven solo en la máquina de quien los tiene.** El servidor escucha en `127.0.0.1`, únicamente entrega rutas que figuran en el catálogo y envía los HTML de terceros con `Content-Security-Policy: sandbox`.
5. **Una guardia automática** (`pnpm guardia`) impide que un PDF, una ruta personal o una credencial entren en un commit.

El texto del grafo original está escrito sin tildes. La corrección vive aparte, en `datos/ortografia/`, y la construcción exige que **al quitar los diacríticos el texto corregido sea idéntico al original**: así puede arreglarse la ortografía sin poder alterar el contenido.

## Alternativas descartadas

- **Git LFS o *submodule* con la biblioteca.** Técnicamente posible, legalmente no.
- **Descargar cada obra al construir.** Fragilidad, carga para servidores ajenos y enlaces que caducan.
- **Validar solo en local.** La integración continua no podría detectar identificadores rotos.

## Consecuencias

Hay que regenerar la instantánea cuando cambien los maestros; si se olvida, la construcción completa falla y lo dice. Quien no tenga la biblioteca ve la ficha y el enlace oficial de cada obra, no el documento.
