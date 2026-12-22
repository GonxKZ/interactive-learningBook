export LC_ALL=C.UTF-8 E2FSPROGS_FAKE_TIME=1700000000
: > vacio.txt
echo hola > lleno.txt
for clase in vacio lleno; do
    rm -f disco.img
    mke2fs -q -t ext2 -b 4096 disco.img 1M
    debugfs -w -R "write $clase.txt nota" disco.img > /dev/null 2>&1
    debugfs -w -R 'unlink nota' disco.img > /dev/null 2>&1   # quita el nombre y deja el inodo como está
    echo "== $clase.txt, sin nombre"
    e2fsck -fy disco.img 2> /dev/null | grep -iE 'unattached|connect'
    echo "en lost+found hay: $(debugfs -R 'ls -p /lost+found' disco.img 2> /dev/null | grep -o '#[0-9]*' || echo nada)"
done
