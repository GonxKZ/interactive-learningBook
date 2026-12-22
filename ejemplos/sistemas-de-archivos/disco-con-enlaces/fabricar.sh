export SOURCE_DATE_EPOCH=1700000000
umask 022

mkdir -p raiz/apuntes
echo hola > raiz/apuntes/nota.txt
seq 1 13000 > raiz/apuntes/numeros.txt
ln raiz/apuntes/nota.txt raiz/apuntes/idea.txt
ln -s apuntes/nota.txt raiz/hoy
touch -h -d @1700000000 raiz/hoy raiz/apuntes/* raiz/apuntes raiz

ID=00000000-0000-0000-0000-000000000064
mke2fs -q -t ext2 -b 4096 -I 256 -N 32 -m 0 -O none,filetype \
       -U $ID -E hash_seed=$ID,root_owner=1000:1000 -d raiz disco.img 64
