# Por elemento y con 100 000 elementos.
cuenta() {  # programa, qué función, qué se enseña y con qué nombre
    valgrind --tool=callgrind --cache-sim=yes --branch-sim=yes \
        --toggle-collect="$2(*" --callgrind-out-file=cuenta \
        ./$1 ${2#mide_} >/dev/null 2>&1
    awk -v que="${4:-${2#mide_}}" -v modo=$3 '
        /^events/ { for (i = 2; i <= NF; i++) n[i] = $i }
        /^summary/ { for (i = 2; i <= NF; i++) v[n[i]] = $i
            if (modo == "lecturas")
                printf "  %-26s%6.1f%15.1f\n", que, v["Dr"] / 1e5, v["Ir"] / 1e5
            else
                printf "%-16s%13.1f%17d\n", que, v["Ir"] / 1e5, v["Bcm"]
        }' cuenta
}
if [ $1 = fantasmas ]; then
    # La misma clase con un cambio de cada vez.
    sed 's/float \*x, \*vx;/float *__restrict x, *__restrict vx;/
        s/^    std::uint8_t\* visible;/    std::uint8_t* __restrict visible;/' \
        fantasma.cpp > punteros.cpp
    sed 's/std::uint8_t/bool/g' fantasma.cpp > con_bool.cpp
    sed 's/void avanza() {/void avanza() __restrict {/' fantasma.cpp > este.cpp
    echo "                          lecturas  instrucciones"
    for con in -O2 -O3; do
        echo "$con"
        for cual in fantasma punteros con_bool este; do
            g++ -std=c++23 $con $cual.cpp -o $cual
        done
        cuenta fantasma mide_miembros lecturas "miembros"
        cuenta punteros mide_miembros lecturas "restrict en los punteros"
        cuenta con_bool mide_miembros lecturas "bool en vez de uint8_t"
        cuenta este mide_miembros lecturas "restrict en this"
        cuenta fantasma mide_copias lecturas "copias"
    done
else
    echo "                instrucciones  saltos fallados"
    for cual in mueve llama apaga_a_veces apaga_siempre busca suma \
        suma_en_ocho arrastra; do
        cuenta usar $cual saltos
    done
fi
