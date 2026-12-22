grep -m1 'model name' /proc/cpuinfo
grep -m1 'TLB size' /proc/cpuinfo
for marca in pge pcid invlpgb; do
    if grep -q -w "$marca" /proc/cpuinfo; then echo "$marca: sí"; else echo "$marca: no"; fi
done
