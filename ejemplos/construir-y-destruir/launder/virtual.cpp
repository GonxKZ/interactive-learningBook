#include <new>
#include <print>

struct Bombilla {
    virtual const char* estado() { return "apagada"; }
    void encender();
};

struct Encendida : Bombilla {
    const char* estado() override { return "encendida"; }
};

void Bombilla::encender() { new (this) Encendida; }

int main() {
    Bombilla bombilla;
    std::println("{}", bombilla.estado());
    bombilla.encender();
    std::println("por su nombre: {}", bombilla.estado());
    std::println("std::launder:  {}", std::launder(&bombilla)->estado());
}
