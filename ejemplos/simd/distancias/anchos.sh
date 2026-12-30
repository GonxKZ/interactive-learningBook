# Compila el bucle con cada distancia y dice cuántos números de 4 bytes ha metido GCC en cada vector.
for d in 1 2 3 4 5 7 8 15 16; do
  bytes=$(g++ -std=c++23 -O3 -march=x86-64-v4 -DDISTANCIA=$d -fopt-info-vec-optimized -c repite.cpp -o /dev/null 2>&1 |
    sed -n 's/.*vectorized using \([0-9]*\) byte.*/\1/p' | head -1)
  echo "distancia $d: ${bytes:-4} bytes, $((${bytes:-4} / 4)) a la vez"
done
