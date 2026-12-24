# Qué instrucción sale de cada valla en cuatro procesadores.
printf '%-10s%-24s%-12s%-16s%s\n' '' x86-64 Arm RISC-V Power
for valla in acquire release acq_rel seq_cst; do
    printf '%-10s' $valla
    for a in x86_64 aarch64 riscv64 powerpc64le; do
        case $a in x86_64) n=24;; aarch64) n=12;; riscv64) n=16;; *) n=1;; esac
        clang -std=c23 -O2 -ffreestanding --target=$a-linux-gnu -S -o - vallas.c |
            awk -v v="$valla:" -v n=$n '
                $1 == v { dentro = 1; next }
                dentro && /^\t[a-z]/ {
                    if ($1 ~ /ret|blr/) { if (!hay) printf "%-" n "s", "nada"; exit }
                    hay = 1; sub(/^\t/, ""); gsub(/[\t ]+/, " ")
                    printf "%-" n "s", $0 }'
    done
    echo
done
