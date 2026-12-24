# Prueba cada archivo con los dos compiladores, y además con la opción de GCC 16.
for c in "g++ -std=c++26" "clang++ -std=c++26"; do
    si=0 total=0
    for f in *.cpp; do
        total=$((total + 1))
        $c -fsyntax-only "$f" 2> /dev/null && si=$((si + 1))
    done
    echo "$c: compilan $si de $total"
done
g++ -std=c++26 -freflection -fsyntax-only alias.cpp 2>&1 | head -n 1
