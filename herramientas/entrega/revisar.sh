#!/usr/bin/env bash
# Lo que tiene que cumplir una rama antes de darla por acabada, mirando solo lo que cambia respecto a `main`.
# Desde la raíz del repositorio:
#   herramientas/entrega/revisar.sh texto     el formato, el contenido, la prosa y las pruebas de lo que cambia
#   herramientas/entrega/revisar.sh codigo    los tipos y las normas de estilo del código
# Dice «LISTO» o lo que falta. En GitHub la lanza entrega.yml, sin abrir un PR.
set -uo pipefail
base=$(git merge-base origin/main HEAD) || exit 1
git diff --quiet "$base" HEAD && { echo '✗ no cambia nada respecto a main, así que no hay nada que dar por listo'; exit 1; }
mapfile -t cambian < <(git diff --name-only --no-renames --diff-filter=AM "$base" HEAD | grep -E '\.(ts|tsx|astro|mjs|json|md|mdx|css)$')
mal=0
pasa() { # qué se mira, orden…
  local que=$1; shift
  echo "::group::$que"
  "$@"; local salida=$?
  echo '::endgroup::'
  [ "$salida" = 0 ] || { echo "✗ $que"; mal=1; }
}

if [ "${1:-texto}" = codigo ]; then
  pasa 'los tipos' pnpm tipos
  mapfile -t codigo < <(printf '%s\n' "${cambian[@]}" | grep -E '\.(ts|tsx|astro)$')
  [ "${#codigo[@]}" = 0 ] || pasa 'las normas del código' \
    node --max-old-space-size=8192 node_modules/eslint/bin/eslint.js --max-warnings 0 --no-warn-ignored "${codigo[@]}"
else
  pasa 'el contenido del libro' pnpm contenido:comprobar
  pasa 'la prosa' pnpm prosa
  if [ "${#cambian[@]}" -gt 0 ]; then
    pasa 'el formato' node_modules/.bin/prettier --check --ignore-unknown "${cambian[@]}"
    pasa 'los descuidos que paran la construcción' node herramientas/entrega/sueltos.ts "${cambian[@]}"
  fi
  # Cuáles son lo decide el programa, siguiendo quién usa lo que cambia. Si son muchas las reparte, y las pasa entrega.yml.
  node herramientas/entrega/pruebas.ts || mal=1
fi
[ "$mal" = 0 ] || exit 1
echo "LISTO $(git rev-parse --short=9 HEAD)"
