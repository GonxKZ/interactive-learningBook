#include <functional>
#include <print>

struct Animal {
    virtual ~Animal() = default;
    virtual char const* nombre() const { return "animal"; }
};
struct Perro : Animal {
    char const* nombre() const override { return "perro"; }
};

// Acepta cualquier animal y siempre da un perro.
Perro* cuidador(Animal* a) {
    static Perro otro;
    std::println("me traen un {}", a->nombre());
    return &otro;
}

int main() {
    std::function<Animal*(Perro*)> hace_falta = cuidador;
    Perro mio;
    std::println("devuelve un {}", hace_falta(&mio)->nombre());
}
