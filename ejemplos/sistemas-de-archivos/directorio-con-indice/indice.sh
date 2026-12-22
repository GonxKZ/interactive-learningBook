export LC_ALL=C.UTF-8 SOURCE_DATE_EPOCH=1700000000 E2FSPROGS_FAKE_TIME=1700000000
mkdir -p raiz/muchos
(cd raiz/muchos && seq -f 'archivo-%05g' 1 5000 | xargs touch)
ID=00000000-0000-0000-0000-000000000064
mke2fs -q -t ext4 -b 4096 -N 8000 -U $ID -E hash_seed=$ID -d raiz disco.img 32M
e2fsck -fyD disco.img > /dev/null 2>&1   # -D vuelve a escribir los directorios, con su índice
bytes=$(debugfs -R 'stat /muchos' disco.img 2> /dev/null | grep -oE 'Size: [0-9]+' | head -n 1 | grep -oE '[0-9]+')
echo "el directorio ocupa $((bytes / 4096)) bloques"
debugfs -R 'htree_dump /muchos' disco.img 2> /dev/null | grep -E 'count|Entry #' | head -n 6
