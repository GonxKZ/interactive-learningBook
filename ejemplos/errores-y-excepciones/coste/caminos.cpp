struct Fallo {};
int a_numero(const char* letras);

// region: caminos
int sin_mirar(const char* letras) { return a_numero(letras) + 1; }

int con_try(const char* letras) {
    try {
        return a_numero(letras) + 1;
    } catch (const Fallo&) {
        return 80;
    }
}
// endregion
