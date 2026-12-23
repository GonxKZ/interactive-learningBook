#pragma once
// Cómo cambia algo a lo largo de la vida de una chispa. `t` va de 0 a 1.

namespace con_virtual {
// region: virtual
class Curva {
public:
    virtual ~Curva() = default;
    virtual float en(float t) const = 0;
    float media() const {
        float suma = 0;
        for (int i = 0; i < 64; ++i) suma += en((i + 0.5F) / 64);
        return suma / 64;
    }
};
// endregion
struct Recta final : Curva {
    float hasta = 0;
    float en(float t) const override { return 1 + (hasta - 1) * t; }
};
struct Suave final : Curva {
    float hasta = 0;
    float en(float t) const override { return 1 + (hasta - 1) * t * t * (3 - 2 * t); }
};
struct Escalon final : Curva {
    float cuando = 0.5F;
    float en(float t) const override { return t < cuando ? 1.0F : 0.0F; }
};
}  // namespace con_virtual

namespace recurrente {
// region: crtp
template <class Concreta>
class Curva {
public:
    float media() const {
        const auto& yo = static_cast<const Concreta&>(*this);
        float suma = 0;
        for (int i = 0; i < 64; ++i) suma += yo.en((i + 0.5F) / 64);
        return suma / 64;
    }

private:
    Curva() = default;
    friend Concreta;
};

struct Recta : Curva<Recta> {
    float hasta = 0;
    float en(float t) const { return 1 + (hasta - 1) * t; }
};
// endregion
struct Suave : Curva<Suave> {
    float hasta = 0;
    float en(float t) const { return 1 + (hasta - 1) * t * t * (3 - 2 * t); }
};
struct Escalon : Curva<Escalon> {
    float cuando = 0.5F;
    float en(float t) const { return t < cuando ? 1.0F : 0.0F; }
};
}  // namespace recurrente

namespace explicito {
// region: explicito
class Curva {
public:
    float media(this const auto& yo) {
        float suma = 0;
        for (int i = 0; i < 64; ++i) suma += yo.en((i + 0.5F) / 64);
        return suma / 64;
    }
};

struct Recta : Curva {
    float hasta = 0;
    float en(float t) const { return 1 + (hasta - 1) * t; }
};
// endregion
struct Suave : Curva {
    float hasta = 0;
    float en(float t) const { return 1 + (hasta - 1) * t * t * (3 - 2 * t); }
};
struct Escalon : Curva {
    float cuando = 0.5F;
    float en(float t) const { return t < cuando ? 1.0F : 0.0F; }
};
}  // namespace explicito
