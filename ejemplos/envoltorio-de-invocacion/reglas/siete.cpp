#include <functional>
#include <memory>
#include <print>

struct Persona {
    int edad;
    int en(int anios) const { return edad + anios; }
};
struct Alumna : Persona {};

int main() {
    Persona ana{31};
    Alumna zoe{{19}};
    auto lejos = std::make_unique<Persona>(40);

    std::println("{}", std::invoke(&Persona::en, ana, 10));
    std::println("{}", std::invoke(&Persona::en, std::ref(ana), 10));
    std::println("{}", std::invoke(&Persona::en, &ana, 10));
    std::println("{}", std::invoke(&Persona::edad, zoe));
    std::println("{}", std::invoke(&Persona::edad, std::ref(zoe)));
    std::println("{}", std::invoke(&Persona::edad, lejos));
}
