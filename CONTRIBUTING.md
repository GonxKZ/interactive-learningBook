# Cómo trabajamos

## Ramas y Pull Requests

`main` está siempre en estado publicable y nadie escribe en ella directamente. Todo cambio, por pequeño que sea, sigue el mismo camino:

1. **Rama corta** desde `main`, con el mismo tipo que sus commits por delante: `feat/lab03-memoria-virtual`, `feat/v4-tipos`, `fix/foco-cajon`, `docs/adr-busqueda`.
2. **Commits atómicos.** Un commit es un cambio lógico que se entiende, se prueba y se revierte por sí solo.
3. **Pull Request** con la plantilla rellena: qué cambia, por qué y cómo se ha comprobado, con resultados reales.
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
| Mutación | `pnpm mutacion` | Las pruebas detectan errores de verdad, no solo ejecutan líneas |

`pnpm verificar` ejecuta todo lo que bloquea una fusión.

### Dos clases de prueba

- `*.prueba.ts` fija **ejemplos**: para esta entrada, esta salida.
- `*.propiedades.ts` fija **leyes** que deben cumplirse para cualquier entrada que genere fast-check: «liberar todo lo reservado deja el montículo como estaba», «dos traducciones de la misma página dan el mismo marco».

Un motor de simulación sin propiedades está a medio probar: los ejemplos comprueban lo que se nos ocurrió; las propiedades, lo que no.

## Rigor del contenido

- Cada afirmación normativa, histórica o cuantitativa cita una entrada real del catálogo. Los identificadores se validan al construir.
- Los resultados de compiladores y mediciones se **generan ejecutando**, nunca se escriben a mano.
- Si algo es una simplificación, lo dice y marca dónde deja de ser cierta.
