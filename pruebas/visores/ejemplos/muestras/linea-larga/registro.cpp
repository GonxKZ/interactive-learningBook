#include <chrono>
#include <cstdio>
#include <optional>
#include <string>
#include <unordered_map>
#include <utility>
#include <variant>
#include <vector>

// Cada sensor guarda, por nombre, una lista de lecturas con su instante. Una lectura puede faltar o ser de tres tipos.
using Registro = std::unordered_map<std::string, std::vector<std::pair<std::chrono::steady_clock::time_point, std::optional<std::variant<int, double, std::string>>>>>;

int main() {
    Registro registro;
    const auto ahora = std::chrono::steady_clock::now();
    registro["temperatura"].push_back({ahora, 21.5});
    registro["puerta"].push_back({ahora, std::string{"abierta"}});
    registro["humedad"].push_back({ahora, std::nullopt});
    std::printf("sensores: %zu, lecturas de temperatura: %zu, tamaño de una lectura: %zu bytes, tamaño de un Registro vacío: %zu bytes\n", registro.size(), registro["temperatura"].size(), sizeof(Registro::mapped_type::value_type), sizeof(Registro));
}
