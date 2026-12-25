# Lo que ocupa cada suma y lo que cuesta compilarla.
export LC_ALL=C  # los decimales, con punto
opciones="-std=c++23 -O2 -march=x86-64-v4 -maes -mpclmul"
TIMEFORMAT=%U
tarda() {
  for vez in 1 2 3; do { time g++ $opciones -c $1.cpp -o $1.o $(vectores); } 2>&1; done | sort -g | head -1
}
echo "              bytes   líneas con las cabeceras   tiempo de compilar"
for manera in intrinsecas highway agner std-simd; do
  tiempo=$(tarda $manera)
  primera=${primera:-$tiempo}
  bytes=$((16#$(nm -SC $manera.o | grep ' T suma' | cut -d' ' -f2)))
  lineas=$(g++ $opciones -E $manera.cpp $(vectores) | wc -l)
  awk -v m=$manera -v b=$bytes -v l=$lineas -v t=$tiempo -v p=$primera \
    'BEGIN { printf "%-13s %5d   %24d   %17.1f\n", m, b, l, t / p }'
done
