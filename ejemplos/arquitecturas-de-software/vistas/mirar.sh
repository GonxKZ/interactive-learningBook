# El mismo programa visto por el compilador, por el núcleo y por el ejecutable.
set -eu
B='g++ -std=c++23 -Wall -Wextra -Wpedantic -Werror -O2'
echo 'quién incluye a quién'
for m in fuerzas mundo guardar main dibujo; do
    printf '  %-9s' $m; g++ -std=c++23 -MM $m.cpp | tr -d '\\\n' | tr -s ' ' | sed "s/^$m.o: $m.cpp//; s/\.hpp//g"; echo
done
$B dibujo.cpp -o dibujo
$B -flto=1 main.cpp mundo.cpp fuerzas.cpp guardar.cpp -o particulas
echo; ./particulas
echo; echo 'funciones en el ejecutable'
for f in 'Mundo::paso' 'guardar' 'fuerza'; do
    printf '  %-12s %s\n' $f "$(nm -C particulas | grep -cE " $f\([^)]*\)\$" || true)"
done
rm -f dibujo particulas partida.txt
