#pragma once
#include <chrono>

struct Reloj {
    virtual double ahora() = 0;  // en segundos
    virtual ~Reloj() = default;
};
struct RelojDeVerdad : Reloj {
    double ahora() override {
        return std::chrono::duration<double>(std::chrono::steady_clock::now().time_since_epoch()).count();
    }
};
struct RelojDeMentira : Reloj {
    double hora = 0;
    double ahora() override { return hora; }
};
