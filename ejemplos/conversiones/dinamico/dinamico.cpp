#include <print>
#include <typeinfo>

struct Animal { virtual ~Animal() = default; };
struct Perro : Animal { int huesos = 3; };
struct Gato : Animal {};

void mirar(Animal& animal) {
    if (auto* perro = dynamic_cast<Perro*>(&animal))
        std::println("tiene {} huesos", perro->huesos);
    else
        std::println("no es un perro");
}

int huesos(Animal& animal) {
    return dynamic_cast<Perro&>(animal).huesos;
}

int main() {
    Perro tobi;
    Gato misi;
    mirar(tobi);
    mirar(misi);
    try {
        huesos(misi);
    } catch (std::bad_cast const&) {
        std::println("con una referencia, lanza");
    }
}
