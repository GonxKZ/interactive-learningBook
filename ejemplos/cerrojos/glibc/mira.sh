# Las instrucciones de la biblioteca de C que cogen y sueltan un mutex.
libc=$(ldd /bin/true | awk '/libc.so/ {print $3}')

desmonta() { # desde qué dirección y cuántos bytes
    objdump -d --no-show-raw-insn "$libc" \
        --start-address="$1" --stop-address="$(($1 + $2))" |
        sed -n 's/^ *\([0-9a-f]*\):\t/  \1  /p' | sed 's/<.*//; s/ *$//'
}

funcion() { # una de las que tienen nombre
    readelf -Ws "$libc" | awk -v f="$1" '
        $8 ~ "^" f "(@|$)" {print "0x" $2, $3; exit}'
}

read -r desde bytes <<< "$(funcion pthread_mutex_lock)"
# La primera función a la que llama es la de esperar, y no tiene nombre.
# Se enseña hasta el salto que vuelve atrás.
espera=$(desmonta "$desde" "$bytes" | awk '$2 == "call" {print $3; exit}')

if [ "$1" = esperar ]; then
    desmonta "0x$espera" 96 | sed '/jbe/q'
else
    read -r desde bytes <<< "$(funcion pthread_mutex_unlock)"
    desmonta "$desde" "$bytes" | grep -A4 xchg
fi
