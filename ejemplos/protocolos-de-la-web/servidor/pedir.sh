#!/usr/bin/env bash
# pedir.sh [sin-cuidado] -- opciones de curl y rutas
modo=$1 && shift
python3 servidor.py "$modo" &
servidor=$!
trap 'kill $servidor' EXIT
until curl -s -o /dev/null http://127.0.0.1:8080/; do sleep 0.05; done
for ruta in "$@"; do
  echo "== $ruta"
  # shellcheck disable=SC2086
  curl -s --path-as-is -w '[%{http_code}, %{content_type}]\n' ${METODO:-} "http://127.0.0.1:8080$ruta"
done
