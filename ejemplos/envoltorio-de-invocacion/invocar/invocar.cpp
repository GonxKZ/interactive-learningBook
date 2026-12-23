#include <concepts>
#include <functional>
#include <print>
#include <string>
#include <type_traits>
#include <utility>

template <typename F, typename... Args>
    requires std::invocable<F, Args...>
constexpr decltype(auto) invocar(F&& f, Args&&... args)
    noexcept(std::is_nothrow_invocable_v<F, Args...>) {
    return std::invoke(std::forward<F>(f), std::forward<Args>(args)...);
}

struct Persona {
    std::string nombre;
    int edad;
    std::string saludar(std::string const& a) const {
        return nombre + " saluda a " + a;
    }
};

int sumar(int a, int b) { return a + b; }

int main() {
    Persona ana{"Ana", 31};
    int (*puntero)(int, int) = &sumar;
    auto por = [factor = 3](int n) { return n * factor; };

    std::println("{}", invocar(sumar, 2, 3));
    std::println("{}", invocar(puntero, 2, 3));
    std::println("{}", invocar(std::plus<>{}, 2, 3));
    std::println("{}", invocar(por, 5));
    std::println("{}", invocar(&Persona::saludar, ana, "Zoe"));
    std::println("{}", invocar(&Persona::edad, ana));

    invocar(&Persona::edad, ana) = 32;
    std::println("{}", ana.edad);
}
