# El bucle de cada función, sin lo que hay alrededor. Con `<--` van marcadas
# las lecturas de un miembro de la clase, que está en %rdi.
objdump -d --no-show-raw-insn -C fantasma | awk '
    /^[0-9a-f]+ <mide_/ { nombre = $2; sub(/\(.*/, "", nombre)
        sub(/</, "", nombre); print nombre; n = 0; dentro = 1; next }
    /^$/ { dentro = 0 }
    !dentro { next }
    { dir = $1; sub(/:/, "", dir); $1 = ""; sub(/^ /, "")
      texto[n] = $0; donde[n++] = dir }
    $1 ~ /^j/ {
        for (i = 0; i < n; i++) if (donde[i] == $2 && i < n - 1) {
            for (; i < n; i++) {
                linea = texto[i]; sub(/ </, "\t<", linea); sub(/\t.*/, "", linea)
                miembro = linea ~ /\(%rdi\)/ && linea !~ /,%rax/
                if (i == n - 1) linea = $1 " al principio"
                if (miembro) printf "    %-34s<--\n", linea
                else print "    " linea
            }
            next
        } }'
