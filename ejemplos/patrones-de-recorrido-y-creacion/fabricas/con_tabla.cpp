#include <map>
#include <print>
#include <sstream>
#include "monstruos.hpp"

// region: tabla
using Crea = std::unique_ptr<Monstruo> (*)();

template <class M>
std::unique_ptr<Monstruo> nuevo() {
    return std::make_unique<M>();
}
const std::map<std::string, Crea, std::less<>> guaridas{
    {"cueva", nuevo<Duende>},
    {"torre", nuevo<Mago>},
    {"volcán", nuevo<Dragon>},
};
// endregion

int main() {
    // region: nivel
    std::istringstream nivel{"cueva cueva torre torre volcán volcán pozo"};
    for (std::string cual; nivel >> cual;) {
        const auto encontrada = guaridas.find(cual);
        if (encontrada == guaridas.end())
            std::print("(no hay ninguna guarida «{}»)", cual);
        else
            std::print("{} ", encontrada->second()->nombre());
    }
    // endregion
    std::println("");
}
