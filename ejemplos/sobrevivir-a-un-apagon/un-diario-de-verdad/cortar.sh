export LC_ALL=C.UTF-8 E2FSPROGS_FAKE_TIME=1700000000

# llega <de qué disco> <bloques>: esos bloques se escriben antes del corte.
llega() {
    for bloque in ${2//,/ }; do
        dd if="$1.img" of=disco.img bs=4096 skip="$bloque" seek="$bloque" count=1 conv=notrunc status=none
    done
}

# Vuelve la corriente: e2fsck repasa el diario y se mira qué hay en nota.txt.
encender() {
    cp disco.img encendido.img
    e2fsck -fy encendido.img > informe.txt 2>&1
    debugfs -R 'cat /apuntes/nota.txt' encendido.img 2> /dev/null |
        tr '\0' '0' | cut -c 1-15 | uniq | sed 's/^0*$/ceros/' | paste -sd ','
}
