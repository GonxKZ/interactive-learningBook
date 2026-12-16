#include <cstdio>
#include <new>

struct Faro {
    const char *nombre;
    explicit Faro(const char *n) : nombre{n} { std::printf("  se enciende el %s\n", nombre); }
    ~Faro() { std::printf("  se apaga el %s\n", nombre); }
};

alignas(Faro) static unsigned char solar[sizeof(Faro)];

int main() {
    std::puts("hay solar; no hay faro");
    Faro *a = new (solar) Faro{"primero"};
    a->~Faro();

    std::puts("el solar sigue ahí, vacío");
    Faro *b = new (solar) Faro{"segundo"};
    std::printf("  ¿misma dirección? %s\n",
                static_cast<void *>(a) == static_cast<void *>(b) ? "sí" : "no");
    b->~Faro();
}
