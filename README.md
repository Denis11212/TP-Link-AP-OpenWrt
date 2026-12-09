# TP-Link AP для OpenWrt

Управление точкой доступа TP-Link (Archer BE900 и др. с SG-прошивкой) из LuCI на роутере с OpenWrt. Мост работает через библиотеку [tplinkrouterc6u](https://github.com/AlexandrErohin/TP-Link-Archer-C6U).

Проект учебный, цель — довести до состояния, когда не стыдно отправить в официальный репозиторий OpenWrt.

# Установка
```ash
opkg update
opkg install tplinkap_0.1-r1_all-owrt24.10.8-all.ipk
opkg install luci-app-tplinkap_0.1-r1_all-owrt24.10.8-all.ipk
opkg install luci-i18n-tplinkap-ru_0_all-owrt24.10.8-all.ipk

# Позже, далее нужно будет интегрировать в исходники.
opkg install python3-pip
pip3 install tplinkrouterc6u
```

## Возможности
- Обзор: модель, прошивка, CPU/RAM, порты, диапазоны, клиенты TP-Link (Wi-Fi + Ethernet)
- Wi-Fi: SSID/канал/шифрование, включение диапазонов, редактирование SSID/пароля/канала
- Клиенты: все устройства сети (TP-Link + leases/ARP самого OpenWrt), блокировка
- Сеть: резервации DHCP, проброс портов, DHCP, WAN renew/release
- VPN: серверы OpenVPN/PPTP, VPN-клиент
- Сигнал в dBm с иконками как в luci-mod-network/wireless

## Требования
- OpenWrt 23.05+ / 24.10+, LuCI (client-side JS)
- python3 и библиотека tplinkrouterc6u (пока: `pip install tplinkrouterc6u`)

## Установка (вручную, до появления пакетов)
Скопировать 5 файлов из `package/luci-app-tplinkap/root` и `htdocs` по путям,
`chmod +x /usr/libexec/rpcd/tplinkap`, задать пароль в UCI, перезапустить rpcd/uhttpd.

## Планы
- Упаковать python3-tplinkrouterc6u и python3-macaddress
- CI: сборка .ipk/.apk (пакет all, без компиляции)
- po/ru перевод, отправка в официальный репозиторий

Issues и PR приветствуются.
