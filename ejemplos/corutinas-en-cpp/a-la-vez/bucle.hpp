#pragma once
#include <coroutine>
#include <queue>
#include <vector>

// region: bucle
/** Un reloj de mentira: en vez de esperar, salta a la hora del siguiente aviso. */
class bucle {
public:
    struct pausa {
        bucle &reloj;
        int cuanto;
        bool await_ready() const noexcept { return cuanto <= 0; }
        void await_suspend(std::coroutine_handle<> quien) { reloj.avisos.push({reloj.hora + cuanto, reloj.orden++, quien}); }
        void await_resume() const noexcept {}
    };

    int ahora() const { return hora; }
    pausa duerme(int milisegundos) { return {*this, milisegundos}; }

    void corre() {
        while (!avisos.empty()) {
            aviso siguiente = avisos.top();
            avisos.pop();
            hora = siguiente.cuando;
            siguiente.quien.resume();
        }
    }

private:
    struct aviso {
        int cuando;
        int orden;
        std::coroutine_handle<> quien;
        bool operator<(const aviso &otro) const { return cuando != otro.cuando ? cuando > otro.cuando : orden > otro.orden; }
    };
    std::priority_queue<aviso> avisos;
    int hora = 0;
    int orden = 0;
};
// endregion
