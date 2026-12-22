llega() {
    for bloque in "$@"; do
        dd if=despues.img of=disco.img bs=4096 skip="$bloque" seek="$bloque" count=1 conv=notrunc status=none
    done
}

printf '%-20s %-11s %s\n' 'llegan al disco' 'e2fsck' 'nota.txt'
for cuales in nada datos mapa inodo mapa+datos inodo+datos mapa+inodo mapa+inodo+datos; do
    cp antes.img disco.img
    case $cuales in *mapa*) llega 0 1 2 ;; esac
    case $cuales in *inodo*) llega 4 ;; esac
    case $cuales in *datos*) llega 12 ;; esac
    if e2fsck -fn disco.img > quejas-$cuales.txt 2>&1; then estado=limpio; else estado='con errores'; fi
    contenido=$(debugfs -R 'cat /apuntes/nota.txt' disco.img 2> /dev/null | uniq | paste -sd ',')
    printf '%-20s %-11s %s\n' "$cuales" "$estado" "$contenido"
done
