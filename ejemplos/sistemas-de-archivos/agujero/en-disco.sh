export SOURCE_DATE_EPOCH=1700000000
mkdir -p raiz
cp hueco.dat raiz/
for tipo in ext2 ext4; do
    mke2fs -q -F -t $tipo -b 4096 -d raiz $tipo.img 16M
    echo "== $tipo"
    debugfs -R 'stat /hueco.dat' $tipo.img 2> /dev/null | sed -n '/^BLOCKS:/,/^TOTAL/p;/^EXTENTS:/,$p'
done
