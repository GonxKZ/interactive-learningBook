#!/usr/bin/env bash
# Llamadas al sistema de un programa CGI entero, y de la escritura que hace falta.
QUERY_STRING=quien=Ana strace -f -o traza.txt python3 hora.py >/dev/null
echo "$(grep -vc -e '^[0-9]* +++' -e '^[0-9]* ---' traza.txt) llamadas al sistema en total"
echo "$(grep -c 'openat(' traza.txt) para abrir archivos"
echo "$(grep -c 'write(1,' traza.txt) para escribir la respuesta"
rm traza.txt
