#include <vector>

double leer_precio();

using Precio = decltype(leer_precio());

int main() {
    std::vector<Precio> precios{9.95, 12.5};
    static_assert(sizeof(precios[0]) == 8);
}
