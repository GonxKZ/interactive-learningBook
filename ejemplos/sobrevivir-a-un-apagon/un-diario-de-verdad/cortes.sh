. ./cortar.sh
cp antes.img disco.img
llega todo 0,10 # «hay algo pendiente» y «el diario empieza aquí»
printf '%-16s corte antes del bloque 11\n' "$(encender)"

while read -r origen bloque que; do
    llega "$origen" "$bloque"
    printf '%-16s corte tras el bloque %s, %s\n' "$(encender)" "$bloque" "$que"
done <<'FIN'
todo 11 lista de lo que viene
todo 12 copia del superbloque
todo 13 copia de los descriptores de grupo
todo 14 copia del mapa
todo 15 copia del inodo
todo 16 copia de los datos
todo 17 confirmación
despues 1 los descriptores, en su sitio
despues 2 el mapa, en su sitio
despues 4 el inodo, en su sitio
despues 1037 los datos, en su sitio
FIN
