[[noreturn]] void l_error(int linea);

long junta(long a, long b) {
    long suma;
    if (__builtin_add_overflow(a, b, &suma)) l_error(2);
    return suma;
}

long junta_y_mira(long a, long b) {
    long suma = a + b;
    if ((b < 0) != (suma < a)) l_error(2);
    return suma;
}

long junta_sin_signo(long a, long b) {
    long suma = (unsigned long)a + (unsigned long)b;
    if ((b < 0) != (suma < a)) l_error(2);
    return suma;
}
