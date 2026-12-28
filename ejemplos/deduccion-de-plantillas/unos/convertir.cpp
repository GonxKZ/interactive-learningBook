#include <memory>
#include <print>
#include <string>

struct Ficha {
    std::string nombre;
    int edad;
    Ficha(std::string n, int e) : nombre(n), edad(e) {}
};

template <typename Destino, typename Origen>
Destino convertir(Origen x) { return static_cast<Destino>(x); }

template <typename Origen, typename Destino>
Destino al_reves(Origen x) { return static_cast<Destino>(x); }

int main() {
    auto ana = std::make_unique<Ficha>("Ana", 31);
    std::println("{} {}", ana->nombre, convertir<int>(7.9));
    std::println("{}", al_reves<double, int>(7.9));
#ifdef UNO
    std::println("{}", al_reves<int>(7.9));
#endif
}
