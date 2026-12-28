printf '%-24s %12s %12s %12s\n' '' 10000 20000 40000
for cual in cuenta_aes cambia cambia_midiendo_una_vez; do
  printf '%-24s' $cual
  for n in 10000 20000 40000; do
    valgrind --tool=callgrind --callgrind-out-file=/dev/null --toggle-collect=$cual ./longitud $cual $n 2>&1 |
      awk '/Collected/ { printf " %12d", $4 }'
  done
  echo
done
