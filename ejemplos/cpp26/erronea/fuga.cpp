#include <cstdio>
#include <cstring>

// region: fuga
struct Ficha {
    char nombre[8];
    char nota[24];
};

[[gnu::noinline]] void entrar(const char* clave) {
    char copia[32];
    std::snprintf(copia, sizeof copia, "clave:  %s", clave);
    std::fprintf(stderr, "compruebo %zu letras\n", std::strlen(copia));
}

[[gnu::noinline]] void guardar_ficha() {
    Ficha ficha;
    std::strcpy(ficha.nombre, "Marta");
    std::fwrite(&ficha, sizeof ficha, 1, stdout);  // la nota no la ha puesto nadie
}
// endregion

int main() {
    entrar("tortuga-verde-42");
    guardar_ficha();
}
