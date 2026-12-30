void leer(char* donde);

void sin_mas() {
    char letras[4096];
    leer(letras);
}
void de_la_norma() {
    char letras[4096] [[indeterminate]];
    leer(letras);
}
void de_hoy() {
#ifdef __clang__
    [[clang::uninitialized]] char letras[4096];
#else
    [[gnu::uninitialized]] char letras[4096];
#endif
    leer(letras);
}
