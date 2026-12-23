# Junta las rondas por la columna $1 y pone una cabecera a la tabla.
POR=$1 TITULOS=$2 OPCIONES=$3
{
    echo "$TITULOS"
    sort -n -k"$POR,$POR" -k2,2 | awk -v POR="$POR" $OPCIONES -f resumen.awk
} | awk '{ printf "%-8s", $1; for (i = 2; i <= NF; i++) printf "%9s", $i
           print "" }'
