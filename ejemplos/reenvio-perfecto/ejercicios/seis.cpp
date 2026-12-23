#include <string>
#include <type_traits>
#include <utility>

template <typename T, typename Real, typename Parametro>
constexpr bool comprobar = std::is_same_v<T, Real> && std::is_same_v<T&&, Parametro>;

template <typename Real, typename Parametro, typename T>
void f(T&&) { static_assert(comprobar<T, Real, Parametro>); }

int leer() { return 7; }
int& guardada() { static int n = 7; return n; }

int main() {
    int nota = 7;
    int const fija = 7;
    int& otra = nota;
    int&& prestada = 7;

    f<int&, int&>(nota);
    f<int const&, int const&>(fija);
    f<int&, int&>(otra);
    f<int&, int&>(prestada);
    f<int, int&&>(std::move(prestada));
    f<int, int&&>(leer());
    f<int&, int&>(guardada());
    f<char const (&)[5], char const (&)[5]>("hola");
}
