# De lo que escribe cachegrind, los accesos a datos y los que fallan en la caché de 32 KiB.
function entero(texto) { gsub(",", "", texto); return texto + 0 }
/D +refs:/     { accesos = entero($4) }
/D1 +misses:/  { fallos = entero($4) }
/LLd misses:/  { primeras = entero($4) }
END {
    printf "%4d vías  %10d accesos  %8d fallos  %.2f %%   (líneas distintas: %d)\n", vias, accesos, fallos, 100 * fallos / accesos, primeras
}
