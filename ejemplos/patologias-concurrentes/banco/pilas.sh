# Lanza el programa dentro de gdb, lo para a los dos segundos y mira.
g++ -std=c++23 -O0 -g banco.cpp -o banco-colgado
(sleep 2; kill -INT "$(pidof -s banco-colgado)") &
gdb -q -nx -batch -x pilas.gdb ./banco-colgado 2>/dev/null |
    sed -n '/^\[Switching/,$p' | grep -v futex_wait
