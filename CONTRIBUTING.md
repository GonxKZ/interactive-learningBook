# Cómo trabajamos

Qué camino sigue un cambio, cómo se escriben las ramas y los mensajes, y qué tiene que cumplir antes de entrar en `main`. Si acabas de llegar, lee antes [de principio a fin](docs/guias/de-principio-a-fin.md), que enseña cómo encajan las piezas.

## El camino de un cambio

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/diagramas/un-cambio-oscuro.svg">
  <img src="docs/diagramas/un-cambio.svg" alt="El camino de un cambio en siete pasos. Una rama con su propia carpeta, el trabajo y sus pruebas, el Pull Request, la lectura de otra persona, las comprobaciones de GitHub, la fusión en main y, al final, la prueba de las pruebas. Si alguien encuentra un fallo, se vuelve al segundo paso." width="838">
</picture>

Lo que hay en `main` se puede publicar siempre, y nadie escribe ahí directamente. Todo cambio, por pequeño que sea, hace el mismo recorrido:

1. Sale de `main` en una rama corta, que empieza por el mismo tipo que llevarán sus commits. Si no puedes escribir en este repositorio, la rama va en [tu propia copia](#si-vienes-de-fuera).
2. Se escribe la prueba, se la ve fallar y después se escribe el cambio. Cada commit se entiende, se prueba y se puede deshacer por sí solo.
3. Se abre el Pull Request con la plantilla rellena: qué cambia, por qué y cómo se ha comprobado, con los resultados que han salido de verdad.
4. Lo lee alguien que no lo ha escrito y que intenta demostrar que está mal. Qué mira está en [cómo se revisa](docs/guias/revisar.md).
5. Con la lectura hecha y las comprobaciones en verde, se fusiona con un *merge commit*. La única que puede faltar es la mutación, que en un lote se pasa después. No se juntan los commits en uno (*squash*), porque se perdería por qué se dio cada paso.

Los nombres de las ramas son así:

```text
feat/lab03-memoria-virtual
fix/foco-del-cajon
docs/como-se-busca
```

Si tu rama sale de otra que todavía no está en `main`, abre el PR contra esa otra, con `gh pr create --base <rama>`. Quien lo lea verá solo lo tuyo. Las comprobaciones empiezan solas cuando la otra rama se fusiona y GitHub cambia la base.

### Si vienes de fuera

Haz una copia del repositorio en tu cuenta, sube allí la rama y abre el PR desde ella:

```sh
gh repo fork GonxKZ/interactive-learningBook --clone
cd interactive-learningBook
git switch -c fix/errata-en-la-dram
git push -u origin fix/errata-en-la-dram
gh pr create
```

La primera vez, alguien de aquí tiene que dar permiso para que empiecen las comprobaciones. Si solo quieres avisar de un error, no hace falta tocar nada: [cuéntalo en este formulario](https://github.com/GonxKZ/interactive-learningBook/issues/new?template=errata.yml).

### Una carpeta para cada trabajo

Cuando hay varios trabajos a la vez, cada uno tiene su propia copia del repositorio y no toca los archivos de los demás:

```sh
git worktree add .worktrees/lab03 -b feat/lab03-memoria-virtual origin/main
```

### Varios cambios juntos

Comprobar un PR ocupa unas veinte máquinas de GitHub durante cerca de media hora, y no hay más. Cuando hay varios acabados y leídos, se mezclan en una rama aparte, que se llama `test/lote-` y su número, y se comprueban todos de una vez. Al fusionarla, GitHub da por fusionado cada uno de ellos. Si uno falla, se saca y los demás siguen adelante ([ADR 0018](docs/adr/0018-comprobar-y-fusionar-por-lotes.md)).

## Los mensajes

Seguimos [Conventional Commits](https://www.conventionalcommits.org/es/), en español llano, en presente y sin punto final. Quien lea el historial dentro de un año tiene que entender cada línea sin conocer los nombres internos del proyecto:

```text
feat(lab03): simula fallos de página por copia en escritura

El lector podía provocar un fallo menor al tocar una página por primera vez,
pero no ver por qué `fork` es barato. Ahora la escritura en una página
compartida duplica el marco.
```

Los tipos son los de siempre: `feat`, `fix`, `docs`, `test`, `refactor`, `perf`, `style`, `build`, `ci`, `chore` y `revert`.

La única autoría que aparece es la de quien hace el commit. No se admiten líneas `Co-Authored-By` ni firmas de herramientas. Al confirmar y al subir, el repositorio comprueba los mensajes, los nombres de las ramas y que no se escape ningún documento de la biblioteca ni ningún dato personal.

## Lo que se pide a cada cambio

`pnpm verificar` pasa seguidas todas las comprobaciones que hacen falta antes de pedir una lectura. Tarda un buen rato, así que lo normal es lanzar las de tu parte y dejar el resto a GitHub. Cuáles son, qué garantiza cada una y cómo se lanza solo la que te interesa está en [las pruebas](docs/guias/pruebas.md).

Si cambias cómo funciona algo, cambia también su guía. Si lo que cambia es una decisión, escribe [un ADR](docs/adr/README.md): el problema que había, lo que se eligió, lo que se descartó y lo que cuesta.

## Rigor

Cada afirmación sobre una norma, una fecha o una cantidad cita una obra del catálogo, con su página. Los resultados de los compiladores y las medidas salen de ejecutar los programas. Y cuando algo es una simplificación, el texto lo dice y cuenta dónde deja de ser cierta.

## Cómo suena el libro

Lo que lee el lector está escrito en español natural, sin jerga y sin los rasgos que delatan un texto generado por una máquina. Vale también para los botones, los mensajes de error, las fichas de las piezas y esta documentación. Las reglas, con ejemplos, están en [escribir con naturalidad](docs/guias/escribir-con-naturalidad.md), y cómo tiene que ser lo que se dibuja y lo que se toca, en la [dirección visual](docs/guias/direccion-visual.md).
