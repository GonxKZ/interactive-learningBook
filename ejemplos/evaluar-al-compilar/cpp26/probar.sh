echo '            GCC 23    GCC 26    Clang 23  Clang 26'
for f in colocar sin_tipo lanzar; do
    printf '%-11s' "$f"
    for c in 'g++ 23' 'g++ 26' 'clang++ 23' 'clang++ 26'; do
        ${c% *} -std=c++${c#* } -c $f.cpp 2>/dev/null &&
            printf '   sí     ' || printf '   no     '
    done
    echo
done
