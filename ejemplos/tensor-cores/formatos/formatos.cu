#include <cuda_fp4.h>
#include <cuda_fp6.h>
#include <cuda_fp8.h>

#include <cmath>
#include <cstdio>

struct Formato {
    const char *nombre;
    int exponente, mantisa;
    bool infinitos;  // si no, el exponente más alto también sirve para números
    int al_final;    // códigos del exponente más alto que se quedan sin número
};

// region: leer
double valor(const Formato &f, unsigned bits) {
    const unsigned m = bits & ((1u << f.mantisa) - 1), e = bits >> f.mantisa & ((1u << f.exponente) - 1);
    const double signo = bits >> (f.exponente + f.mantisa) & 1 ? -1 : 1;
    const int sesgo = (1 << (f.exponente - 1)) - 1;
    if (e == 0) return signo * std::ldexp(m, 1 - sesgo - f.mantisa);
    return signo * std::ldexp((1u << f.mantisa) + m, int(e) - sesgo - f.mantisa);
}
// endregion

template <typename T, typename Hacer>
void contrastar(const Formato &f, Hacer hacer) {
    int iguales = 0, nada = 0;
    const int codigos = 1 << (1 + f.exponente + f.mantisa);
    for (int bits = 0; bits < codigos; bits++) {
        const float de_cuda = static_cast<float>(hacer(bits));
        if (std::isfinite(de_cuda)) iguales += de_cuda == valor(f, bits);
        else nada++;
    }
    std::printf("%-10s %3d de %3d iguales, y %d que no son números\n", f.nombre, iguales, codigos, nada);
}

int main() {
    const Formato FP32{"FP32", 8, 23, true, 0}, TF32{"TF32", 8, 10, true, 0}, BF16{"BF16", 8, 7, true, 0},
        FP16{"FP16", 5, 10, true, 0}, E5M2{"FP8 e5m2", 5, 2, true, 0}, E4M3{"FP8 e4m3", 4, 3, false, 1},
        E3M2{"FP6 e3m2", 3, 2, false, 0}, E2M3{"FP6 e2m3", 2, 3, false, 0}, E2M1{"FP4 e2m1", 2, 1, false, 0};
    std::printf("%-10s %5s %6s %8s %12s %14s %14s\n", "", "bits", "expon.", "mantisa", "el mayor", "tras el 1 va",
                "el menor > 0");
    for (const Formato &f : {FP32, TF32, BF16, FP16, E5M2, E4M3, E3M2, E2M3, E2M1}) {
        const unsigned alto = (1u << f.exponente) - 1 - (f.infinitos ? 1 : 0);
        const unsigned mayor = (alto << f.mantisa) + (1u << f.mantisa) - 1 - f.al_final;
        const unsigned uno = ((1u << (f.exponente - 1)) - 1) << f.mantisa;
        std::printf("%-10s %5d %6d %8d %12.6g %14.8g %14.3g\n", f.nombre, 1 + f.exponente + f.mantisa, f.exponente,
                    f.mantisa, valor(f, mayor), valor(f, uno + 1), valor(f, 1));
    }
    std::puts("\ncontra las conversiones de CUDA, código a código");
    contrastar<__nv_fp8_e5m2>(E5M2, [](int b) { __nv_fp8_e5m2 x; x.__x = b; return x; });
    contrastar<__nv_fp8_e4m3>(E4M3, [](int b) { __nv_fp8_e4m3 x; x.__x = b; return x; });
    contrastar<__nv_fp6_e3m2>(E3M2, [](int b) { __nv_fp6_e3m2 x; x.__x = b; return x; });
    contrastar<__nv_fp6_e2m3>(E2M3, [](int b) { __nv_fp6_e2m3 x; x.__x = b; return x; });
    contrastar<__nv_fp4_e2m1>(E2M1, [](int b) { __nv_fp4_e2m1 x; x.__x = b; return x; });
}
