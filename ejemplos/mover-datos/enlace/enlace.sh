#!/usr/bin/env bash
# Qué dispositivos cuelgan de PCIe, por cuántos carriles y a qué velocidad van ahora mismo.
echo "nodos de memoria: $(ls -d /sys/devices/system/node/node[0-9]* | wc -l)"
for sitio in /sys/bus/pci/devices/*; do
  [ -r "$sitio/current_link_speed" ] || continue
  case $(cat "$sitio/class") in
    0x0108*) que='disco' ;;
    0x0200*) que='red por cable' ;;
    0x0280*) que='red sin cable' ;;
    0x0300*) [ -d "$sitio/driver/module/drivers/pci:nvidia" ] && que='tarjeta gráfica' || que='gráficos del procesador' ;;
    *) continue ;;
  esac
  ahora=$(cat "$sitio/current_link_speed") ; tope=$(cat "$sitio/max_link_speed")
  echo "$que: $(cat "$sitio/current_link_width") carriles, ahora a ${ahora% PCIe}, como mucho a ${tope% PCIe}, direcciones traducidas: $(cat "$sitio/iommu_group/type")"
done
