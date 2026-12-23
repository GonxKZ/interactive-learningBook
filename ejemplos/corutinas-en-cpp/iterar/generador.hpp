#pragma once
#include <coroutine>
#include <exception>
#include <utility>

template <class T>
class generador {
public:
    struct promise_type {
        const T *actual = nullptr;

        generador get_return_object() { return generador{mango::from_promise(*this)}; }
        std::suspend_always initial_suspend() noexcept { return {}; }
        std::suspend_always final_suspend() noexcept { return {}; }
        std::suspend_always yield_value(const T &valor) noexcept {
            actual = &valor;
            return {};
        }
        void return_void() noexcept {}
        void unhandled_exception() { throw; }
    };

    using mango = std::coroutine_handle<promise_type>;

    generador(generador &&otro) noexcept : marco(std::exchange(otro.marco, nullptr)) {}
    generador &operator=(generador otro) noexcept {
        std::swap(marco, otro.marco);
        return *this;
    }
    ~generador() {
        if (marco) marco.destroy();
    }

    /** Hace seguir a la corutina. Dice si ha dado otro valor. */
    bool siguiente() {
        marco.resume();
        return !marco.done();
    }
    const T &valor() const { return *marco.promise().actual; }

    // region: recorrer
    struct fin {};
    class cursor {
    public:
        explicit cursor(generador &g) : de(&g), queda(g.siguiente()) {}
        const T &operator*() const { return de->valor(); }
        cursor &operator++() {
            queda = de->siguiente();
            return *this;
        }
        bool operator==(fin) const { return !queda; }

    private:
        generador *de;
        bool queda;
    };
    cursor begin() { return cursor{*this}; }
    fin end() { return {}; }
    // endregion

private:
    explicit generador(mango m) : marco(m) {}
    mango marco;
};
