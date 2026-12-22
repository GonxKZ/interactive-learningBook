export SOURCE_DATE_EPOCH=1700000000 E2FSPROGS_FAKE_TIME=1700000000
umask 022
repetir() { for _ in $(seq "$2"); do echo "$1"; done; }

# Un ext2, sin diario. El texto nuevo ya está entero en el disco, con el nombre de paso.
mkdir -p raiz
repetir antiguo 512 > diario.txt
repetir moderno 512 > diario.tmp
touch -d @1700000000 diario.txt diario.tmp raiz
ID=00000000-0000-0000-0000-000000000064
mke2fs -q -t ext2 -b 4096 -I 256 -N 16 -m 0 -O none,filetype \
    -U $ID -E hash_seed=$ID,root_owner=1000:1000 -d raiz antes.img 64
debugfs -w -R 'write diario.txt diario.txt' antes.img > /dev/null 2>&1
debugfs -w -R 'write diario.tmp diario.tmp' antes.img > /dev/null 2>&1

# El mismo disco cuando ya se ha hecho rename("diario.tmp", "diario.txt").
cp antes.img despues.img
debugfs -w -f - despues.img > /dev/null 2>&1 <<'FIN'
rm diario.txt
ln diario.tmp diario.txt
unlink diario.tmp
FIN
