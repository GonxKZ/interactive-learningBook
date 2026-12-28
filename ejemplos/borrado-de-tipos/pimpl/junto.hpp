#pragma once
#include <string>
#include <vector>

class Junto {
public:
    explicit Junto(std::string titulo);
    void apuntar(int nota);
    double media() const;

private:
    std::string titulo_;
#ifdef CAMBIO
    std::string autor_;
#endif
    std::vector<int> notas_;
};
