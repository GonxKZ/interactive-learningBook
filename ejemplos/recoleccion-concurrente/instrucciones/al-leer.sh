# Lo que se ejecuta al leer una referencia de un campo, con cada recolector y las direcciones en ocho bytes.
for opciones in "-XX:+UseParallelGC" "-XX:+UseShenandoahGC" "-XX:+UseZGC" "-XX:+UseZGC -XX:+ZGenerational"; do
    echo "$opciones"
    bash desarma.sh lee $opciones -XX:-UseCompressedOops
    echo
done
