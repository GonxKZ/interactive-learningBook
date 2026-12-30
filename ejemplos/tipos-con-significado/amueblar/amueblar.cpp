#include <print>
#include <string>
#include <unordered_map>

struct IdUsuario {
    explicit IdUsuario(int v) : valor{v} {}
    bool operator==(const IdUsuario&) const = default;
    int valor;
};

template <>
struct std::hash<IdUsuario> {
    std::size_t operator()(IdUsuario id) const noexcept { return std::hash<int>{}(id.valor); }
};

template <>
struct std::formatter<IdUsuario> : std::formatter<int> {
    auto format(IdUsuario id, std::format_context& donde) const {
        return std::formatter<int>::format(id.valor, donde);
    }
};

int main() {
    std::unordered_map<IdUsuario, std::string> nombres{{IdUsuario{10}, "Ana"}};
    std::println("{} es {}", IdUsuario{10}, nombres.at(IdUsuario{10}));
}
