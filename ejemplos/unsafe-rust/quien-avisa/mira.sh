# Cada programa, ejecutado de cinco maneras. Se apunta si alguien se ha quejado.
export RUSTC_BOOTSTRAP=1
printf '%-14s %-10s %-10s %-10s %-10s %s\n' '' depurando optimizado ASan Valgrind Miri
for f in liberada fuera sin_escribir booleano dos_a_la_vez carrera; do
  rustc --edition 2024 -Awarnings "$f.rs" -o d
  rustc --edition 2024 -Awarnings -O "$f.rs" -o o
  rustc --edition 2024 -Awarnings -Zsanitizer=address "$f.rs" -o s
  linea=$(printf '%-14s' "$f")
  for orden in ./d ./o ./s 'valgrind -q --error-exitcode=9 ./d' "miri $f.rs"; do
    if $orden > /dev/null 2>&1; then r=-; else r=avisa; fi
    linea+=$(printf ' %-10s' "$r")
  done
  echo "$linea" | sed 's/ *$//'
done
