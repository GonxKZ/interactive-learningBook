#include <print>
#include <string>
#include <utility>

struct Nombre {
    std::string texto;
    Nombre(std::string t) : texto{std::move(t)} {}
};

void saludar(Nombre n) { std::println("Hola, {}", n.texto); }

int main() {
    std::string ada = "Ada";
    saludar(ada);
    saludar(std::string{"Blas"});
#ifdef DIRECTO
    saludar("Carla");
#endif
}
