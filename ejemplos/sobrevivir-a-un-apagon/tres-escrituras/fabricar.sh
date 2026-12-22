export SOURCE_DATE_EPOCH=1700000000 E2FSPROGS_FAKE_TIME=1700000000
umask 022
repetir() { for _ in $(seq "$2"); do echo "$1"; done; }

# nota.txt ocupa un bloque justo. Después se guarda una carta y se borra.
mkdir -p raiz/apuntes
repetir antiguo 512 > raiz/apuntes/nota.txt
repetir 'clave Ana: 4821' 256 > carta.txt
touch -d @1700000000 raiz/apuntes/* raiz/apuntes raiz
ID=00000000-0000-0000-0000-000000000064
mke2fs -q -t ext2 -b 4096 -I 256 -N 16 -m 0 -O none,filetype \
    -U $ID -E hash_seed=$ID,root_owner=1000:1000 -d raiz antes.img 64
debugfs -w -R 'write carta.txt carta.txt' antes.img > /dev/null 2>&1
debugfs -w -R 'rm carta.txt' antes.img > /dev/null 2>&1

# El mismo disco cuando ya se ha añadido a nota.txt un segundo bloque, el 12.
cp antes.img despues.img
repetir moderno 512 > nuevo.txt
dd if=nuevo.txt of=despues.img bs=4096 seek=12 conv=notrunc status=none
debugfs -w -f - despues.img > /dev/null 2>&1 <<'FIN'
setb 12
ssv free_blocks_count 51
set_bg 0 free_blocks_count 51
sif /apuntes/nota.txt block[1] 12
sif /apuntes/nota.txt size 8192
sif /apuntes/nota.txt blocks 16
FIN
