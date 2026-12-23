#include <cstdio>
#include <map>
#include <optional>
#include <string>
#include <variant>
#include <vector>

std::optional<int> buscar(const std::vector<int>& notas, int nota) {
    for (std::size_t i = 0; i < notas.size(); ++i)
        if (notas[i] == nota) return static_cast<int>(i);
    return std::nullopt;
}

int main() {
    std::vector notas{7, 4, 9};
    std::map<std::string, int> edades{{"Ada", 36}, {"Alan", 41}};
    for (const auto& [nombre, edad] : edades)
        std::printf("%s tiene %d\n", nombre.c_str(), edad);
    if (auto donde = buscar(notas, 9)) std::printf("el 9, en %d\n", *donde);
    if (!buscar(notas, 5)) std::printf("ningún 5\n");
    std::variant<int, std::string> dato = "hola";
    std::printf("guarda un %s\n", dato.index() == 0 ? "int" : "texto");
}
