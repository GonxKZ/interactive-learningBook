for modo in encima renombrando; do
    for muere_tras in 1 2 3 4 5; do
        rm -f diario.tmp
        echo 'el de antes' > diario.txt
        ./guardar $modo $muere_tras
        echo "$modo, muere tras $muere_tras: [$(cat diario.txt)]"
    done
done
