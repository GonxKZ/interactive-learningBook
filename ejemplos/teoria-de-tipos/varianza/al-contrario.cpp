#include <functional>

struct Animal {
    virtual ~Animal() = default;
};
struct Perro : Animal {};

Animal* solo_perros(Perro* p) {
    return p;
}

int main() {
    std::function<Animal*(Animal*)> hace_falta = solo_perros;
}
