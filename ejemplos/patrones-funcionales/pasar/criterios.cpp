#include "criterios.hpp"

int cuantas(std::span<const Marca> marcas, const Criterio& criterio) {
    int n = 0;
    for (const Marca& m : marcas) n += criterio.pasa(m);
    return n;
}

int cuantas(std::span<const Marca> marcas,
            const std::function<bool(const Marca&)>& pasa) {
    int n = 0;
    for (const Marca& m : marcas) n += pasa(m);
    return n;
}
