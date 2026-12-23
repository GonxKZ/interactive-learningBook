#include <vector>

template <typename Lista>
struct Resumen {
    using Valor = Lista::value_type;
    Lista::value_type primero;
    void cambiar(Lista::value_type otro) { primero = otro; }
};

template <typename Lista>
Lista::value_type el_primero(Lista const& lista) {
    return static_cast<Lista::value_type>(lista[0]);
}

int main() {
    std::vector<int> notas{7, 9, 4};
    Resumen<std::vector<int>> resumen{el_primero(notas)};
    resumen.cambiar(8);
    return resumen.primero == 8 ? 0 : 1;
}
