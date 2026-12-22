# De lo que escribe callgrind, las lecturas y las que fallan en la caché de 32 KiB.
function entero(texto) { gsub(",", "", texto); return texto + 0 }
/D +refs:/    { split($0, partes, /[(+]/); sub(/ rd.*/, "", partes[2]); lecturas = entero(partes[2]) }
/D1 +misses:/ { fallos = entero($4) }
END { printf "%d %s por conjunto: %d lecturas, %d fallos\n", vias, vias == 1 ? "hueco" : "huecos", lecturas, fallos }
