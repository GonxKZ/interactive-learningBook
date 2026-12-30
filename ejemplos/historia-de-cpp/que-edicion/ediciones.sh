valor() {
    echo __cplusplus | "$@" -E -P -x c++ - | tail -1
}
printf '%-18s %-9s %s\n' '' GCC Clang
printf '%-18s %-9s %s\n' 'sin decir nada' "$(valor g++)" "$(valor clang++)"
for edicion in 98 11 14 17 20 23 26; do
    printf '%-18s %-9s %s\n' "-std=c++$edicion" \
        "$(valor g++ -std=c++$edicion)" "$(valor clang++ -std=c++$edicion)"
done
