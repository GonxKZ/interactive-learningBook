llega() {
    for bloque in "$@"; do
        dd if=despues.img of=disco.img bs=4096 skip="$bloque" seek="$bloque" count=1 conv=notrunc status=none
    done
}
leer() {
    debugfs -R "cat /$1" disco.img 2> /dev/null | uniq | grep . || echo 'no existe'
}

printf '%-28s %-12s %s\n' 'llegan al disco' 'diario.txt' 'diario.tmp'
for cuales in nada mapas directorio inodo directorio+mapas inodo+mapas directorio+inodo directorio+inodo+mapas; do
    cp antes.img disco.img
    case $cuales in *mapas*) llega 0 1 2 3 ;; esac
    case $cuales in *inodo*) llega 4 ;; esac
    case $cuales in *directorio*) llega 5 ;; esac
    e2fsck -fy disco.img > quejas-$cuales.txt 2>&1
    printf '%-28s %-12s %s\n' "$cuales" "$(leer diario.txt)" "$(leer diario.tmp)"
done
