#!/bin/sh
# Pide dos detectores en la misma compilación y apunta si el compilador lo acepta.
set -eu
acepta() { "$1" -std=c23 -fsanitize="$2" vacio.c -o vacio >/dev/null 2>&1; }

printf '%-22s %-6s %-6s\n' pareja gcc clang
for pareja in address,undefined thread,undefined memory,undefined \
              address,thread address,memory thread,memory; do
    printf '%-22s' "$pareja"
    for compilador in gcc clang; do
        if ! acepta "$compilador" "${pareja%,*}" || ! acepta "$compilador" "${pareja#*,}"
        then printf ' %-6s' 'falta'
        elif acepta "$compilador" "$pareja"
        then printf ' %-6s' 'sí'
        else printf ' %-6s' 'no'
        fi
    done
    echo
done
