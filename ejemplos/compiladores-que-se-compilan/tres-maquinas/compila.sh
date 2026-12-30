for maquina in x86_64 aarch64 riscv64; do
  clang --target=$maquina-linux-gnu -O2 -c suma.c -o suma-$maquina.o
  echo "$(readelf -h suma-$maquina.o | sed -n 's/^ *Machine: *//p')"
  llvm-objdump -d --no-addresses --no-show-raw-insn suma-$maquina.o | sed '1,/<suma>:/d'
done
