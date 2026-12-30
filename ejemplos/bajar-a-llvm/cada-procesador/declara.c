_Noreturn void l_error(int clase, int linea, int columna);
_Bool l_iguales(const void *a, const void *b, int linea, int columna);

void prueba(const void *a, const void *b) {
    if (!l_iguales(a, b, 1, 2)) l_error(1, 2, 3);
}
