# Cuarenta aes y una admiración. ¿Está hecha la línea solo de aes?
linea=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa!
patron='^(a|aa)+$'

grep -E "$patron" <<< "$linea"
echo "grep -E termina con $?"

grep -P "$patron" <<< "$linea"
echo "grep -P termina con $?"
