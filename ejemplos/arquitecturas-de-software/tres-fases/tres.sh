# Un lenguaje nuevo, y máquinas de las que quien lo ha escrito no sabe nada.
set -eu
python3 suma.py 'a * 5 + b' > cuenta.ll
cat cuenta.ll
for maquina in x86_64-linux-gnu aarch64-linux-gnu riscv64-linux-gnu wasm32; do
    echo; echo "$maquina"
    clang --target=$maquina -Wno-override-module -O2 -S cuenta.ll -o - |
        awk '/^cuenta:/ { dentro = 1; next } /func_end|end_function|\.size/ { dentro = 0 }
             dentro && /^\t[a-z]/ && !/^\t\./ { print "  " $1 " " $2 " " $3 " " $4 " " $5 }' | sed 's/ *$//'
done
echo; echo "este clang sabe escribir para $(($(clang --print-targets | wc -l) - 2)) máquinas y variantes"
rm -f cuenta.ll
