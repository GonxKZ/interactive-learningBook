# Cinco veces cada uno, y la mediana. mide.sh <con el JIT> <sin él> <vueltas>…
con=$1; sin=$2; shift 2
mediana() { for vez in 1 2 3 4 5; do $1 "$2"; done | sort -n | awk 'NR == 3 { print $1 }'; }
echo '    vueltas   sin él se gasta'
for vueltas in "$@"; do
  a=$(mediana "$con" "$vueltas"); b=$(mediana "$sin" "$vueltas")
  awk -v v="$vueltas" -v a="$a" -v b="$b" 'BEGIN { printf "%11d   %.1f veces lo de con él\n", v, b / a }'
done
