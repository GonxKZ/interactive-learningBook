#include <print>
#include <string>
#include <vector>

#include "audio.hpp"

class Altavoces final : public Audio {
public:
    void suena(int sonido) override { std::println("  suena {}", sonido); }
};

// region: apunta
class Apunta final : public Audio {  // envuelve a otro y lo cuenta
public:
    Apunta(Audio& dentro, std::vector<int>& diario)
        : dentro_{dentro}, diario_{diario} {}
    void suena(int sonido) override {
        diario_.push_back(sonido);
        dentro_.suena(sonido);
    }

private:
    Audio& dentro_;
    std::vector<int>& diario_;
};
// endregion

void crea_el_menu() { Guia::audio().suena(1); }

int main() {
    // region: orden
    std::println("el menú, antes que el audio");
    crea_el_menu();  // no suena, y nadie se queja
    Altavoces altavoces;
    Guia::registra(&altavoces);
    std::println("el menú, después");
    crea_el_menu();
    // endregion

    // region: envuelve
    std::vector<int> diario;
    Apunta apunta{Guia::audio(), diario};
    Guia::registra(&apunta);
    crea_el_menu();
    Guia::audio().suena(7);
    // endregion
    std::println("en el diario hay {}", diario.size());
    Guia::registra(nullptr);
}
