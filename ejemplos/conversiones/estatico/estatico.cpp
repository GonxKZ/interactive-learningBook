#include <print>

enum class Palo { oros, copas, espadas, bastos };

struct Animal {};
struct Perro : Animal { int huesos = 3; };

int main() {
    int numero = static_cast<int>(3.9);
    Palo palo = static_cast<Palo>(2);
    double media = static_cast<double>(7) / 2;

    Perro tobi;
    Animal* animal = &tobi;
    Perro* perro = static_cast<Perro*>(animal);

    std::println("{} {} {} {}", numero, palo == Palo::espadas, media,
                 perro->huesos);
}
