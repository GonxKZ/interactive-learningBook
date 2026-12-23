# Una página de ceros, una de código de máquina y una de números al azar.
comprimida() {
    printf '%-18s %4d bytes\n' "$1" "$(zstd -1 -c | wc -c)"
}
head -c 4096 /dev/zero | comprimida 'ceros'
head -c 12288 /bin/ls | tail -c 4096 | comprimida 'código de máquina'
head -c 4096 /dev/urandom | comprimida 'azar'
