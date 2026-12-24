# medir.sh «exponentes» versión…    ciclos por partícula y paso de cada versión, con 2 elevado a cada exponente
tamanos=$1; shift
for v in "$@"; do
  case $v in
    p5|p6|p6-portable|p7) opciones="-O3 -march=znver4" ;;
    p4) opciones="-O2 -fno-tree-vectorize" ;;
    *) opciones="-O2" ;;
  esac
  [ -x "m-$v" ] || g++ -std=c++23 $opciones -ffp-contract=off -DVERSION="\"$v.cpp\"" medir.cpp -o "m-$v" || exit 1
done

# Por turnos, para que un mal rato de la máquina no le toque entero a una. De cada una se queda la vez más corta.
rm -f sale-*
for vuelta in 1 2 3; do
  for v in "$@"; do "./m-$v" $tamanos >> "sale-$v" || exit 1; done
done
printf 'partículas    '
for t in $tamanos; do printf '%8d' $((1 << t)); done; echo
for v in "$@"; do
  printf '%-14s' "$v"
  awk '{ for (i = 1; i <= NF; ++i) if (NR == 1 || $i < menor[i]) menor[i] = $i }
       END { for (i = 1; i <= NF; ++i) printf "%8d", menor[i]; print "" }' "sale-$v"
done
