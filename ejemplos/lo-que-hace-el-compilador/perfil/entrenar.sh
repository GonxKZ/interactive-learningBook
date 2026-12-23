# entrenar.sh <función>: compila apuntando, ejecuta solo esa función y vuelve a compilar con lo apuntado.
rm -f *.gcda
g++ -std=c++23 -O2 -Wall -Wextra -fprofile-generate -c particulas.cpp -o particulas.o
g++ -fprofile-generate particulas.o -o apunta
./apunta "$1" >/dev/null
g++ -std=c++23 -O2 -Wall -Wextra -fprofile-use -c particulas.cpp -o particulas.o
g++ particulas.o -o con-"$1"
