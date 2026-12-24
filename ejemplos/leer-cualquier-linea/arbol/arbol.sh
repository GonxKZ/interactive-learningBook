# El árbol de `callback_fn`, sin direcciones ni posiciones. Con «antes», la plantilla; con «despues», la copia de Por.
clang++ -std=c++23 -fsyntax-only -Xclang -ast-dump -Xclang -ast-dump-filter=callback_fn llamar.cpp |
    sed -E 's/ 0x[0-9a-f]+//g; s/ <<?(llamar.cpp|line|col|invalid)[^>]*>>?( (line|col):[0-9:]+)?//g; /^$/d' > todo.txt
if [ "$1" = antes ]; then
    sed '/^`-Fun/,$d' todo.txt | sed -n '/ReturnStmt/,$p' | sed 's/^|   //'
else
    sed -n '/^`-Fun/,$p' todo.txt | sed -n '/ReturnStmt/,$p' | sed 's/^    //'
fi
