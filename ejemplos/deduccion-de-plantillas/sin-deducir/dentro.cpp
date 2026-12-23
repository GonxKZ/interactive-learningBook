#include <vector>

template <typename Lista>
void primera(typename Lista::value_type) {}

template <typename T>
void con_defecto(T = 7) {}

template <int N>
void una_menos(int (&)[N + 1]) {}

int main() {
    std::vector notas{7, 9, 4};
    int fijas[4]{};
    primera<std::vector<int>>(7);
    con_defecto(2.5);
    una_menos<3>(fijas);
#ifdef PRIMERA
    primera(notas.front());
#endif
#ifdef DEFECTO
    con_defecto();
#endif
#ifdef MENOS
    una_menos(fijas);
#endif
}
