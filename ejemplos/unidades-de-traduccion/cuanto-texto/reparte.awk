# Las líneas que empiezan por «# 1 "archivo"» dicen de dónde sale lo de debajo.
/^# [0-9]+ "/ { split($0, trozo, "\""); archivo = trozo[2]; next }
/[^ ]/        { lineas[archivo]++; total++ }
END {
    for (archivo in lineas) printf "%4d  %s\n", lineas[archivo], archivo
    printf "%4d  en total\n", total
}
