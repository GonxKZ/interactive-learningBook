foto() { # cada línea de /proc/interrupts, sumando todos los procesadores
    awk 'NR > 1 { n = 0; for (i = 2; i <= NF && $i ~ /^[0-9]+$/; i++) n += $i
         print $1 "\t" n "\t" $(NF - 1) " " $NF }' /proc/interrupts
}
foto > antes; sleep 1; foto > despues
paste antes despues | awk -F '\t' '$5 > $2 { printf "%6d  %s\n", $5 - $2, $3 }' | sort -rn | head -6
