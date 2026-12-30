#pragma once
#include <memory>
#include <string>

struct Monstruo {
    virtual ~Monstruo() = default;
    virtual std::string nombre() const = 0;
};
struct Duende : Monstruo {
    std::string nombre() const override { return "duende"; }
};
struct Mago : Monstruo {
    std::string nombre() const override { return "mago"; }
};
struct Dragon : Monstruo {
    std::string nombre() const override { return "dragón"; }
};
