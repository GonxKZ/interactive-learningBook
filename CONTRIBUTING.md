# Cómo trabajamos

## Ramas y Pull Requests

`main` está siempre en estado publicable y nadie escribe en ella directamente. Todo cambio, por pequeño que sea, sigue el mismo camino:

1. **Rama corta** desde `main`, con el mismo tipo que sus commits por delante: `feat/lab03-memoria-virtual`, `feat/v4-tipos`, `fix/foco-cajon`, `docs/adr-busqueda`.
2. **Commits atómicos.** Un commit es un cambio lógico que se entiende, se prueba y se revierte por sí solo.
3. **Pull Request** con la plantilla rellena: qué cambia, por qué y cómo se ha comprobado, con resultados reales. Si tu rama sale de otra que aún no está en `main`, ábrelo contra esa otra (`gh pr create --base <rama>`): la revisión mira entonces solo lo tuyo. La CI no lo comprueba hasta que su base es `main`, y empieza sola cuando GitHub la cambia al fusionar y borrar la otra rama.
4. **Revisión** de alguien distinto de quien lo escribió, contra el encargo y contra la calidad.
5. **Fusión con *merge commit*** cuando la CI está en verde. No aplastamos (*squash*): se perderían los commits atómicos.

Cuando varias personas trabajan a la vez, cada paquete de trabajo tiene su propio árbol de trabajo y sus propios directorios:

```sh
git worktree add .worktrees/lab03 -b feat/lab03-memoria-virtual origin/main
```

## Mensajes de commit

[Conventional Commits](https://www.conventionalcommits.org/es/) en español llano, en presente y sin punto final. Quien lea el historial dentro de un año debe entender cada línea sin conocer los nombres internos del proyecto:

```
feat(lab03): simula fallos de página por copia en escritura

El lector podía provocar un fallo menor por demanda cero, pero no ver por qué
`fork` es barato. Ahora la escritura en una página compartida duplica el marco.
```

Tipos admitidos, los habituales y ninguno más: `feat`, `fix`, `docs`, `test`, `refactor`, `perf`, `style`, `build`, `ci`, `chore`, `revert`.

La autoría es única: no se admiten tráileres `Co-Authored-By` ni firmas de herramientas. Los mensajes los comprueban el gancho `commit-msg` y la CI; los nombres de rama, el gancho `pre-push` y la CI.

## Qué se exige a cada cambio

| Comprobación | Orden | Qué garantiza |
|---|---|---|
| Publicación | `pnpm guardia` | Ningún archivo de la biblioteca, dato personal o credencial llega al repositorio |
| Formato | `pnpm formato:comprobar` | Un único estilo |
| Tipos | `pnpm tipos` | Modo estricto; el dominio compila sin DOM ni Node |
| Arquitectura | `pnpm lint` | Las dependencias entre capas apuntan hacia dentro |
| Pruebas | `pnpm pruebas` | Ejemplos concretos y propiedades generales |
| Construcción | `pnpm pruebas:construccion` | Un libro pequeño se publica bien y uno con errores no se publica |
| Navegador | `pnpm navegador` | Lo que depende de Chrome, probado en Chrome |
| Mutación | `pnpm mutacion --desde origin/main` | Las pruebas detectan al menos el 75 % de los errores que se introducen a propósito en cada archivo |

`pnpm verificar` ejecuta todo eso menos la mutación, que tarda más y se pasa aparte. En un PR la pasa la CI cuando alguien lo ha revisado y le pone la etiqueta `revisado`. Hasta entonces, «Lista para fusionar» sale en rojo si el PR toca lógica. Las pruebas de navegador usan el Chrome instalado en la máquina.

### Lo mismo, sin repetir lo que ya pasó

`pnpm rapido` hace los pasos de `pnpm verificar` y la construcción del libro, y se salta lo que ya pasó con el mismo contenido. Recuerda qué archivos leyó cada comprobación la última vez que salió bien, y la repite si alguno ha cambiado. Lo recordado está en `.git/estratos-comprobado` y sirve para todos los árboles de trabajo. La primera vez tarda como la comprobación entera.

- `pnpm rapido --plan` dice qué repetiría, sin hacerlo.
- `pnpm rapido --arreglar` da formato antes de empezar.
- `pnpm rapido --sin-memoria` lo comprueba todo otra vez.
- `pnpm rapido --sin-libro` deja sin hacer lo que construye páginas, que tarda minutos y depende de casi todo el libro. Dice qué falta y sale con 2, porque eso está sin comprobar.

No sabe nada del reloj ni del azar. Una prueba de propiedades que pasó no se repite con otra semilla hasta que cambie algo de lo que lee. Con semillas nuevas prueban `pnpm verificar` y la CI.

Si añades un paso a `verificar` o a la CI, enséñaselo también a `herramientas/calidad/rapido.ts`; hay una prueba que falla mientras no lo hagas. Y si encuentras algo que la entera rechaza y la rápida no, añádelo a `herramientas/calidad/defectos-sembrados.ts`. Con `node herramientas/calidad/contraste-rapido.ts --solo <nombre>` se siembra ese defecto y se comparan las dos. La lista completa se pasa cada semana en la CI, junto con cambios al azar.

### Órdenes que todavía no funcionan

Varias partes del proyecto se escriben a la vez en ramas distintas. Para que no choquen al tocar `package.json`, sus órdenes y sus dependencias se declararon al principio. Hasta que se fusione la rama de cada una, estas terminan con un error porque su archivo no existe: `servir`, `visual`, `rendimiento`, `instantanea`, `ejemplos`, `ejecuciones`, `rayosx`, `mediciones`, `evidencia:comprobar` y `fuentes`.

### Dos clases de prueba

- `*.prueba.ts` fija **ejemplos**: para esta entrada, esta salida.
- `*.propiedades.ts` fija **leyes** que deben cumplirse para cualquier entrada que genere fast-check: «liberar todo lo reservado deja el montículo como estaba», «dos traducciones de la misma página dan el mismo marco».

Un motor de simulación sin propiedades está a medio probar. Los ejemplos comprueban lo que se nos ocurrió y las propiedades encuentran lo que no.

En un PR, las propiedades de todo el proyecto usan la misma semilla que en los demás, para que un fallo antiguo no frene un cambio que no lo toca. En `main` los casos son nuevos en cada pasada. Las que el PR añade o cambia se prueban además con mil casos nuevos. Antes de subir una, haz lo mismo: `CASOS=1000 pnpm pruebas ruta/del/archivo.propiedades.ts`.

## Rigor del contenido

- Cada afirmación normativa, histórica o cuantitativa cita una entrada real del catálogo. Los identificadores se validan al construir.
- Los resultados de compiladores y mediciones se **generan ejecutando**.
- Si algo es una simplificación, lo dice y marca dónde deja de ser cierta.

## Cómo suena el libro

Todo lo que lee el lector está escrito en español natural, sin jerga y sin los rasgos que delatan un texto generado por una máquina. Vale también para los botones, los mensajes de error y las fichas de las piezas. Las reglas, con ejemplos, están en [escribir con naturalidad](docs/guias/escribir-con-naturalidad.md).
