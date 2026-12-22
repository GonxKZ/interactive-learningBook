export LC_ALL=C.UTF-8 SOURCE_DATE_EPOCH=1700000000 E2FSPROGS_FAKE_TIME=1700000000
umask 022
repetir() { for _ in $(seq "$2"); do echo "$1"; done; }
poner() { dd if="$1" of="$2" bs=4096 seek=1037 conv=notrunc status=none; }

# Un ext3, que es un ext2 con diario, con nota.txt de un bloque. En el 1037, libre, queda una carta borrada.
mkdir -p raiz/apuntes
repetir antiguo 512 > raiz/apuntes/nota.txt
repetir 'clave Ana: 4821' 256 > carta.txt
touch -d @1700000000 raiz/apuntes/* raiz/apuntes raiz
ID=00000000-0000-0000-0000-000000000064
mke2fs -q -t ext3 -b 4096 -I 256 -N 16 -m 0 -J size=4 -O none,filetype,has_journal \
    -U $ID -E hash_seed=$ID,root_owner=1000:1000 -d raiz antes.img 4096
poner carta.txt antes.img

# Cómo tiene que quedar: nota.txt con un segundo bloque, el 1037.
cp antes.img despues.img
repetir moderno 512 > nuevo.txt
poner nuevo.txt despues.img
debugfs -w -f - despues.img > /dev/null 2>&1 <<'FIN'
setb 1037
ssv free_blocks_count 3058
set_bg 0 free_blocks_count 3058
sif /apuntes/nota.txt block[1] 1037
sif /apuntes/nota.txt size 8192
sif /apuntes/nota.txt blocks 16
FIN

# apuntar <disco> <opciones> <bloques>: escribe esos bloques en el diario y no toca su sitio.
apuntar() {
    cp antes.img "$1"
    for bloque in ${3//,/ }; do
        dd if=despues.img bs=4096 skip="$bloque" count=1 status=none
    done > cambios
    printf 'jo %s\njw -b %s cambios\njc\n' "$2" "$3" | debugfs -w -f - "$1" > /dev/null 2>&1
}
apuntar todo.img '' 0,1,2,4,1037
apuntar con-suma.img '-c -v 2' 0,1,2,4,1037
apuntar metadatos.img '' 0,1,2,4
