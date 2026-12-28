# De cada pieza, si está su cabecera y cuánto vale su macro. $1 es el compilador, y la biblioteca es siempre libstdc++.
columna() { printf '%s' "$1"; printf '%*s' $(($2 - ${#1})) ''; }
echo "pieza                            documento  N5050         cabecera         ¿está?  macro: N5050   aquí"
while IFS='|' read -r pieza papel sitio cabecera macro valor; do
    if echo "#include <$cabecera>" | "$1" -std=c++26 -E -x c++ - > /dev/null 2>&1; then esta=sí; else esta=no; fi
    columna "$pieza" 33; columna "$papel" 11; columna "$sitio" 14; columna "$cabecera" 17; columna "$esta" 8; columna "$valor" 15
    printf '#include <version>\n%s\n' $macro | "$1" -std=c++26 -E -P -x c++ - | tail -n 1 | sed 's/^__.*/no/; s/L$//'
done < piezas.txt
