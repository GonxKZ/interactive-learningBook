#include <mutex>
#include <optional>
#include <tuple>
#include <type_traits>
#include <vector>

template <typename T>
struct Caja {
    explicit Caja(T x) : dentro{x} {}
    T dentro;
};

std::mutex cerrojo;

int main() {
    Caja caja{2.5};
    std::vector numeros{1, 2, 3};
    std::vector decimales(3, 1.5);
    std::pair pareja{1, "hola"};
    std::optional quizas{7};
    std::scoped_lock dentro{cerrojo};

    static_assert(std::is_same_v<decltype(caja), Caja<double>>);
    static_assert(std::is_same_v<decltype(numeros), std::vector<int>>);
    static_assert(std::is_same_v<decltype(decimales), std::vector<double>>);
    static_assert(std::is_same_v<decltype(pareja), std::pair<int, char const*>>);
    static_assert(std::is_same_v<decltype(quizas), std::optional<int>>);
    static_assert(std::is_same_v<decltype(dentro), std::scoped_lock<std::mutex>>);
}
