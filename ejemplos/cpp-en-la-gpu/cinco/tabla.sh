# Cada kernel, sin la opción y con ella. Si compila, se ejecuta y se mira si el resultado es el que toca.
prueba() {
  if nvcc -std=c++20 -arch=sm_89 -DCUAL=$1 $2 cinco.cu -o cinco > quejas.txt 2>&1; then ./cinco; else printf 'no compila'; fi
}
printf '%-20s%-14s%s\n' '' 'sin opción' 'con --expt-relaxed-constexpr'
cual=0
for nombre in std::vector throw typeid 'constexpr propia' std::sort; do
  cual=$((cual + 1))
  printf '%-20s%-14s%s\n' "$nombre" "$(prueba $cual)" "$(prueba $cual --expt-relaxed-constexpr)"
done
