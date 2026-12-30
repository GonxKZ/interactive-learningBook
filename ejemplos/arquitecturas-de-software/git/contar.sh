# Doscientos objetos de un repositorio, con un proceso para cada uno y con uno para todos.
set -eu
rm -rf almacen
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_SYSTEM=/dev/null
git init -q almacen; cd almacen
for i in $(seq 200); do echo "partícula $i" > suelto; git hash-object -w suelto; done > lista

# region: cada-uno
cada_uno() { while read -r objeto; do git cat-file blob $objeto; done < lista; }
de_una_vez() { git cat-file --batch='' < lista | grep .; }
# endregion

export -f cada_uno de_una_vez
cada_uno > a; de_una_vez > b; cmp a b && echo 'sale lo mismo de las dos maneras'
for f in cada_uno de_una_vez; do
    strace -f -c -o cuenta bash -c "$f > /dev/null" 2>/dev/null
    printf '%-11s %4d programas arrancados, y más de %d miles de llamadas al sistema\n' $f \
        "$(strace -f -e trace=execve -o /dev/stdout bash -c "$f > /dev/null" | grep -c 'execve.*= 0$')" \
        "$(awk '$NF == "total" { print int($(NF-2) / 1000) }' cuenta)"
done
cd ..; rm -rf almacen
