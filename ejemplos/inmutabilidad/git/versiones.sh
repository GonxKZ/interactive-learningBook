# Sin la configuración de quien lo ejecuta, para que salga lo mismo en todas partes.
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_SYSTEM=/dev/null
export GIT_AUTHOR_NAME=nadie GIT_AUTHOR_EMAIL=nadie
export GIT_COMMITTER_NAME=nadie GIT_COMMITTER_EMAIL=nadie

cuantos() { git count-objects | cut -d ' ' -f 1; }
carpeta() { git rev-parse --short=7 "$1:carpeta-$2"; }

git init -q -b principal caja && cd caja
for c in $(seq 0 9); do
    mkdir "carpeta-$c"
    for a in $(seq 0 99); do
        echo "el archivo $a de la carpeta $c" > "carpeta-$c/$a.txt"
    done
done
# region: cambia
git add . && git commit -q -m 'la primera'
echo "con mil archivos hay $(cuantos) objetos"

echo 'otra línea' >> carpeta-3/42.txt
git commit -q -a -m 'la segunda'
echo "al cambiar uno, $(cuantos)"

for c in 3 4; do
    echo "carpeta-$c: $(carpeta HEAD~ $c) y $(carpeta HEAD $c)"
done
# endregion
