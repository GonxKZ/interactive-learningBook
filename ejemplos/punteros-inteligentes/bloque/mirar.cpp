#include <cstdio>
#include <cstring>
#include <memory>

// region: mirar
// Con make_shared, los dos contadores están justo delante del objeto.
void mirar(const char* cuando, const int* objeto) {
    int contadores[2];
    std::memcpy(contadores, reinterpret_cast<const char*>(objeto) - 8, 8);
    std::printf("%-26s %d y %d\n", cuando, contadores[0], contadores[1]);
}
// endregion

int main() {
    // region: usar
    auto a = std::make_shared<int>(7);
    const int* objeto = a.get();
    mirar("un shared_ptr", objeto);
    auto b = a;
    mirar("dos", objeto);
    std::weak_ptr<int> w = a;
    mirar("dos y un weak_ptr", objeto);
    a.reset();
    mirar("uno y un weak_ptr", objeto);
    b.reset();
    mirar("solo el weak_ptr", objeto);
    // endregion
}
