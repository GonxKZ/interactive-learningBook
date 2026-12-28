#include <cstdio>
#include <stdexcept>

int main() {
    // region: orden
    try {
        throw std::out_of_range("fuera");
    } catch (const std::logic_error&) {
        std::puts("un error de lógica");
    } catch (const std::out_of_range&) {
        std::puts("un índice fuera de sitio");
    }
    // endregion
}
