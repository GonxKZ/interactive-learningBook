// La misma función escrita de dos maneras. Cambia dónde va lo que devuelve.
#include <print>

template <typename T>
struct Envoltorio {
    static_assert(sizeof(T) >= 8, "solo tipos grandes");
    using tipo = T;
};

template <typename T>
typename T::value_type delante(T, typename Envoltorio<T>::tipo*) { return {}; }
void delante(...) { std::println("delante: la otra"); }

template <typename T>
auto detras(T, typename Envoltorio<T>::tipo*) -> typename T::value_type { return {}; }
void detras(...) { std::println("detrás: la otra"); }

int main() {
    delante(7, nullptr);
#ifdef DETRAS
    detras(7, nullptr);
#endif
}
