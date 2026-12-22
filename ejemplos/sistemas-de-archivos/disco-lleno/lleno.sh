cd /dev/shm
usado() { echo "$1: $(df --output=used -BM . | tail -n 1)"; }

usado "vacío"
head -c 64M /dev/zero > registro
usado "con el registro"

sleep 60 < registro &
rm registro
ls
usado "después de rm"

kill $!
wait $! 2>/dev/null
usado "cuando el proceso acaba"
