#!/usr/bin/env bash
# Lo que tiene que cumplir una rama antes de darla por acabada, mirando solo lo que cambia respecto a `main`.
# Desde la raíz del repositorio:
#   herramientas/entrega/revisar.sh texto     el formato, el contenido, la prosa, los simuladores y los dibujos
#   herramientas/entrega/revisar.sh codigo    los tipos y las normas de estilo del código
# Dice «LISTO» o lo que falta. En GitHub la lanza entrega.yml, sin abrir un PR.
set -uo pipefail
base=$(git merge-base origin/main HEAD) || exit 1
mapfile -t cambian < <(git diff --name-only --diff-filter=AMR "$base" | grep -E '\.(ts|tsx|astro|mjs|json|md|mdx|css)$')
[ "${#cambian[@]}" -gt 0 ] || { echo 'No cambia nada respecto a main.'; exit 0; }
mal=0
pasa() { # qué se mira, orden…
  local que=$1; shift
  echo "::group::$que"
  "$@"; local salida=$?
  echo '::endgroup::'
  [ "$salida" = 0 ] || { echo "✗ $que"; mal=1; }
}
# Los nombres que saca una expresión de los archivos que cambian, separados por una barra.
de() { printf '%s\n' "${cambian[@]}" | sed -nE "s#$1#\1#p" | sort -u; }
une() { paste -sd'|'; }
prueba() { node_modules/.bin/vitest run "$@" --passWithNoTests --testTimeout=240000; }

if [ "${1:-texto}" = codigo ]; then
  pasa 'los tipos' pnpm tipos
  mapfile -t codigo < <(printf '%s\n' "${cambian[@]}" | grep -E '\.(ts|tsx|astro)$')
  [ "${#codigo[@]}" = 0 ] || pasa 'las normas del código' \
    node --max-old-space-size=8192 node_modules/eslint/bin/eslint.js --max-warnings 0 --no-warn-ignored "${codigo[@]}"
else
  pasa 'el formato' node_modules/.bin/prettier --check --ignore-unknown "${cambian[@]}"
  pasa 'el contenido del libro' pnpm contenido:comprobar
  pasa 'la prosa' pnpm prosa
  pasa 'los descuidos que paran la construcción' node herramientas/entrega/sueltos.ts "${cambian[@]}"

  # De los simuladores, sus motores con mil casos y lo que promete toda mesa.
  mapfile -t motores < <(de '^(src/domain/(instrumentos/[^/]+|laboratorios/[^/]+/[^/]+))/.*')
  if [ "${#motores[@]}" -gt 0 ]; then
    mesas=$(de '^src/domain/(instrumentos/[^/]+|laboratorios/[^/]+/[^/.]+)/.*' | sed -E 's#^(instrumentos|laboratorios)/##' | paste -sd,)
    pasa 'los motores de los simuladores' \
      env CASOS=1000 MESAS_DE_LA_MUTACION="$mesas" node_modules/.bin/vitest run "${motores[@]}" \
      pruebas/laboratorio/mesas.propiedades.ts --passWithNoTests --testTimeout=240000
  fi
  vistas=$(printf '%s\n' "${cambian[@]}" | sed -nE 's#^src/ui/(instrumentos|laboratorios)/((lab[0-9]+/)?[^/]+)/.*#\2#p' | sort -u | une)
  [ -z "$vistas" ] || pasa 'lo que enseñan los dibujos' prueba pruebas/laboratorio/vistas -t "($vistas) "

  [ -z "$(de '^contenido/ontologia/([^/]+)\.ts$')" ] || pasa 'los términos del glosario' \
    prueba pruebas/editorial/ontologia.prueba.ts

  # De las figuras, solo las que cambian, por su nombre.
  piezas=$(printf '%s\n' "${cambian[@]}" | sed -nE 's#^contenido/(disecciones|tablas)/([^/]+)\.ts$#\2#p' | sort -u | une)
  [ -z "$piezas" ] || pasa 'las disecciones y las tablas' \
    prueba src/ui/anatomia/disecciones.prueba.ts pruebas/editorial/tablas.prueba.ts -t "($piezas)"
  laminas=$(de '^contenido/laminas/([^/]+)/.*' | une)
  [ -z "$laminas" ] || pasa 'las láminas' prueba pruebas/laminas -t "($laminas|calla un recorrido)"
  # Y enteras, las pruebas que cambian y las propias de esas láminas, que no llevan su nombre en el título.
  mapfile -t propias < <({
    printf '%s\n' "${cambian[@]}" | grep -E '\.prueba\.tsx?$'
    de '^contenido/laminas/([^/]+)/.*' | sed -E 'p; s/^lam-//' | sed 's#.*#pruebas/laminas/&.prueba.ts#' | xargs -r ls -d 2>/dev/null
  } | sort -u)
  [ "${#propias[@]}" = 0 ] || pasa 'las pruebas que cambian' prueba "${propias[@]}"
  ejecuciones=$(de '^ejemplos/(.+)/ejecucion\.json$' | une)
  [ -z "$ejecuciones" ] || pasa 'los programas paso a paso' \
    prueba src/ui/evidencia/ejecucion/libro.prueba.ts -t "($ejecuciones) "
  [ -z "$(de '^contenido/ecuaciones/([^/]+)\.ts$')" ] || pasa 'las fórmulas' \
    prueba pruebas/editorial/linea-con-numeros.prueba.ts pruebas/contenido/formulas.prueba.ts
fi
[ "$mal" = 0 ] || exit 1
echo "LISTO $(git rev-parse --short=9 HEAD)"
