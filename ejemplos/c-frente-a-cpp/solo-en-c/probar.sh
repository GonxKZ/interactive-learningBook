quien() {
    if "$@" -pedantic-errors 2> /dev/null; then echo vale
    elif "$@" 2> /dev/null; then echo extensión
    else echo no; fi
}
printf '%-12s %-10s %-10s\n' 'Como C++' GCC Clang
for f in restrict generic complex flexible variable; do
    printf '%-12s %-10s %-10s\n' $f \
        "$(quien g++ -std=c++23 -x c++ -c $f.c)" \
        "$(quien clang++ -std=c++23 -x c++ -c $f.c)"
done
