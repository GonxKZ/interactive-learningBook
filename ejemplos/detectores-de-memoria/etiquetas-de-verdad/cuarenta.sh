#!/bin/sh
# Lee la nota cuarenta veces, siempre con 300 MB de por medio, y cuenta en cuántas avisa HWASan.
export HWASAN_OPTIONS=symbolize=0    # sin buscar los números de línea va más deprisa
avisa=0
: >informes
for vez in $(seq 40); do
    ./nota 300 >salida 2>&1 || avisa=$((avisa + 1))
    grep -o 'tags: [0-9a-f]*/[0-9a-f]*' salida >>informes
done
echo "avisa $avisa veces de 40"
echo "etiquetas del puntero: $(cut -c7-8 informes | sort -u | paste -sd' ')"
