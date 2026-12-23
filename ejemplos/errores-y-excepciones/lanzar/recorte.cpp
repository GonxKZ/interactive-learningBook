#include <cstdio>
#include <stdexcept>
#include <string>

// region: clase
class FalloDeLinea : public std::runtime_error {
public:
    FalloDeLinea(int linea, const std::string& que)
        : std::runtime_error(que), texto_("línea " + std::to_string(linea) + ": " + que) {}
    const char* what() const noexcept override { return texto_.c_str(); }

private:
    std::string texto_;
};

void leer() { throw FalloDeLinea(3, "falta un igual"); }
// endregion

// region: relanzar
void relanzar_a_secas() {
    try {
        leer();
    } catch (const std::runtime_error&) {
        throw;
    }
}

void relanzar_la_variable() {
    try {
        leer();
    } catch (const std::runtime_error& e) {
        throw e;
    }
}
// endregion

int main() {
    // region: atrapar
    try {
        leer();
    } catch (std::runtime_error e) {
        std::printf("por valor:       %s\n", e.what());
    }
    try {
        leer();
    } catch (const std::runtime_error& e) {
        std::printf("por referencia:  %s\n", e.what());
    }
    // endregion
    try {
        relanzar_a_secas();
    } catch (const std::runtime_error& e) {
        std::printf("con «throw;»:    %s\n", e.what());
    }
    try {
        relanzar_la_variable();
    } catch (const std::runtime_error& e) {
        std::printf("con «throw e;»:  %s\n", e.what());
    }
}
