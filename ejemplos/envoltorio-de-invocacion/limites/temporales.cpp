#include <functional>
#include <print>
#include <utility>

template <typename F, typename... Args>
    requires std::invocable<F, Args...>
constexpr decltype(auto) invocar(F&& f, Args&&... args) {
    return std::invoke(std::forward<F>(f), std::forward<Args>(args)...);
}

struct Carta {
    Carta() = default;
    Carta(Carta const&) { std::print("copia "); }
    Carta(Carta&&) noexcept { std::print("mudanza "); }
};
void guardar(Carta) { std::println("guardada"); }

struct Aviso {
    int hora = 8;
    ~Aviso() { std::println("adiós"); }
};

int main() {
    guardar(Carta{});
    invocar(guardar, Carta{});
    {
        auto&& h = Aviso{}.hora;
        std::println("directa, a las {}", h);
    }
    {
        [[maybe_unused]] auto&& h = invocar(&Aviso::hora, Aviso{});
        std::println("a través");
    }
}
