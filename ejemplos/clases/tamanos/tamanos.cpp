#include <print>

// region: tipos
struct Pelada {
    int num;
    int den;
};

class Vestida {
public:
    Vestida(int num, int den) : num_{num}, den_{den} {}
    int numerador() const { return num_; }
    int denominador() const { return den_; }
    void cambiar(int num) { num_ = num; }
    static int hechas() { return hechas_; }

private:
    int num_;
    int den_;
    inline static int hechas_ = 0;
};

struct Vacia {};

struct ConVacia {
    Vacia v;
    int n;
};

struct ConVaciaSinSitio {
    [[no_unique_address]] Vacia v;
    int n;
};

struct ConDosVacias {
    [[no_unique_address]] Vacia v;
    [[no_unique_address]] Vacia w;
};
// endregion

int main() {
    std::println("Pelada            {}", sizeof(Pelada));
    std::println("Vestida           {}", sizeof(Vestida));
    std::println("Vacia             {}", sizeof(Vacia));
    std::println("ConVacia          {}", sizeof(ConVacia));
    std::println("ConVaciaSinSitio  {}", sizeof(ConVaciaSinSitio));
    std::println("ConDosVacias      {}", sizeof(ConDosVacias));
}
