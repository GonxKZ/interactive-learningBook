#include <expected>
#include <memory>
#include <optional>
#include <print>
#include <string>

enum class Fallo : unsigned char { vacio, no_es_numero, fuera_de_rango };

// region: mide
#define MIDE(...) std::println("{:<38}{:>3}", #__VA_ARGS__, sizeof(__VA_ARGS__))

int main() {
    MIDE(std::optional<bool>);
    MIDE(std::optional<int>);
    MIDE(std::optional<double>);
    MIDE(std::optional<std::unique_ptr<int>>);
    MIDE(std::optional<std::optional<bool>>);
    MIDE(std::expected<double, Fallo>);
    MIDE(std::expected<double, std::string>);
}
// endregion
