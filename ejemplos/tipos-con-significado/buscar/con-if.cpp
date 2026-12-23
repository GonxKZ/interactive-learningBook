#include <optional>
#include <print>
#include <vector>

std::optional<std::size_t> buscar(const std::vector<int>& ids, int id) {
    for (std::size_t i = 0; i < ids.size(); ++i)
        if (ids[i] == id) return i;
    return std::nullopt;
}

int main() {
    std::vector<int> ids{7, 20, 31};
    std::vector<int> precios{125, 90, 300};
    if (auto sitio = buscar(ids, 99))
        std::println("cuesta {}", precios[*sitio]);
    else
        std::println("no está en la tienda");
}
