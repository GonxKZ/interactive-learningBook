#include <cerrno>
#include <cstring>
#include <fstream>
#include <print>

// region: callado
void guardar_y_olvidar(const char* ruta) {
    std::ofstream archivo{ruta};
    archivo << "nivel 7\n";
    if (archivo) std::println("escrito en {}", ruta);
}
// endregion

// region: preguntando
void guardar_y_preguntar(const char* ruta) {
    std::ofstream archivo{ruta};
    archivo << "nivel 7\n";
    archivo.close();
    if (!archivo) throw std::system_error{errno, std::generic_category(), ruta};
    std::println("guardado en {}", ruta);
}
// endregion

int main() {
    guardar_y_olvidar("/dev/full");
    try {
        guardar_y_preguntar("/dev/full");
    } catch (const std::system_error& e) {
        std::println("{}", e.what());
    }
}
