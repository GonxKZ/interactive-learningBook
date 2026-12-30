#include <compare>
#include <string>

// region: clase
struct Nombre {
    std::string texto;
    std::strong_ordering operator<=>(const Nombre& otro) const {
        return texto <=> otro.texto;
    }
};
// endregion

// region: usar
bool antes(const Nombre& a, const Nombre& b) { return a < b; }
bool iguales(const Nombre& a, const Nombre& b) { return a == b; }
// endregion
