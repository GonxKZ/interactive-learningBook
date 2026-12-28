# Cuenta las instrucciones de cada kernel en lo que escribe cuobjdump.
/Function :/ {
    cual = $NF ~ /a_mano/ ? "a mano" : $NF ~ /producto.*Identidad/ ? "con teselas" : ""
}
cual != "" && !/NOP/ && /^ +\/\*[0-9a-f]+\*\// {
    todas[cual]++
    if (/HMMA/) mma[cual]++
    if (/LDSM/) cargas[cual]++
}
END {
    printf "%-12s %14s %6s %16s\n", "", "instrucciones", "HMMA", "cargas (LDSM)"
    split("a mano,con teselas", nombres, ",")
    for (i = 1; i <= 2; i++) {
        n = nombres[i]
        printf "%-12s %14d %6d %16d\n", n, todas[n], mma[n], cargas[n]
    }
}
