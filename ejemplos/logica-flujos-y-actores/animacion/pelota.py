"""Una partícula que va a 3 por segundo y rebota en una pared que está en 10."""

# region: cuadro-a-cuadro
def cuadro_a_cuadro(segundos, dt):
    x, v, t = 0, 3, 0
    while t < segundos:
        x += v * dt
        if x >= 10:
            v = -v
        t += dt
    return x
# endregion

# region: descrita
def recta(x0, v, t0=0):
    return lambda t: x0 + v * (t - t0)

def hasta(antes, instante, despues):
    return lambda t: antes(t) if t <= instante else despues(t)

choque = 10 / 3
pelota = hasta(recta(0, 3), choque, recta(10, -3, choque))
# endregion

print(f"descrita: {pelota(6):.2f}")
for por_segundo in (1, 2, 4, 64):
    print(f"cuadro a cuadro, {por_segundo:2} por segundo: {cuadro_a_cuadro(6, 1 / por_segundo):.2f}")
