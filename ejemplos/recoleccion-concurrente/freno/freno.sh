# Shenandoah con 900000 páginas en 256 MiB, tal como viene y sin frenar a quien pide memoria.
prueba() {
    java -XX:+UseShenandoahGC -Xmx256m -Xlog:gc:file=registro "$@" Cache 900000
    echo "recogidas acabadas con el programa parado: $(grep -cE 'Pause (Degenerated|Full)' registro)"
}
echo "Como viene"
prueba
echo "Sin freno"
prueba -XX:+UnlockExperimentalVMOptions -XX:-ShenandoahPacing
