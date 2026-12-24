# medir.sh «exponentes» versión…    ciclos por partícula y paso de cada versión, con 2 elevado a cada exponente
tamanos=$1; shift
printf 'partículas    '
for t in $tamanos; do printf '%8d' $((1 << t)); done; echo
for v in "$@"; do
  case $v in
    p5|p6|p6-portable|p7) opciones="-O3 -march=znver4" ;;
    p4) opciones="-O2 -fno-tree-vectorize" ;;
    *) opciones="-O2" ;;
  esac
  [ -x "m-$v" ] || g++ -std=c++23 $opciones -ffp-contract=off -DVERSION="\"$v.cpp\"" medir.cpp -o "m-$v" || exit 1
  printf '%-14s' "$v"; "./m-$v" $tamanos
done
