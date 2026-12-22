# Uso: contar.sh <bytes de un bloque> <tamaño del archivo>...
bloque=$1
shift
for bytes in "$@"; do
    rm -rf raiz disco.img
    mkdir raiz
    head -c "$bytes" /dev/zero | tr '\0' x > raiz/f
    mke2fs -q -F -t ext2 -b "$bloque" -m 0 -N 16 -d raiz disco.img 80M
    total=$(debugfs -R 'stat /f' disco.img 2>/dev/null | sed -n 's/^TOTAL: //p')
    echo "$bytes bytes: ${total:-0} bloques"
done
