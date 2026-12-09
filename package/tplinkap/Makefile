include $(TOPDIR)/rules.mk

PKG_NAME:=tplinkap
PKG_VERSION:=0.1
PKG_RELEASE:=1

PKG_LICENSE:=GPL-3.0-only
PKG_MAINTAINER:=Denis <denis2371@gmail.com>

include $(INCLUDE_DIR)/package.mk

define Package/tplinkap
  SECTION:=utils
  CATEGORY:=Utilities
  TITLE:=TP-Link AP control bridge (ubus/rpcd, headless)
  DEPENDS:=+python3 +rpcd
  PKGARCH:=all
  URL:=https://github.com/Denis11212/TP-Link-AP-OpenWrt
endef

define Package/tplinkap/description
  Headless bridge to TP-Link access points via tplinkrouterc6u:
  ubus object "tplinkap" and UCI configuration. No web interface required.
  TODO: package python3-tplinkrouterc6u and add it to DEPENDS.
endef

define Package/tplinkap/conffiles
/etc/config/tplinkap
endef

define Build/Prepare
	mkdir -p $(PKG_BUILD_DIR)
	$(CP) ./files/* $(PKG_BUILD_DIR)/
endef

define Build/Configure
endef

define Build/Compile
endef

define Package/tplinkap/install
	$(INSTALL_DIR) $(1)/etc/config
	$(INSTALL_CONF) $(PKG_BUILD_DIR)/tplinkap.config $(1)/etc/config/tplinkap
	$(INSTALL_DIR) $(1)/usr/libexec/rpcd
	$(INSTALL_BIN) $(PKG_BUILD_DIR)/tplinkap.rpcd $(1)/usr/libexec/rpcd/tplinkap
endef

define Package/tplinkap/postinst
#!/bin/sh
[ -n "$${IPKG_INSTROOT}" ] || /etc/init.d/rpcd reload >/dev/null 2>&1
exit 0
endef

define Package/tplinkap/postrm
#!/bin/sh
[ -n "$${IPKG_INSTROOT}" ] || /etc/init.d/rpcd reload >/dev/null 2>&1
exit 0
endef

$(eval $(call BuildPackage,tplinkap))
