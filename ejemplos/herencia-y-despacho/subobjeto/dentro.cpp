#include <cstddef>
#include <cstdio>

// region: clases
struct Nodo {
    int linea = 1;
};

struct Numero : Nodo {
    double n = 2;
};
// endregion

std::ptrdiff_t lejos(const void* de, const void* a) {
    return static_cast<const char*>(a) - static_cast<const char*>(de);
}

int main() {
    // region: mirar
    Numero dos;
    Nodo* base = &dos;
    std::printf("Nodo mide %zu y Numero, %zu\n", sizeof(Nodo), sizeof(Numero));
    std::printf("el Nodo está en el byte %td\n", lejos(&dos, base));
    std::printf("linea está en el %td y n, en el %td\n", lejos(&dos, &dos.linea), lejos(&dos, &dos.n));
    // endregion
}
