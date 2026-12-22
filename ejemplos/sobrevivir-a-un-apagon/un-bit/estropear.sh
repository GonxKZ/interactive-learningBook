export LC_ALL=C.UTF-8
mkdir -p raiz
echo 'saldo de Ana: 1000 euros' > raiz/saldo.txt
mke2fs -q -t ext4 -b 4096 -d raiz disco.img 16M
leer() { debugfs -R "cat /saldo.txt" disco.img 2> /dev/null; }

leer
echo "huella antes:   $(leer | sha256sum | cut -c 1-16)"

# El 1 es el byte 0x31 y el 9 es 0x39: se distinguen en un bit.
donde=$(grep -abo '1000 euros' disco.img | head -n 1 | cut -d : -f 1)
printf 9 | dd of=disco.img bs=1 seek="$donde" conv=notrunc status=none

e2fsck -fn disco.img > informe.txt 2>&1
echo "e2fsck termina con $?: $(tail -n 1 informe.txt)"
leer
echo "huella después: $(leer | sha256sum | cut -c 1-16)"
