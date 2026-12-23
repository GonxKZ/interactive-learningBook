#include <print>
#include <string>
#include <string_view>

// region: vista
std::string_view saludo(int hora) {
    std::string texto = hora < 14 ? "buenos días a todo el mundo" : "buenas tardes a todo el mundo";
    return texto;
}

int main() {
    const std::string_view texto = saludo(9);
    const char primera = texto[0];
    std::println("empieza por {}", primera);
}
// endregion
