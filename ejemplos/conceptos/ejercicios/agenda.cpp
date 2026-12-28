#include <concepts>
#include <cstddef>
#include <functional>
#include <map>
#include <print>
#include <set>
#include <string>
#include <unordered_map>
#include <vector>

template <typename D>
concept Diccionario = requires(D d, D const& fijo, D::key_type clave) {
    typename D::mapped_type;
    { d[clave] } -> std::same_as<typename D::mapped_type&>;
    { fijo.size() } noexcept -> std::convertible_to<std::size_t>;
    { fijo.contains(clave) } -> std::same_as<bool>;
    requires std::default_initializable<typename D::mapped_type>;
};

std::size_t sin_repetir(Diccionario auto& cuenta, auto const& claves) {
    for (auto const& una : claves) cuenta[una] += 1;
    return cuenta.size();
}

struct SinNada {
    explicit SinNada(int) {}
};

static_assert(Diccionario<std::map<std::string, int>>);
static_assert(Diccionario<std::unordered_map<int, double>>);
static_assert(!Diccionario<std::set<int>>);
static_assert(!Diccionario<std::vector<int>>);
static_assert(!Diccionario<std::map<int, SinNada>>);

int main() {
    std::map<std::string, int> cuenta;
    std::vector<std::string> palabras{"uno", "dos", "uno"};
    std::println("{}", sin_repetir(cuenta, palabras));
}
