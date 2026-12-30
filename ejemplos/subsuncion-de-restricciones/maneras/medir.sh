# El tiempo de procesador de cada archivo, el menor de tres vueltas, dividido entre el del primero.
archivos='con-2 con-8 con-10 con-12 con-14 encerradas'
for vuelta in 1 2 3; do
  for c in g++ clang++; do
    for f in $archivos; do
      ( TIMEFORMAT=%U; time $c -std=c++23 -fsyntax-only "$f.cpp" ) 2>> "$c-$f"
    done
  done
done
printf '%-12s %7s %5s %5s\n' '' maneras GCC Clang
for f in $archivos; do
  [ "$f" = encerradas ] && maneras=1 || maneras=$((2 ** ${f#con-}))
  printf '%-12s %7d' "$f" "$maneras"
  for c in g++ clang++; do
    base=$(sort -n "$c-con-2" | head -1)
    awk -v t="$(sort -n "$c-$f" | head -1)" -v b="$base" 'BEGIN { printf " %5.1f", t / b }'
  done
  echo
done
