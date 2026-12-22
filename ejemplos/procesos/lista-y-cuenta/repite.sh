# La misma orden mil veces, cada una en una carpeta recién hecha, y cuántas veces sale cada número.
mkdir pruebas && cd pruebas
for i in $(seq 1000); do
    mkdir $i && cd $i
    ls | wc -l > cuenta.txt
    cat cuenta.txt
    cd ..
done | sort | uniq -c
