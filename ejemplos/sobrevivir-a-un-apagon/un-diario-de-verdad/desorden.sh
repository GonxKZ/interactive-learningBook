. ./cortar.sh
for diario in todo con-suma; do
    cp antes.img disco.img
    llega $diario 0,10,11,12,13,14,15,17
    echo "$diario: $(encender)"
    grep -i 'corrupt' informe.txt
done
exit 0
