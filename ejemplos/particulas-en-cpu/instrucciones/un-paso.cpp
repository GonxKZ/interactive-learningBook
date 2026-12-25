// Da diez pasos, avisa, da uno y vuelve a avisar. Al compilar se dice la versión: -DVERSION='"p4.cpp"'.
#include <csignal>

#define main programa_suelto
#include VERSION
#undef main

int main() {
    constexpr int cuantas = 1024;
    Caja caja(partida(cuantas, 2026), lado_para(cuantas), 1);
    caja.avanzar(10);
    std::raise(SIGUSR1);
    caja.avanzar(1);
    std::raise(SIGUSR2);
}
