#include <print>
#include <string>
#include <type_traits>

struct Persona {
    std::string nombre;
};

int& mayor(int& a, int& b);
void avisar(std::string const&) noexcept;

using Mayor = decltype(mayor);
using Avisar = decltype(avisar);
using Nombre = decltype(&Persona::nombre);

template <typename F, typename... Args>
using Da = std::invoke_result_t<F, Args...>;

static_assert(std::is_same_v<Da<Mayor, int&, int&>, int&>);
static_assert(std::is_same_v<Da<Nombre, Persona&>, std::string&>);
static_assert(std::is_same_v<Da<Nombre, Persona>, std::string&&>);

int main() {
    std::println("{}", std::is_invocable_v<Mayor, int&, int&>);
    std::println("{}", std::is_invocable_v<Mayor, int, int>);
    std::println("{}", std::is_invocable_v<Avisar, char const*>);
    std::println("{}", std::is_nothrow_invocable_v<Avisar, char const*>);
    std::println("{}", std::is_nothrow_invocable_v<Avisar, std::string>);
    std::println("{}", std::is_invocable_r_v<int, Avisar, std::string>);
}
