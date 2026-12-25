# Lo que marca el sensor de consumo del procesador entero mientras corre cada cosa, por turnos.
for h in /sys/class/hwmon/hwmon*; do
  [ "$(cat "$h/name")" = amdgpu ] && sensor=$h/power1_input
done
leer() {  # la media de veinte lecturas en cinco segundos, en vatios
  for i in $(seq 20); do cat "$sensor"; sleep 0.25; done | awk '{s += $1} END {printf "%5.1f", s / NR / 1e6}'
}
printf '%-22s' "sin nada nuestro"; for t in 1 2 3; do leer; done; echo
printf '%-22s' "P1, un hilo"
for t in 1 2 3; do ./p1 131072 100000 2026 > /dev/null & leer; kill $!; wait $! 2> /dev/null; done; echo
printf '%-22s' "P9, ocho hilos"
for t in 1 2 3; do ./p9 131072 100000 2026 8 > /dev/null & leer; kill $!; wait $! 2> /dev/null; done; echo
