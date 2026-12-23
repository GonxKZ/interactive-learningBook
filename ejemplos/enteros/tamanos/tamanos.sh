printf '%-24s %5s %5s %5s %9s %8s\n' plataforma short int long 'long long' puntero
for plataforma in x86_64-linux-gnu x86_64-linux-gnux32 x86_64-pc-windows-msvc \
    aarch64-linux-gnu riscv64-linux-gnu thumbv7em-none-eabi avr; do
    clang --target="$plataforma" -Wno-avr-rtlib-linking-quirks \
        -x c -E -dM /dev/null | awk -v p="$plataforma" '
        { v[$2] = $3 }
        END {
            printf "%-24s %5s %5s %5s %9s %8s\n", p, v["__SHRT_WIDTH__"], v["__INT_WIDTH__"],
                v["__LONG_WIDTH__"], v["__LLONG_WIDTH__"], v["__POINTER_WIDTH__"]
        }'
done
