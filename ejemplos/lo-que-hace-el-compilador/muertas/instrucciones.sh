for cual in mueve_todas mueve_las_vivas; do
  valgrind --tool=callgrind --callgrind-out-file=/dev/null --toggle-collect="$cual*" ./muertas 131072 contar 2>&1 |
    awk -v cual=$cual '/Collected/ { printf "%-15s  %4.1f instrucciones por partícula\n", cual, $4 / 131072 }'
done
