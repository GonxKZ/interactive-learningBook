# Escribe un programa que suma tantos unos como se le pidan.
unos=$(printf ' + 1%.0s' $(seq 2 "$1"))
echo "fn principal() { escribe(texto(1$unos)); }"
