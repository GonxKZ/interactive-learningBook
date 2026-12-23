#include <cstdio>
#include <string>
#include <system_error>

// region: categoria
enum class Fallo { sin_puerto = 1, no_es_un_numero };

template <>
struct std::is_error_code_enum<Fallo> : std::true_type {};

class DeConfiguracion : public std::error_category {
public:
    const char* name() const noexcept override { return "configuración"; }
    std::string message(int valor) const override {
        switch (static_cast<Fallo>(valor)) {
            case Fallo::sin_puerto: return "no dice el puerto";
            case Fallo::no_es_un_numero: return "el puerto no es un número";
        }
        return "?";
    }
};

std::error_code make_error_code(Fallo f) {
    static const DeConfiguracion categoria;
    return {static_cast<int>(f), categoria};
}
// endregion

// region: usar
std::error_code leer(int caso) {
    if (caso == 0) return {};
    if (caso == 1) return Fallo::no_es_un_numero;
    return std::make_error_code(std::errc::no_such_file_or_directory);
}

int main() {
    for (int caso : {0, 1, 2}) {
        std::error_code e = leer(caso);
        std::printf("%d de «%s»: %s\n", e.value(), e.category().name(), e ? e.message().c_str() : "bien");
    }
}
// endregion
