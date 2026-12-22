export SOURCE_DATE_EPOCH=1700000000
mkdir -p raiz
for letras in 59 60; do ln -s "$(head -c $letras /dev/zero | tr '\0' a)" raiz/de-$letras; done
mke2fs -q -t ext2 -b 4096 -d raiz disco.img 1M
for letras in 59 60; do
    echo "ruta de $letras bytes: $(debugfs -R "stat /de-$letras" disco.img 2> /dev/null | grep -oE 'Blockcount: [0-9]+')"
done
