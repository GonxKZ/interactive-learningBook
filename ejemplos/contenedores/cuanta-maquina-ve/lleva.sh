echo "esta máquina lleva encendida $(cut -d. -f1 /proc/uptime) segundos"
echo "su primer proceso lleva en marcha $(ps -o etimes= -p 1) segundos"
