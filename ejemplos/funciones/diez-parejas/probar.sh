compila() {
    printf '%s\n' "$1" > f.cpp
    g++ -std=c++23 -fsyntax-only f.cpp 2> /dev/null
}
pareja() {
    if ! compila "$1 $2"; then
        que='error'
    elif compila "$1 $2 auto donde = &f;"; then
        que='la misma'
    else
        que='dos funciones'
    fi
    printf '%-14s %-22s %s\n' "$que" "$1" "$2"
}
pareja 'int f(int);'   'int f(const int);'
pareja 'int f(int*);'  'int f(int[5]);'
pareja 'int f(int*);'  'int f(const int*);'
pareja 'int f(int);'   'int f(int) noexcept;'
pareja 'int f(int);'   'long f(int);'
pareja 'int f(int);'   'int f(int n = 3);'
pareja 'int f(int);'   'auto f(int) -> int;'
pareja 'int f();'      'int f(void);'
pareja 'int f(int);'   'int f(unsigned);'
pareja 'int f(int());' 'int f(int (*)());'
