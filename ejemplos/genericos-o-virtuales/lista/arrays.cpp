#include <print>
#include <string_view>

struct Animal {
    virtual ~Animal() = default;
    virtual std::string_view ruido() const { return "..."; }
};
struct Perro : Animal {
    long edad = 3;
    std::string_view ruido() const override { return "guau"; }
};

void saludar(Animal const* animales, int cuantos) {
    for (int i = 0; i < cuantos; ++i)
        std::println(stderr, "{}: {}", i, animales[i].ruido());
}

int main() {
    std::println(stderr, "{} y {} bytes", sizeof(Animal), sizeof(Perro));
    Perro perros[3];
    saludar(perros, 3);
}
