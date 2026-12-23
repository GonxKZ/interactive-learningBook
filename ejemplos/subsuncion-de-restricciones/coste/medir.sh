# El menor de cinco tiempos de procesador de cada archivo, dividido entre el del primero.
printf '%-12s %5s %5s\n' '' GCC Clang
for f in corrientes enable conceptos; do
  printf '%-12s' "$f"
  for c in g++ clang++; do
    menor=$(for v in 1 2 3 4 5; do
      ( TIMEFORMAT=%U; time $c -std=c++23 -fsyntax-only $f.cpp ) 2>&1
    done | sort -n | head -1)
    [ "$f" = corrientes ] && echo "$menor" > "base-$c"
    awk -v t="$menor" -v b="$(cat "base-$c")" 'BEGIN { printf " %5.1f", t / b }'
  done
  echo
done
