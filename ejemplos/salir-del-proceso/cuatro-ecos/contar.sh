# Llamadas al sistema de cada servidor mientras atiende 3200 mensajes.
LLAMADAS=read,write,epoll_wait,io_uring_enter
for modo in hilos nivel flanco anillos; do
    strace -f -c -o cuenta.txt -e trace=$LLAMADAS ./$modo &
    ./clientes > /dev/null
    wait
    awk -v modo=$modo '
        $NF ~ /^(read|write|epoll_wait|io_uring_enter)$/ {
            lista = lista sprintf("  %s %d", $NF, $4); total += $4
        }
        END { printf "%-8s %.2f por mensaje %s\n", modo, total / 3200, lista }
    ' cuenta.txt
done
