#pragma once

struct termometro {
    int sensor;
    int grados;
};

const struct termometro *termometro_leer(void);
