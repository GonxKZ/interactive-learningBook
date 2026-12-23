# Cien ejecuciones del mismo programa. En cuántas avisa.
avisa=0
for vez in $(seq 100); do
    ./escapa 2> /dev/null || avisa=$((avisa + 1))
done
echo "avisa en $avisa de 100"
