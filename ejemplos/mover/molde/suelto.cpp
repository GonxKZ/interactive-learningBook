#include <string>
#include <utility>

int main() {
    // region: suelto
    std::string a = "un texto";
    std::move(a);
    // endregion
}
