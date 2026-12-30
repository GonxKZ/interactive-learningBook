#include "maleta.hpp"
#include <concepts>
#include <utility>

struct PorConst {
    Maleta dentro;
    explicit PorConst(Maleta const& m) : dentro(m) {}
};

struct PorValor {
    Maleta dentro;
    explicit PorValor(Maleta m) : dentro(std::move(m)) {}
};

struct Reenviando {
    Maleta dentro;
    template <typename T>
        requires std::constructible_from<Maleta, T>
    explicit Reenviando(T&& m) : dentro(std::forward<T>(m)) {}
};

template <typename Taquilla>
void probar(char const* cual) {
    Maleta mia;
    std::print("{}\n  variable:  ", cual);
    Taquilla una(mia);
    std::print("\n  temporal:  ");
    Taquilla dos(Maleta{});
    std::print("\n  std::move: ");
    Taquilla tres(std::move(mia));
    std::println("");
}

int main() {
    probar<PorConst>("T const&");
    probar<PorValor>("por valor");
    probar<Reenviando>("reenviando");
}
