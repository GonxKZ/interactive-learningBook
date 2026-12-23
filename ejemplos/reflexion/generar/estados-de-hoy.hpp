enum class Estado {
    quieto,    // sin moverse, pero mirando
    agachado, andando,
#ifdef CON_AGUA
    nadando,
#endif
    saltando = 10,
};
