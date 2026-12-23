#include <print>
#include <string>

struct Chispa {
    float vida = 1, brillo = 1;
    std::string textura;
};

// region: pasos
class Chispero {
public:
    auto& que_dure(this auto& yo, float s) {
        yo.chispa.vida = s;
        return yo;
    }
    auto& que_brille(this auto& yo, float b) {
        yo.chispa.brillo = b;
        return yo;
    }
    Chispa chispa{};
};

class ConTextura : public Chispero {
public:
    auto& pintada(this auto& yo, const char* t) {
        yo.chispa.textura = t;
        return yo;
    }
};
// endregion

int main() {
    // region: usa
    ConTextura receta;
    receta.que_dure(2).pintada("humo.png").que_brille(0.5F);
    const Chispa c = receta.chispa;
    // endregion
    std::println("{} s, brillo {}, {}", c.vida, c.brillo, c.textura);
}
