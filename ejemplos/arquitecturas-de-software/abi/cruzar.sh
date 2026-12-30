# El mismo complemento con el programa de siempre y con el que ha crecido.
set -eu
W='-std=c++23 -Wall -Wextra -Werror -O2'
g++ $W -shared -fPIC '-DPARTICULA="particula-1.h"' iman.cpp -o iman.so
for v in 1 2; do
    g++ $W "-DPARTICULA=\"particula-$v.h\"" programa.cpp -o programa
    echo "programa con particula-$v.h"
    ./programa
done
rm -f iman.so programa
