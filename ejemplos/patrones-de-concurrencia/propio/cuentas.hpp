#pragma once
#include <pthread.h>

#include <mutex>

// region: cuatro
inline long de_todos = 0;
inline std::mutex cerrojo;
[[gnu::noipa]] inline void con_cerrojo() {
    const std::lock_guard c{cerrojo};
    ++de_todos;
}

inline pthread_key_t llave = [] {  // como se hacía en 1997
    pthread_key_t k;
    pthread_key_create(&k, [](void* p) { delete static_cast<long*>(p); });
    return k;
}();
[[gnu::noipa]] inline void con_llave() {
    auto* mia = static_cast<long*>(pthread_getspecific(llave));
    if (mia == nullptr) {  // la primera vez de este hilo
        mia = new long{0};
        pthread_setspecific(llave, mia);
    }
    ++*mia;
}

inline thread_local long de_este = 0;
[[gnu::noipa]] inline void con_thread_local() { ++de_este; }

[[gnu::noipa]] inline void como_parametro(long& mia) { ++mia; }
// endregion
