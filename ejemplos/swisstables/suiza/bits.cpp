#include <cstdio>

#include "suiza.hpp"

// region: hashes
// Un hash bueno y dos que dejan bits casi fijos.
u64 bueno(u64 k) { return mezclar(k); }
u64 bajos_fijos(u64 k) { return mezclar(k) & ~u64{127}; }           // H2 vale siempre 0
u64 altos_fijos(u64 k) { return mezclar(k) & 127; }                 // H1 vale siempre 0
u64 la_propia_clave(u64 k) { return k; }
// endregion

template <u64 (*Hash)(u64)>
void probar(const char* nombre, u64 paso) {
    const std::size_t casillas = 1u << 12;
    Suiza<Hash> t(casillas);
    const u64 n = casillas * 3 / 4;
    for (u64 i = 1; i <= n; ++i) t.colocar({i * paso, 1});
    typename Suiza<Hash>::Cuenta si, no;
    for (u64 i = 1; i <= n; ++i) t.contar(i * paso, si);
    for (u64 i = n + 1; i <= 2 * n; ++i) t.contar(i * paso, no);
    std::printf("%-34s %7.2f %7.2f %12.2f %7.2f\n", nombre, double(si.claves) / double(n), double(si.grupos) / double(n),
                double(no.claves) / double(n), double(no.grupos) / double(n));
}

int main() {
    std::puts("3072 claves en 4096 casillas           si está            si no está");
    std::puts("                                    claves  grupos       claves  grupos");
    probar<bueno>("todos los bits mezclados", 1);
    probar<bajos_fijos>("H2 siempre 0", 1);
    probar<altos_fijos>("H1 siempre 0", 1);
    probar<la_propia_clave>("la clave tal cual, 1, 2, 3…", 1);
    probar<la_propia_clave>("la clave tal cual, de 128 en 128", 128);
}
