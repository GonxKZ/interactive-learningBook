# construir.sh <compilador> <programa> <opciones…>: cada archivo por su lado y después, el enlazado.
compilador=$1 programa=$2
shift 2
for archivo in formas suma medir; do
  $compilador -std=c++23 -O2 -Wall -Wextra "$@" -c $archivo.cpp -o $archivo.o || exit 1
done
$compilador -O2 "$@" formas.o suma.o medir.o -o $programa
