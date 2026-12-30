// La línea 14 es de JSON for Modern C++ 3.12.0, de Niels Lohmann (licencia MIT).
#include <print>
#include <vector>

struct Valor {
    double guardado;
    template <typename T>
    T get() const { return static_cast<T>(guardado); }
};

template <typename ValueType, typename Iterador>
ValueType leer(Iterador it) {
#ifndef SIN_PALABRA
    return it->template get<ValueType>();
#else
    return it->get<ValueType>();
#endif
}

int main() {
    std::vector<Valor> v{{2.5}};
    std::println("{} {}", leer<double>(v.begin()), leer<int>(v.begin()));
}
