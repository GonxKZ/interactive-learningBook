#include <cstdio>

// region: tipos
struct Cerrar {
    void operator()(int*) const {}
};

struct Miembro {
    int* p;
    Cerrar d;
};
struct Heredada : Cerrar {
    int* p;
};
struct Con_atributo {
    int* p;
    [[no_unique_address]] Cerrar d;
};
// endregion

int main() {
    // region: medir
    std::printf("Cerrar        %zu\n", sizeof(Cerrar));
    std::printf("Miembro      %zu\n", sizeof(Miembro));
    std::printf("Heredada      %zu\n", sizeof(Heredada));
    std::printf("Con_atributo  %zu\n", sizeof(Con_atributo));
    // endregion
}
