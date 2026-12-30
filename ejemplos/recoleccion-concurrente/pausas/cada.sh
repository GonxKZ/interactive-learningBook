# cada.sh PÁGINAS MEMORIA RECOLECTOR…  Ejecuta Cache con cada recolector y resume lo que apunta la JVM.
paginas=$1 memoria=$2
shift 2
echo "$paginas páginas, $memoria"
for uno in "$@"; do
    java -XX:+Use"$uno"GC -XX:+ZGenerational -Xmx"$memoria" -Xlog:gc,gc+phases:file=registro Cache "$paginas" > salida
    python3 resume.py "$uno" < registro
    echo "           dentro, $(cat salida)"
done
