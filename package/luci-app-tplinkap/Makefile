include $(TOPDIR)/rules.mk

PKG_NAME:=luci-app-tplinkap
PKG_VERSION:=0.1
PKG_RELEASE:=1

PKG_LICENSE:=GPL-3.0-only
PKG_MAINTAINER:=Denis <denis2371@gmail.com>

LUCI_TITLE:=LuCI support for TP-Link access points
LUCI_DESCRIPTION:=Web interface for the tplinkap bridge (TP-Link access points).
LUCI_DEPENDS:=+tplinkap +luci-base
LUCI_PKGARCH:=all
LUCI_MAINTAINER:=Denis <denis2371@gmail.com>

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature
