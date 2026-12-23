#include <format>
#include <string>

// region: formato
std::string nota(const std::string &quien) {
    return std::format("{:<8}{:.2f}", quien);  // falta el segundo valor
}
// endregion
