#include <print>
#include <utility>

struct Carta {
    Carta() = default;
    Carta(Carta const&) { std::print("copia "); }
    Carta(Carta&&) noexcept { std::print("mudanza "); }
};

void leer(Carta const&) { std::println("leída"); }
void guardar(Carta) { std::println("guardada"); }

template <typename F, typename... Args>
auto por_valor(F f, Args... args) {
    return f(args...);
}

template <typename F, typename... Args>
auto con_reenvio(F&& f, Args&&... args) {
    return std::forward<F>(f)(std::forward<Args>(args)...);
}

int main() {
    Carta carta;
    por_valor(leer, carta);
    con_reenvio(leer, carta);
    por_valor(guardar, std::move(carta));
    con_reenvio(guardar, std::move(carta));
}
