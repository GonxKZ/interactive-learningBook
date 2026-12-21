#include <cstdio>

struct Faro {
    const char *nombre;
    Faro(const char *n) : nombre{n} {
        std::printf("se enciende el faro %s\n", nombre);
    }
    ~Faro() { std::printf("se apaga el faro %s\n", nombre); }
};

void encender() {
    static Faro puerto{"del puerto"};
    Faro cabo{"del cabo"};
}

int main() {
    encender();
    std::puts("-- fuera de encender --");
}
