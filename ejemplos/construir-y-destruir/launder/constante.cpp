#include <new>
#include <print>

struct Faro {
    int alcance;
};

int main() {
    const Faro* faro = new const Faro{3};
    std::println("antes: {}", faro->alcance);
    new (const_cast<Faro*>(faro)) const Faro{5};
    std::println("el puntero viejo: {}", faro->alcance);
    std::println("std::launder:     {}", std::launder(faro)->alcance);
    delete faro;
}
