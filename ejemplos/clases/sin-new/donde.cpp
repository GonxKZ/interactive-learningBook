#include <fstream>
#include <print>
#include <string>

class Fraccion {
public:
    Fraccion(int num, int den) : num_{num}, den_{den} {}

private:
    int num_;
    int den_;
};

// region: racion
class Racion {
public:
    Racion(int g, Fraccion parte) : gramos_{g}, parte_{parte} {}
    const Fraccion& parte() const { return parte_; }

private:
    int gramos_;
    Fraccion parte_;
};
// endregion

// region: buscar
// Busca en el mapa del proceso la región a la que pertenece.
std::string region(const void* p) {
    auto n = reinterpret_cast<unsigned long>(p);
    std::ifstream mapa{"/proc/self/maps"};
    for (std::string linea; std::getline(mapa, linea);) {
        std::size_t raya{};
        unsigned long desde = std::stoul(linea, &raya, 16);
        unsigned long hasta = std::stoul(linea.substr(raya + 1), nullptr, 16);
        if (desde <= n && n < hasta) {
            return linea.substr(linea.find_last_of(" /") + 1);
        }
    }
    return "?";
}
// endregion

// region: cuatro
Fraccion global{1, 2};

int main() {
    Fraccion local{1, 2};
    Racion racion{750, Fraccion{1, 2}};
    auto* pedida = new Fraccion{1, 2};

    std::println("global        {}", region(&global));
    std::println("local         {}", region(&local));
    std::println("dentro de otro, a {} bytes del principio",
                 reinterpret_cast<const char*>(&racion.parte())
                     - reinterpret_cast<const char*>(&racion));
    std::println("con new       {}", region(pedida));
    delete pedida;
}
// endregion
