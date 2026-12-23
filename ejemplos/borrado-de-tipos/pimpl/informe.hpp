#pragma once
#include <memory>
#include <string>

class Informe {
public:
    explicit Informe(std::string titulo);
    ~Informe();
    Informe(Informe&&) noexcept;
    Informe& operator=(Informe&&) noexcept;

    void apuntar(int nota);
    double media() const;

private:
    struct Dentro;
    std::unique_ptr<Dentro> dentro_;
};
