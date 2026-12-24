# Las líneas de cada versión que no son comentario ni están en blanco, y las opciones que necesita.
printf 'versión        líneas  opciones\n'
for v in p1 p2 p3 p4 p5 p6 p6-portable p7 p10; do
  case $v in
    p5|p6|p6-portable|p7) opciones="-O3 -march=znver4" ;;
    p4) opciones="-O2 -fno-tree-vectorize" ;;
    *) opciones="-O2" ;;
  esac
  suyos=$v.cpp; [ $v != p6 ] || suyos="$suyos avx512.hpp"
  printf '%-14s %6d  %s\n' $v "$(cat $suyos | grep -vc '^ *\(//.*\)\?$')" "$opciones"
done
