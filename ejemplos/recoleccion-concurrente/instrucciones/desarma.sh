# desarma.sh MÉTODO OPCIONES…  Enseña las instrucciones que el compilador C2 escribe para un método de Caja.
metodo=$1
shift
java "$@" -Xmx256m -Xbatch -XX:-TieredCompilation -XX:CompileCommand=quiet \
    -XX:CompileCommand='dontinline,Caja::*' -XX:CompileCommand=print,Caja::"$metodo" Caja 2> /dev/null |
    python3 desarma.py "$metodo"
