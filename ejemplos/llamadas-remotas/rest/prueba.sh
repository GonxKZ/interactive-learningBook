# Dos servidores iguales y un intermediario delante, que les reparte las peticiones.
python3 cine.py 7301 A & python3 cine.py 7302 B &
python3 intermediario.py 7300 7301 7302 &
trap 'kill $(jobs -p)' EXIT
for puerto in 7300 7301 7302; do
    until (: </dev/tcp/127.0.0.1/$puerto) 2>/dev/null; do sleep 0.05; done
done
rm -f visitas.txt

pide() { printf '%-34s' "$1"; curl -s -b sesion=ana "localhost:7300/$1"; }

case $1 in
con)
    pide 'elige?butaca=3'; pide 'elige?butaca=4'; pide 'elige?butaca=5'
    pide total; pide total ;;
sin)
    pide 'cuenta?butacas=3'; pide 'cuenta?butacas=3,4'
    pide 'cuenta?butacas=3,4,5'; pide 'cuenta?butacas=3,4,5' ;;
cartel)
    for i in 1 2 3 4 5; do pide cartel; done ;;
esac
echo; echo 'lo que ha llegado a los servidores'; cat visitas.txt
