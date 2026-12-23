# region: rondas
# Ochenta rondas. En cada una, el programa sale una vez con cada nota.
nota() { printf '%*s' "$1" '' | tr ' ' x; }

for ronda in $(seq 80); do
    for letras in "$@"; do
        echo "$letras $(env -i NOTA=$(nota $letras) $ANTES ./suma)"
    done
done
# endregion
