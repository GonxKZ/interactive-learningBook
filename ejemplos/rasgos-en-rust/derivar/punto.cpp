#include <functional>
#include <iostream>
#include <unordered_set>

struct Punto {
    int x = 0;
    int y = 0;
    bool operator==(const Punto&) const = default;
};

template <>
struct std::hash<Punto> {
    std::size_t operator()(const Punto& p) const noexcept {
        return std::hash<int>{}(p.x) * 31 + std::hash<int>{}(p.y);
    }
};

int main() {
    Punto a{1, 2};
    Punto b = a;
    std::unordered_set<Punto> vistos{a, b, Punto{}};
    std::cout << (a == b) << ' ' << vistos.size() << '\n';
}
