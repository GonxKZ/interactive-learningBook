mkdir raiz
head -c 8M /dev/zero | tr '\0' x > raiz/f
for tipo in ext2 ext4; do
    mke2fs -q -F -t $tipo -b 4096 -d raiz $tipo.img 32M
    echo "== $tipo"
    debugfs -R 'stat /f' $tipo.img 2>/dev/null | sed -n '/^BLOCKS:/,$p;/^EXTENTS:/,$p'
done
