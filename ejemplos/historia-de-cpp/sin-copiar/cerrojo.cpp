#include <cstdio>

struct Cerrojo {
    int puerta;
    explicit Cerrojo(int p) : puerta(p) {}
    Cerrojo(const Cerrojo&) = delete;
};

Cerrojo cerrar(int puerta) {
    return Cerrojo(puerta);
}

int main() {
    Cerrojo mio = cerrar(3);
    std::printf("cerrada la %d\n", mio.puerta);
}
