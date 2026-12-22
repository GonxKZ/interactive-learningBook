export LC_ALL=C.UTF-8 E2FSPROGS_FAKE_TIME=1700000000
medir() {   # tipo, tamaño en MiB y, si se quiere, cuántos inodos
    rm -f disco.img
    mke2fs -q -t "$1" -b 4096 ${3:+-N $3} disco.img "$2M"
    libre=$(debugfs -R 'ffb 1 7000' disco.img 2> /dev/null | grep -oE '[0-9]+' | head -n 1)
    debugfs -w -R "setb $libre" disco.img 2> /dev/null
    strace -o traza.txt -e trace=pread64 e2fsck -fn disco.img > informe.txt 2>&1
    leido=$(awk -F= '/^pread64/ { suma += $NF } END { print int(suma / 1024) }' traza.txt)
    inodos=$(dumpe2fs -h disco.img 2> /dev/null | awk '/^Inode count/ { print $3 }')
    echo "$1 de $2 MiB con $inodos inodos: $(grep -c 'differences' informe.txt) error, $leido KiB leídos"
}
