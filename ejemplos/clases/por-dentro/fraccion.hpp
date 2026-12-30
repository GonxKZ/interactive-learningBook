#pragma once

class Fraccion {
public:
    int numerador() const;
    void cambiar(int num);

private:
    int num_ = 0;
    int den_ = 1;
};
