include $(TOPDIR)/rules.mk

PKG_NAME:=luci-app-tplinkap
PKG_VERSION:=0.1
PKG_RELEASE:=1

PKG_LICENSE:=GPL-3.0-only
PKG_MAINTAINER:=Denis <denis2371@gmail.com>

LUCI_TITLE:=LuCI support for TP-Link access points
LUCI_DESCRIPTION:=Monitor and control TP-Link access points via tplinkrouterc6u.
LUCI_DEPENDS:=+luci-base +python3
LUCI_PKGARCH:=all
LUCI_MAINTAINER:=Denis <denis2371@gmail.com>

# TODO: библиотека tplinkrouterc6u пока ставится через pip.
# Для официального репозитория её нужно упаковать (python3-tplinkrouterc6u
# + python3-macaddress) и добавить сюда в LUCI_DEPENDS.

define Package/luci-app-tplinkap/conffiles
/etc/config/tplinkap
endef

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature
