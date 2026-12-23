#include <print>
#include <vector>

int buscar(const std::vector<int>& ids, int id) {
    for (int i = 0; i < static_cast<int>(ids.size()); ++i)
        if (ids[i] == id) return i;
    return -1;
}

int main() {
    std::vector<int> ids{7, 20, 31};
    std::vector<int> precios{125, 90, 300};
    std::println("cuesta {}", precios[buscar(ids, 20)]);
    std::println("cuesta {}", precios[buscar(ids, 99)]);
}
