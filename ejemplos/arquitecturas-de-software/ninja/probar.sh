# Se genera una vez y se ejecuta muchas.
set -eu
python3 genera.py > build.ninja
cat build.ninja
for que in 'la primera vez' 'otra vez' 'después de tocar fuerzas.cpp'; do
    [ "$que" = 'la primera vez' ] || [ "$que" = 'otra vez' ] || touch -d '+1 minute' src/fuerzas.cpp
    echo; echo "$que"
    ninja -j1 | sed 's/^/  /'
done
rm -rf build.ninja .ninja_log .ninja_deps *.o particulas
