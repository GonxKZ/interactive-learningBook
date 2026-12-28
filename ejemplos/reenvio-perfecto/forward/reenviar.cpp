#include "maleta.hpp"
#include <type_traits>
#include <utility>

template <typename T>
constexpr T&& reenviar(std::remove_reference_t<T>& x) noexcept {
    return static_cast<T&&>(x);
}

template <typename T>
void mostrador(T&& maleta) { facturar(reenviar<T>(maleta)); }

template <typename T>
void sin_reenviar(T&& maleta) { facturar(maleta); }

int main() {
    Maleta mia;
    mostrador(mia);
    mostrador(Maleta{});
    sin_reenviar(Maleta{});
#ifdef SIN_T
    facturar(reenviar(mia));
#endif
#ifdef AL_REVES
    facturar(std::forward<Maleta&>(Maleta{}));
#endif
}
