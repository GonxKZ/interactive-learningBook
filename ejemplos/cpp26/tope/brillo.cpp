#include <cstdio>
#include <numeric>
#include <version>

int main() {
    unsigned char brillo = 250;
#ifdef CON_EL_NOMBRE_DE_N5050
    brillo = std::saturating_add(brillo, static_cast<unsigned char>(20));
#else
    brillo = std::add_sat(brillo, static_cast<unsigned char>(20));
#endif
    std::printf("250 + 20 = %d, y la macro vale %ld\n", brillo, __cpp_lib_saturation_arithmetic);
}
