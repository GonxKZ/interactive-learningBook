export SOURCE_DATE_EPOCH=1700000000
mkdir -p trozos
for cuantos in 4 10; do
    for i in $(seq 0 $((cuantos - 1))); do   # un bloque sí y otro no
        head -c 4096 /dev/zero | tr '\0' x |
            dd of=trozos/de-$cuantos bs=4096 seek=$((2 * i)) conv=notrunc status=none
    done
done
mke2fs -q -F -t ext4 -b 4096 -d trozos sueltos.img 32M
for cuantos in 4 10; do
    echo "== $cuantos trozos sueltos"
    debugfs -R "stat /de-$cuantos" sueltos.img 2> /dev/null | sed -n '/^EXTENTS:/,$p'
done
