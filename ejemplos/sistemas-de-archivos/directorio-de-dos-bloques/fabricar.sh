export SOURCE_DATE_EPOCH=1700000000
umask 022

mkdir -p raiz/muchos
for n in $(seq 100 399); do
    echo "soy el $n" > raiz/muchos/archivo-$n
done
touch -d @1700000000 raiz/muchos/* raiz/muchos raiz
mke2fs -q -t ext2 -b 4096 -I 256 -N 400 -m 0 -O none,filetype -d raiz disco.img 1024
