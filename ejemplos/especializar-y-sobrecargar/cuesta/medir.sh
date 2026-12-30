# El tiempo de procesador que gasta cada compilador, el mejor de tres.
tarda() {
  for _ in 1 2 3; do
    /usr/bin/time -f %U "$1" -std=c++23 -fsyntax-only "$2" 2>&1
  done | sort -n | head -1
}
printf '%-22s %6s %8s\n' '' GCC Clang
for n in 10 100 1000; do
  for como in distintas mismas; do
    printf '%-22s %6s %8s\n' "$n $como" "$(tarda g++ $como-$n.cpp)" "$(tarda clang++ $como-$n.cpp)"
  done
done
