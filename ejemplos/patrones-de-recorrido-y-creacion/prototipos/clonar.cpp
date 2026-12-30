#include <memory>
#include <print>
#include <vector>

struct Tridente {
    int filo = 10;
};

// region: clona
struct Monstruo {
    virtual ~Monstruo() = default;
    virtual std::unique_ptr<Monstruo> clona() const = 0;
    virtual void golpea() = 0;
    virtual int filo() const = 0;
};
struct Demonio : Monstruo {
    std::unique_ptr<Monstruo> clona() const override {
        return std::make_unique<Demonio>(*this);
    }
    void golpea() override { --tridente->filo; }
    int filo() const override { return tridente->filo; }
    std::shared_ptr<Tridente> tridente = std::make_shared<Tridente>();
};
// endregion

// region: hondo
struct DemonioHondo : Demonio {
    std::unique_ptr<Monstruo> clona() const override {
        auto otro = std::make_unique<DemonioHondo>(*this);
        otro->tridente = std::make_shared<Tridente>(*tridente);
        return otro;
    }
};
// endregion

void pelea(const char* como, const Monstruo& prototipo) {
    const auto uno = prototipo.clona(), otro = prototipo.clona();
    for (int i = 0; i < 4; ++i) uno->golpea();
    std::println("{:<22} filo {} y {}, y el del siguiente, {}", como,
                 uno->filo(), otro->filo(), prototipo.clona()->filo());
}

int main() {
    pelea("copiando el puntero", Demonio{});
    pelea("copiando el tridente", DemonioHondo{});
}
