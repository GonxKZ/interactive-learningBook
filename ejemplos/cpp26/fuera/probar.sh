# Cada fallo, con la biblioteca endurecida y con AddressSanitizer.
g++ -std=c++26 -O1 -w -D_GLIBCXX_ASSERTIONS fallos.cpp -o endurecida
g++ -std=c++26 -O1 -w -g -fsanitize=address fallos.cpp -o vigilada
exec 2> /dev/null
echo "                        biblioteca endurecida   AddressSanitizer"
i=0
for fallo in "fuera del vector        " "vector que crece        " "texto que ya no está    " "array corriente         "; do
    bash -c "./endurecida $i > /dev/null"; [ $? = 134 ] && dura="se para" || dura="sigue"
    ./vigilada $i > /dev/null; [ $? = 1 ] && vigila="se para" || vigila="sigue"
    printf '%s%-24s%s\n' "$fallo" "$dura" "$vigila"
    i=$((i + 1))
done
