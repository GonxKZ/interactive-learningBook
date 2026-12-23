#include <functional>
#include <print>
#include <string>

struct Boton {
    std::function<void()> al_pulsar;
};

Boton crear_boton(std::string nombre) {
    int veces = 0;
    return {[nombre, veces]() mutable {
        std::println("{}: {}", nombre, ++veces);
    }};
}

int main() {
    Boton boton = crear_boton("guardar");
    boton.al_pulsar();
    boton.al_pulsar();
}
