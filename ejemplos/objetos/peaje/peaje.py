"""Un peaje con un solo cobrador. Cada vehículo es un proceso con su propia vida, a la manera de Simula I."""
from heapq import heappop, heappush

# region: vehiculo
def vehiculo(nombre, llega, tarda):
    yield llega                               # hasta entonces no existe para el peaje
    llegada = ahora
    espera = max(cabina["libre"] - ahora, 0)
    cabina["libre"] = ahora + espera + tarda
    yield espera + tarda                      # la cola, y lo que se tarda en pagar
    print(f"{ahora:3} s: pasa {nombre}, que ha estado {ahora - llegada} s")
# endregion

# region: agenda
def simula(procesos):
    global ahora
    agenda = [(0, turno, proceso) for turno, proceso in enumerate(procesos)]
    while agenda:
        ahora, turno, proceso = heappop(agenda)       # el que se despierta antes
        pausa = next(proceso, None)
        if pausa is not None:
            heappush(agenda, (ahora + pausa, turno, proceso))
# endregion

ahora = 0
cabina = {"libre": 0}
simula([
    vehiculo("el autobús", llega=3, tarda=20),
    vehiculo("el camión", llega=0, tarda=15),
    vehiculo("otro camión", llega=60, tarda=15),
])
