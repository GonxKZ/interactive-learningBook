"""Lo que hace cada protocolo con las mismas dos parejas."""
from almacen import Instantanea
from escenas import BANCO, GUARDIA, MEDICOS, SALDOS
from niveles import PROTOCOLOS
from sesiones import corre, cuantos_pasos, ordenes, vale


def reparte(protocolo, datos, programas):
    mal = abortan = bloqueos = todas = 0
    for orden in ordenes([cuantos_pasos(datos, p) for p in programas]):
        almacen = protocolo(datos)
        sesiones, interbloqueos = corre(almacen, programas, orden)
        mal += not vale(datos, programas, almacen, sesiones)
        abortan += any(s.fin == "aborta" for s in sesiones)
        bloqueos += interbloqueos > 0
        todas += 1
    return mal, abortan, bloqueos, todas


PAREJAS = (("traspaso e intereses", SALDOS, BANCO),
           ("médicos de guardia", GUARDIA, MEDICOS))

if __name__ == "__main__":
    for titulo, datos, programas in PAREJAS:
        todas = reparte(Instantanea, datos, programas)[-1]
        print(f"{titulo}, {todas} intercalaciones")
        print(" " * 18 + "acaba mal  alguna aborta  interbloqueo")
        for nombre, protocolo in PROTOCOLOS.items():
            mal, abortan, bloqueos, _ = reparte(
                protocolo, datos, programas)
            print(f"  {nombre:16}{mal:9}{abortan:15}{bloqueos:14}")
