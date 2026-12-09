'use strict';
'require view';
'require rpc';
'require uci';
'require ui';
'require poll';
'require dom';
'require form';

var callStatus   = rpc.declare({ object: 'tplinkap', method: 'status',   expect: {} });
var callDetails  = rpc.declare({ object: 'tplinkap', method: 'details',  expect: {} });
var callClients  = rpc.declare({ object: 'tplinkap', method: 'clients',  expect: {} });
var callWifi     = rpc.declare({ object: 'tplinkap', method: 'wifi',     expect: {} });
var callReserv   = rpc.declare({ object: 'tplinkap', method: 'reservations', expect: {} });
var callLeases   = rpc.declare({ object: 'tplinkap', method: 'leases',   expect: {} });
var callForwards = rpc.declare({ object: 'tplinkap', method: 'forwards', expect: {} });
var callVpn      = rpc.declare({ object: 'tplinkap', method: 'vpn',      expect: {} });
var callIsolation = rpc.declare({ object: 'tplinkap', method: 'isolation', expect: {} });

var callSetWifi = rpc.declare({ object: 'tplinkap', method: 'set_wifi', params: ['band', 'enable', 'ssid', 'psk_key', 'channel', 'hidden', 'txpower'], expect: {} });
var callReboot  = rpc.declare({ object: 'tplinkap', method: 'reboot', expect: {} });
var callSetAC   = rpc.declare({ object: 'tplinkap', method: 'set_access_control', params: ['enable', 'mode'], expect: {} });
var callBlock   = rpc.declare({ object: 'tplinkap', method: 'block_device', params: ['mac', 'name'], expect: {} });
var callUnblock = rpc.declare({ object: 'tplinkap', method: 'unblock_device', params: ['mac'], expect: {} });
var callSetIso  = rpc.declare({ object: 'tplinkap', method: 'set_isolation', params: ['enable'], expect: {} });
var callAddRes  = rpc.declare({ object: 'tplinkap', method: 'add_reservation', params: ['mac', 'ip', 'comment', 'enable'], expect: {} });
var callUpdRes  = rpc.declare({ object: 'tplinkap', method: 'update_reservation', params: ['old_mac', 'mac', 'ip', 'comment', 'enable'], expect: {} });
var callDelRes  = rpc.declare({ object: 'tplinkap', method: 'delete_reservation', params: ['mac'], expect: {} });
var callAddFwd  = rpc.declare({ object: 'tplinkap', method: 'add_forward', params: ['name', 'external_port', 'internal_port', 'ip', 'protocol', 'enable'], expect: {} });
var callUpdFwd  = rpc.declare({ object: 'tplinkap', method: 'update_forward', params: ['name', 'new_name', 'external_port', 'internal_port', 'ip', 'protocol', 'enable'], expect: {} });
var callDelFwd  = rpc.declare({ object: 'tplinkap', method: 'delete_forward', params: ['name'], expect: {} });
var callSetDhcp = rpc.declare({ object: 'tplinkap', method: 'set_dhcp', params: ['enable'], expect: {} });
var callSetVpn  = rpc.declare({ object: 'tplinkap', method: 'set_vpn', params: ['vpn', 'enable'], expect: {} });
var callSetVpnClient = rpc.declare({ object: 'tplinkap', method: 'set_vpn_client', params: ['enable'], expect: {} });
var callSetVpnServer = rpc.declare({ object: 'tplinkap', method: 'set_vpn_client_server', params: ['id', 'enable'], expect: {} });
var callSetVpnDevice = rpc.declare({ object: 'tplinkap', method: 'set_vpn_client_device', params: ['mac', 'enable'], expect: {} });
var callWanRenew = rpc.declare({ object: 'tplinkap', method: 'wan_renew', params: ['enable'], expect: {} });

var BAND_ORDER = ['2g', '5g', '5g_2', '6g', 'guest_2g', 'guest_5g', 'guest_5g_2', 'guest_6g', 'iot_2g', 'iot_5g', 'iot_6g'];
var BAND_LABEL = { '2g': '2.4 GHz', '5g': '5 GHz', '5g_2': '5 GHz-2', '6g': '6 GHz',
	'guest_2g': 'Guest 2.4', 'guest_5g': 'Guest 5', 'guest_5g_2': 'Guest 5-2', 'guest_6g': 'Guest 6',
	'iot_2g': 'IoT 2.4', 'iot_5g': 'IoT 5', 'iot_6g': 'IoT 6' };
var ENUM2BAND = { HOST_2G: '2g', HOST_5G: '5g', HOST_5G_2: '5g_2', HOST_6G: '6g',
	GUEST_2G: 'guest_2g', GUEST_5G: 'guest_5g', GUEST_5G_2: 'guest_5g_2', GUEST_6G: 'guest_6g',
	IOT_2G: 'iot_2g', IOT_5G: 'iot_5g', IOT_6G: 'iot_6g' };

function note(r, okMsg) {
	ui.addNotification(null, E('p', (r && r.ok) ? okMsg : ((r && r.error) || 'Error')), (r && r.ok) ? 'info' : 'error');
}
function act(p, okMsg, after) {
	return p.then(function(r) { note(r, okMsg); if (r && r.ok && after) after(); })
		.catch(function(e) { ui.addNotification(null, E('p', String(e)), 'error'); });
}
function fmtOnline(s) {
	if (s == null) return '—';
	s = Math.round(s);
	var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
	return d > 0 ? d + ' ' + _('d') + ' ' + h + ' ' + _('h')
		: (h > 0 ? h + ' ' + _('h') + ' ' + m + ' ' + _('m') : m + ' ' + _('m'));
}
function fmtRate(v) {
	if (v == null || v === '') return '—';
	v = Number(v);
	var mbps = v > 20000 ? v / 1000 : v;   // firmware reports kbps or Mbps - adapt
	return (Math.round(mbps * 10) / 10) + ' ' + _('Mbit/s');
}

/* Signal icons as in luci-mod-network/wireless.js (24.10+); fallback to 23.05 names */
var OLD_ICON = { 'signal-000-000': 'signal-0', 'signal-000-025': 'signal-0-25',
	'signal-025-050': 'signal-25-50', 'signal-050-075': 'signal-50-75', 'signal-075-100': 'signal-75-100' };
function sigImg(name) {
	return E('img', { src: L.resource('icons/' + name + '.svg'), error: function(ev) {
		var img = ev.target;
		if (OLD_ICON[name] && !img.getAttribute('data-fb')) {
			img.setAttribute('data-fb', '1');
			img.src = L.resource('icons/' + OLD_ICON[name] + '.svg');
		}
	}});
}
function signalBadge(sig) {
	if (sig == null)
		return E('span', { 'class': 'ifacebadge' }, [sigImg('signal-none'), E('span', {}, ' —')]);
	var q = Math.max(0, Math.min((sig + 110) / 70 * 100, 100));
	var icon = q <= 0 ? 'signal-000-000' : q < 25 ? 'signal-000-025' : q < 50 ? 'signal-025-050' : q < 75 ? 'signal-050-075' : 'signal-075-100';
	return E('span', { 'class': 'ifacebadge', title: _('Signal') + ': ' + sig + ' dBm', 'data-signal': sig }, [
		sigImg(icon), E('span', {}, ' ' + sig + '\u00a0' + _('dBm'))
	]);
}
function bandText(band) {
	if (ENUM2BAND[band]) return BAND_LABEL[ENUM2BAND[band]];
	if (band === 'WIRED') return _('Ethernet');
	if (band === 'LOCAL') return _('Router LAN');
	if (band === 'AP') return _('Access point');
	if (band === 'HOST_MLO') return 'MLO';
	return band || '?';
}
function bandBadge(band, ssid, up) {
	var wired = (band === 'WIRED' || band === 'LOCAL' || band === 'AP');
	return E('span', { 'class': 'ifacebadge' }, [
		E('img', { src: L.resource('icons/' + (wired ? 'ethernet' : (up === false ? 'wifi_disabled' : 'wifi')) + '.svg') }),
		E('span', {}, [' ' + bandText(band) + ' ', ssid ? E('small', {}, '(' + ssid + ')') : ''])
	]);
}
function hostHint(d) {
	var name = d.name || '', ip = d.ip || '';
	if (name && ip) return E('span', {}, [name, ' ', E('small', { 'class': 'hide-xs' }, '(' + ip + ')')]);
	return E('span', {}, name || ip || '?');
}
function meter(label, val, unit) {
	var pct = Math.max(0, Math.min(100, val || 0));
	return E('div', { 'class': 'cbi-section', style: 'flex:1;min-width:150px;padding:12px 14px;margin:0' }, [
		E('div', { style: 'font-size:.78em;text-transform:uppercase;letter-spacing:.06em;opacity:.6' }, label),
		E('div', { style: 'font-size:1.5em;font-weight:700' }, unit === '%' ? Math.round(pct) + '%' : String(val == null ? '—' : val)),
		unit === '%' ? E('div', { style: 'height:6px;border-radius:4px;background:rgba(127,127,127,.2);margin-top:8px;overflow:hidden' },
			E('i', { style: 'display:block;height:100%;width:' + pct + '%;background:linear-gradient(90deg,#3498db,#2ecc71)' })) : ''
	]);
}
function errPanel(msg, retry) {
	return E('div', {}, [
		E('div', { 'class': 'alert-message error' }, [msg || '—', ' ',
			E('button', { 'class': 'btn cbi-button-action', click: retry }, _('Retry'))])
	]);
}
function confirmModal(title, text, okLabel, onOk) {
	ui.showModal(title, [
		E('p', {}, text),
		E('div', { 'class': 'right' }, [
			E('button', { 'class': 'btn', click: ui.hideModal }, _('Cancel')),
			E('button', { 'class': 'btn cbi-button-reset', click: function() { ui.hideModal(); onOk(); } }, okLabel)
		])
	]);
}
function fieldRow(label, input) {
	return E('div', { 'class': 'cbi-value' }, [E('label', { 'class': 'cbi-value-title' }, label), E('div', { 'class': 'cbi-value-field' }, input)]);
}
function emptyRow(cols, text) {
	return E('tr', { 'class': 'tr' }, E('td', { 'class': 'td', colspan: cols, style: 'text-align:center;padding:18px;opacity:.55' }, text));
}

/* ---------- Overview tab ---------- */
function renderOverview(data, refresh) {
	var st = data[0], det = data[1] || {};
	if (!st || !st.ok) return errPanel((st && st.error) || _('Access point unreachable'), refresh);

	var chips = BAND_ORDER.filter(function(b) { return st.bands && st.bands[b] != null; }).map(function(b) {
		var on = !!st.bands[b];
		var chip = E('span', { 'class': 'ifacebadge', style: 'cursor:pointer;margin:0 6px 6px 0', click: function() {
			chip.style.opacity = '.5';
			act(callSetWifi(b, !on), _('Applied'), refresh);
		}}, [E('img', { src: L.resource('icons/wifi' + (on ? '' : '_disabled') + '.svg') }), E('span', {}, ' ' + BAND_LABEL[b])]);
		return chip;
	});

	var ports = (st.ports || []).map(function(p) {
		return E('span', { 'class': 'ifacebadge', style: 'margin:0 6px 6px 0', title: (p.duplex || '') }, [
			E('img', { src: L.resource('icons/' + (p.up ? 'port_up' : 'port_down') + '.svg') }),
			E('span', {}, ' ' + (p.port === 0 ? _('Internet') : 'LAN' + p.port) + (p.up && p.speed ? ' · ' + p.speed + ' ' + _('Mbit/s') : ''))
		]);
	});

	/* Simple TP-Link client table: wireless + wired (high-speed Ethernet included) */
	var clRows = (st.devices || []).map(function(d) {
		return E('tr', { 'class': 'tr', style: d.active === false ? 'opacity:.5' : '' }, [
			E('td', { 'class': 'td' }, E('span', { 'class': 'ifacebadge' }, bandText(d.band))),
			E('td', { 'class': 'td' }, E('code', {}, d.mac)),
			E('td', { 'class': 'td' }, d.name || '—'),
			E('td', { 'class': 'td' }, d.ip || '—'),
			E('td', { 'class': 'td' }, d.band === 'WIRED' ? E('span', { style: 'opacity:.55' }, '—') : signalBadge(d.signal)),
			E('td', { 'class': 'td' }, fmtOnline(d.online))
		]);
	});
	if (!clRows.length) clRows = [emptyRow(6, _('No connected clients'))];

	var kv = [];
	function addKV(k, v) {
		if (v != null && v !== '' && v !== '0.0.0.0' && v !== '::')
			kv.push(E('tr', { 'class': 'tr' }, [E('td', { style: 'width:35%' }, k), E('td', {}, String(v))]));
	}
	var v4 = det.ipv4 || {};
	addKV(_('LAN IP'), v4.lan_ipv4_ipaddr || st.lan_ip);
	addKV(_('LAN netmask'), v4.lan_ipv4_netmask);
	addKV(_('WAN IP'), v4.wan_ipv4_ipaddr || st.wan_ip);
	addKV(_('WAN gateway'), v4.wan_ipv4_gateway);
	addKV(_('WAN DNS'), [v4.wan_ipv4_pridns, v4.wan_ipv4_snddns].filter(Boolean).join(', '));
	addKV(_('WAN uptime'), st.wan_uptime != null ? fmtOnline(st.wan_uptime) : null);
	var v6 = det.ipv6 || {};
	addKV(_('IPv6 WAN'), v6.addr);
	addKV(_('IPv6 prefix'), v6.prefix);

	var mesh = (det.mesh || []).map(function(n) {
		return E('tr', { 'class': 'tr' }, [E('td', {}, n.name || '—'), E('td', {}, n.model || '—'),
			E('td', {}, n.role || '—'), E('td', {}, n.ip || '—'), E('td', {}, n.clients != null ? String(n.clients) : '—')]);
	});

	return E('div', {}, [
		E('div', { style: 'display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px' }, [
			E('span', { style: 'width:10px;height:10px;border-radius:50%;background:#2ecc71' }),
			E('span', {}, [E('div', { style: 'font-size:1.25em;font-weight:700' }, st.model || 'TP-Link'),
				E('div', { style: 'opacity:.65;font-size:.9em' }, (st.hw || '') + ' · ' + (st.fw || ''))]),
			E('span', { style: 'flex:1' }),
			E('span', { style: 'font-size:.85em;opacity:.7' }, _('updated') + ' ' + new Date().toLocaleTimeString()),
			E('button', { 'class': 'btn cbi-button-neutral', click: refresh }, _('Refresh')),
			E('button', { 'class': 'btn cbi-button-reset', click: function() {
				confirmModal(_('Reboot access point'), _('Reboot the access point? Wi-Fi will be down for about 1–2 minutes.'), _('Reboot'), function() {
					act(callReboot(), _('Rebooting…'));
				});
			}}, _('Reboot'))
		]),
		E('div', { style: 'display:flex;gap:12px;flex-wrap:wrap;margin:14px 0' }, [
			meter(_('CPU'), (st.cpu || 0) * 100, '%'),
			meter(_('RAM'), (st.mem || 0) * 100, '%'),
			meter(_('Clients'), (st.clients_total || 0) + (st.local_total || 0), ''),
			meter(_('Internet'), st.internet_status || '—', '')
		]),
		E('h3', {}, _('Ports')), E('div', {}, ports.length ? ports : E('span', { 'class': 'hide-xs' }, '—')),
		E('h3', {}, _('Wireless networks')), E('div', {}, chips),
		E('h3', {}, _('Connected clients (TP-Link)')),
		E('table', { 'class': 'table' }, [
			E('tr', { 'class': 'tr table-titles' }, [
				E('th', { 'class': 'th' }, _('Network')),
				E('th', { 'class': 'th hide-xs' }, _('MAC address')),
				E('th', { 'class': 'th' }, _('Host')),
				E('th', { 'class': 'th' }, 'IP'),
				E('th', { 'class': 'th' }, _('Signal')),
				E('th', { 'class': 'th' }, _('Online'))
			])
		].concat(clRows)),
		E('h3', {}, _('Network details')),
		kv.length ? E('table', { 'class': 'table' }, kv) : E('p', {}, '—'),
		mesh.length ? E('div', {}, [E('h3', {}, _('Mesh nodes')),
			E('table', { 'class': 'table' }, [E('tr', { 'class': 'tr table-titles' },
				[_('Name'), _('Model'), _('Role'), 'IP', _('Clients')].map(function(h) { return E('th', { 'class': 'th' }, h); }))].concat(mesh))]) : ''
	]);
}

/* ---------- Wireless tab (modeled on admin/network/wireless) ---------- */
function renderWifi(data, refresh) {
	var st = data[0], wifi = (data[1] && data[1].networks) || {};
	if (!st || !st.ok) return errPanel((st && st.error) || _('Access point unreachable'), refresh);

	var cards = BAND_ORDER.filter(function(b) { return wifi[b] && !wifi[b].error; }).map(function(b) {
		var w = wifi[b], on = !!w.enable;
		return E('div', { 'class': 'cbi-section', style: 'flex:1;min-width:230px;padding:12px 14px;margin:0' }, [
			E('div', { style: 'display:flex;align-items:center;gap:8px' }, [
				E('img', { src: L.resource('icons/wifi' + (on ? '' : '_disabled') + '.svg') }),
				E('strong', {}, w.ssid || BAND_LABEL[b]), E('span', { style: 'flex:1' }),
				E('button', { 'class': 'btn cbi-button-' + (on ? 'neutral' : 'action'), click: function() {
					act(callSetWifi(b, !on), _('Applied'), refresh);
				}}, on ? _('Disable') : _('Enable'))
			]),
			E('div', { style: 'opacity:.7;font-size:.9em;margin:6px 0' },
				BAND_LABEL[b] + ' · ' + _('Channel') + ': ' + (w.channel != null ? w.channel : 'auto') +
				' · ' + (w.encryption || 'none') + (w.hidden ? ' · ' + _('hidden') : '')),
			E('button', { 'class': 'btn cbi-button-neutral', click: function() {
				var ssid = E('input', { 'class': 'cbi-input-text', value: w.ssid || '' });
				var psk = E('input', { 'class': 'cbi-input-password', type: 'password', placeholder: _('leave blank to keep') });
				var chan = E('input', { 'class': 'cbi-input-text', value: w.channel != null ? String(w.channel) : 'auto' });
				var hid = E('input', { type: 'checkbox', checked: !!w.hidden });
				var pow = E('select', { 'class': 'cbi-input-select' }, [
					E('option', { value: '' }, '—'),
					E('option', { value: 'low' }, _('low')), E('option', { value: 'middle' }, _('middle')), E('option', { value: 'high' }, _('high'))]);
				ui.showModal(_('Edit network') + ' — ' + BAND_LABEL[b], [
					fieldRow('SSID', ssid), fieldRow(_('Password'), psk), fieldRow(_('Channel'), chan),
					fieldRow(_('Hidden'), hid), fieldRow(_('TX power'), pow),
					E('div', { 'class': 'right' }, [
						E('button', { 'class': 'btn', click: ui.hideModal }, _('Cancel')),
						E('button', { 'class': 'btn cbi-button-positive', click: function() {
							ui.hideModal();
							act(callSetWifi(b, on, ssid.value || undefined, psk.value || undefined,
								chan.value || undefined, hid.checked ? 'on' : 'off', pow.value || undefined), _('Applied'), refresh);
						}}, _('Save'))
					])
				]);
			}}, _('Edit'))
		]);
	});

	var rows = (st.devices || []).filter(function(d) { return ENUM2BAND[d.band]; }).map(function(d) {
		var b = ENUM2BAND[d.band], w = wifi[b] || {};
		return E('tr', { 'class': 'tr' }, [
			E('td', { 'class': 'td' }, bandBadge(d.band, d.ssid || w.ssid)),
			E('td', { 'class': 'td' }, d.mac),
			E('td', { 'class': 'td' }, hostHint(d)),
			E('td', { 'class': 'td' }, signalBadge(d.signal)),
			E('td', { 'class': 'td' }, E('span', {}, [E('span', {}, fmtRate(d.rx)), E('br'), E('span', {}, fmtRate(d.tx))]))
		]);
	});
	if (!rows.length) rows = [emptyRow(5, _('No connected clients'))];

	return E('div', {}, [
		E('div', { style: 'display:flex;gap:12px;flex-wrap:wrap;margin-bottom:14px' }, cards),
		E('h3', {}, _('Associated Stations')),
		E('table', { 'class': 'table assoclist' }, [
			E('tr', { 'class': 'tr table-titles' }, [
				E('th', { 'class': 'th nowrap' }, _('Network')),
				E('th', { 'class': 'th hide-xs' }, _('MAC address')),
				E('th', { 'class': 'th' }, _('Host')),
				E('th', { 'class': 'th' }, _('Signal / Noise')),
				E('th', { 'class': 'th' }, _('RX Rate / TX Rate'))
			])
		].concat(rows))
	]);
}

/* ---------- Clients tab (TP-Link + rest of the OpenWrt network) ---------- */
function renderClients(data, refresh) {
	var cl = data[0], iso = data[1] || {};
	if (!cl || !cl.ok) return errPanel((cl && cl.error) || _('Access point unreachable'), refresh);
	var ac = cl.access_control, blocked = cl.blocked || [];
	var onlyTp = false;

	var acPanel = ac ? E('div', { 'class': 'cbi-section', style: 'padding:12px 14px' }, [
		E('strong', {}, _('Access Control')), ' — ',
		E('span', {}, ac.enable ? _('enabled') : _('disabled'), ' · ', ac.mode, ' · ',
			_('blocked') + ': ' + blocked.length),
		E('div', { style: 'margin-top:8px;display:flex;gap:8px;flex-wrap:wrap' }, [
			E('button', { 'class': 'btn cbi-button-' + (ac.enable ? 'neutral' : 'action'), click: function() {
				act(callSetAC(!ac.enable, undefined), _('Applied'), refresh);
			}}, ac.enable ? _('Disable') : _('Enable')),
			E('button', { 'class': 'btn cbi-button-neutral', click: function() {
				act(callSetAC(undefined, ac.mode === 'blacklist' ? 'whitelist' : 'blacklist'), _('Applied'), refresh);
			}}, _('Switch to') + ' ' + (ac.mode === 'blacklist' ? 'whitelist' : 'blacklist'))
		])
	]) : E('div', { 'class': 'alert-message warning' }, _('Access Control is not available on this firmware'));

	var isoPanel = (iso && iso.ok) ? E('div', { 'class': 'cbi-section', style: 'padding:12px 14px' }, [
		E('strong', {}, _('Device Isolation')), ' — ', E('span', {}, iso.enable ? _('enabled') : _('disabled')),
		E('div', { style: 'margin-top:8px' }, E('button', { 'class': 'btn cbi-button-' + (iso.enable ? 'neutral' : 'action'), click: function() {
			act(callSetIso(!iso.enable), _('Applied'), refresh);
		}}, iso.enable ? _('Disable') : _('Enable')))
	]) : '';

	var tblHolder = E('div', {});
	function drawTable() {
		var list = (cl.devices || []).filter(function(d) { return !onlyTp || d.via === 'tplink'; });
		list.sort(function(a, b) { return (a.name || a.mac).localeCompare(b.name || b.mac); });
		var rows = list.map(function(d) {
			var isBlocked = blocked.indexOf(d.mac) >= 0;
			var actions = ac ? E('button', { 'class': 'btn cbi-button-' + (isBlocked ? 'positive' : 'reset'), click: function() {
				if (isBlocked) { act(callUnblock(d.mac), _('Unblocked'), refresh); return; }
				confirmModal(_('Block device'), _('Block') + ' ' + (d.name || d.mac) + ' (' + d.mac + ')?', _('Block'), function() {
					act(callBlock(d.mac, d.name || d.mac), _('Blocked'), refresh);
				});
			}}, isBlocked ? _('Unblock') : _('Block')) : '';
			return E('tr', { 'class': 'tr', style: d.active === false ? 'opacity:.5' : '' }, [
				E('td', { 'class': 'td' }, hostHint(d)),
				E('td', { 'class': 'td' }, d.ip || '—'),
				E('td', { 'class': 'td' }, E('code', {}, d.mac)),
				E('td', { 'class': 'td' }, bandBadge(d.band, d.ssid, true)),
				E('td', { 'class': 'td' }, d.via === 'tplink' ? signalBadge(d.signal) : E('span', { style: 'opacity:.55' }, '—')),
				E('td', { 'class': 'td' }, fmtRate(d.rx) + ' / ' + fmtRate(d.tx)),
				E('td', { 'class': 'td' }, fmtOnline(d.online)),
				E('td', { 'class': 'td' }, actions)
			]);
		});
		if (!rows.length) rows = [emptyRow(8, _('No connected clients'))];
		dom.content(tblHolder, E('table', { 'class': 'table' }, [
			E('tr', { 'class': 'tr table-titles' }, [_('Host'), 'IP', 'MAC', _('Connection'), _('Signal'), 'RX / TX', _('Online'), ''].map(function(h) { return E('th', { 'class': 'th' }, h); }))
		].concat(rows)));
	}
	drawTable();

	var filter = E('input', { type: 'checkbox', change: function(ev) { onlyTp = ev.target.checked; drawTable(); } });
	return E('div', {}, [
		E('div', { style: 'display:flex;gap:12px;flex-wrap:wrap;margin-bottom:12px' }, [acPanel, isoPanel]),
		E('label', { style: 'display:inline-flex;align-items:center;gap:6px;margin:8px 0' }, [filter, _('Show only TP-Link clients')]),
		E('span', { style: 'opacity:.6;margin-left:12px' }, _('via router') + ': ' + (cl.local_total || 0)),
		tblHolder
	]);
}

/* ---------- Network tab: reservations, forwards, DHCP, WAN ---------- */
function renderNetwork(data, refresh) {
	var res = data[0] || {}, fwd = data[1] || {}, le = data[2] || {}, det = data[3] || {};
	var v4 = det.ipv4 || {};

	function resModal(old) {
		var mac = E('input', { 'class': 'cbi-input-text', value: old ? old.mac : '', placeholder: 'aa:bb:cc:dd:ee:ff' });
		var ip = E('input', { 'class': 'cbi-input-text', value: old ? old.ip : '' });
		var cm = E('input', { 'class': 'cbi-input-text', value: old ? (old.name || '') : '' });
		ui.showModal(old ? _('Edit reservation') : _('Add reservation'), [
			fieldRow('MAC', mac), fieldRow('IP', ip), fieldRow(_('Comment'), cm),
			E('div', { 'class': 'right' }, [
				E('button', { 'class': 'btn', click: ui.hideModal }, _('Cancel')),
				E('button', { 'class': 'btn cbi-button-positive', click: function() {
					ui.hideModal();
					act(old ? callUpdRes(old.mac, mac.value, ip.value, cm.value) : callAddRes(mac.value, ip.value, cm.value), _('Saved'), refresh);
				}}, _('Save'))
			])
		]);
	}
	var resRows = (res.reservations || []).map(function(x) {
		return E('tr', { 'class': 'tr' }, [E('td', {}, x.name || '—'), E('td', {}, x.ip), E('td', {}, E('code', {}, x.mac)),
			E('td', {}, x.enable ? _('on') : _('off')),
			E('td', {}, [E('button', { 'class': 'btn cbi-button-neutral', click: function() { resModal(x); } }, _('Edit')), ' ',
				E('button', { 'class': 'btn cbi-button-reset', click: function() {
					confirmModal(_('Delete reservation'), x.mac + ' → ' + x.ip + '?', _('Delete'), function() { act(callDelRes(x.mac), _('Deleted'), refresh); });
				}}, _('Delete'))])]);
	});

	function fwdModal(old) {
		var nm = E('input', { 'class': 'cbi-input-text', value: old ? old.name : '' });
		var ep = E('input', { 'class': 'cbi-input-text', value: old ? old.external_port : '', placeholder: '443 / 8000-9000' });
		var iprt = E('input', { 'class': 'cbi-input-text', value: old ? old.internal_port : '' });
		var ip = E('input', { 'class': 'cbi-input-text', value: old ? old.ip : '' });
		var pr = E('select', { 'class': 'cbi-input-select' }, ['TCP', 'UDP', 'ALL'].map(function(p) {
			return E('option', { value: p, selected: old && old.protocol === p ? '' : null }, p);
		}));
		ui.showModal(old ? _('Edit port forward') : _('Add port forward'), [
			fieldRow(_('Name'), nm), fieldRow(_('External port'), ep), fieldRow(_('Internal port'), iprt),
			fieldRow('IP', ip), fieldRow(_('Protocol'), pr),
			E('div', { 'class': 'right' }, [
				E('button', { 'class': 'btn', click: ui.hideModal }, _('Cancel')),
				E('button', { 'class': 'btn cbi-button-positive', click: function() {
					ui.hideModal();
					act(old ? callUpdFwd(old.name, nm.value, ep.value, iprt.value, ip.value, pr.value)
						: callAddFwd(nm.value, ep.value, iprt.value, ip.value, pr.value), _('Saved'), refresh);
				}}, _('Save'))
			])
		]);
	}
	var fwdRows = (fwd.forwards || []).map(function(x) {
		return E('tr', { 'class': 'tr' }, [E('td', {}, x.name), E('td', {}, x.external_port), E('td', {}, x.internal_port),
			E('td', {}, x.ip), E('td', {}, x.protocol), E('td', {}, x.enable ? _('on') : _('off')),
			E('td', {}, [E('button', { 'class': 'btn cbi-button-neutral', click: function() { fwdModal(x); } }, _('Edit')), ' ',
				E('button', { 'class': 'btn cbi-button-reset', click: function() {
					confirmModal(_('Delete port forward'), x.name + '?', _('Delete'), function() { act(callDelFwd(x.name), _('Deleted'), refresh); });
				}}, _('Delete'))])]);
	});

	var leaseRows = (le.leases || []).map(function(x) {
		return E('tr', { 'class': 'tr' }, [E('td', {}, x.name || '—'), E('td', {}, x.ip), E('td', {}, E('code', {}, x.mac)), E('td', {}, x.lease_time)]);
	});

	return E('div', {}, [
		E('div', { 'class': 'alert-message warning' }, _('In AP mode these settings belong to the main router; forms may be absent or inactive on the access point.')),
		E('h3', {}, _('DHCP server')),
		E('p', {}, [_('State') + ': ', v4.lan_ipv4_dhcp_enable ? _('enabled') : _('disabled'), ' ',
			E('button', { 'class': 'btn cbi-button-neutral', click: function() { act(callSetDhcp(true), _('Applied'), refresh); } }, _('Enable')), ' ',
			E('button', { 'class': 'btn cbi-button-reset', click: function() { act(callSetDhcp(false), _('Applied'), refresh); } }, _('Disable'))]),
		E('h3', {}, _('Address reservations') + (res.max_rules ? ' (' + (res.reservations || []).length + '/' + res.max_rules + ')' : '')),
		E('button', { 'class': 'btn cbi-button-add', click: function() { resModal(null); } }, _('Add')),
		E('table', { 'class': 'table' }, [E('tr', { 'class': 'tr table-titles' },
			[_('Name'), 'IP', 'MAC', _('Enabled'), ''].map(function(h) { return E('th', { 'class': 'th' }, h); }))].concat(resRows)),
		E('h3', {}, _('Port forwarding')),
		E('button', { 'class': 'btn cbi-button-add', click: function() { fwdModal(null); } }, _('Add')),
		E('table', { 'class': 'table' }, [E('tr', { 'class': 'tr table-titles' },
			[_('Name'), _('External port'), _('Internal port'), 'IP', _('Protocol'), _('Enabled'), ''].map(function(h) { return E('th', { 'class': 'th' }, h); }))].concat(fwdRows)),
		E('h3', {}, _('DHCP leases (access point)')),
		E('table', { 'class': 'table' }, [E('tr', { 'class': 'tr table-titles' },
			[_('Host'), 'IP', 'MAC', _('Lease time')].map(function(h) { return E('th', { 'class': 'th' }, h); }))].concat(leaseRows)),
		E('h3', {}, 'WAN'),
		E('p', {}, [
			E('button', { 'class': 'btn cbi-button-action', click: function() { act(callWanRenew(true), _('WAN renewed'), refresh); } }, _('Renew')), ' ',
			E('button', { 'class': 'btn cbi-button-reset', click: function() {
				confirmModal(_('Release WAN'), _('Release the WAN DHCP lease?'), _('Release'), function() { act(callWanRenew(false), _('WAN released'), refresh); });
			}}, _('Release'))
		])
	]);
}

/* ---------- VPN tab ---------- */
function renderVpn(data, refresh) {
	var v = data[0] || {};
	if (!v.ok) return errPanel(v.error, refresh);
	if (!v.server && !v.client)
		return E('div', { 'class': 'alert-message warning' }, _('VPN forms are not available on this firmware (AP mode).'));
	var out = [];
	if (v.server) {
		out.push(E('h3', {}, _('VPN server')));
		[['openvpn', 'OpenVPN', v.server.openvpn, v.server.openvpn_clients], ['pptp', 'PPTP', v.server.pptp, v.server.pptp_clients]].forEach(function(s) {
			out.push(E('p', {}, [E('strong', {}, s[1]), ' — ', s[2] ? _('enabled') : _('disabled'),
				' · ' + _('clients') + ': ' + s[3], ' ',
				E('button', { 'class': 'btn cbi-button-' + (s[2] ? 'neutral' : 'action'), click: function() {
					act(callSetVpn(s[0], !s[2]), _('Applied'), refresh);
				}}, s[2] ? _('Disable') : _('Enable'))]));
		});
	}
	if (v.client) {
		out.push(E('h3', {}, _('VPN client')),
			E('p', {}, [E('strong', {}, _('VPN client')), ' — ', v.client.enabled ? _('enabled') : _('disabled'), ' ',
				E('button', { 'class': 'btn cbi-button-' + (v.client.enabled ? 'neutral' : 'action'), click: function() {
					act(callSetVpnClient(!v.client.enabled), _('Applied'), refresh);
				}}, v.client.enabled ? _('Disable') : _('Enable'))]));
		var srows = (v.client.servers || []).map(function(s) {
			return E('tr', { 'class': 'tr' }, [E('td', {}, s.name || s.id), E('td', {}, s.protocol), E('td', {}, s.status || '—'),
				E('td', {}, E('button', { 'class': 'btn cbi-button-' + (s.active ? 'neutral' : 'action'), click: function() {
					act(callSetVpnServer(s.id, !s.active), _('Applied'), refresh);
				}}, s.active ? _('Disable') : _('Enable')))]);
		});
		if (srows.length) out.push(E('table', { 'class': 'table' }, [E('tr', { 'class': 'tr table-titles' },
			[_('Server'), _('Protocol'), _('Status'), ''].map(function(h) { return E('th', { 'class': 'th' }, h); }))].concat(srows)));
		var drows = (v.client.devices || []).map(function(d) {
			return E('tr', { 'class': 'tr' }, [E('td', {}, d.name || '—'), E('td', {}, E('code', {}, d.mac)),
				E('td', {}, E('button', { 'class': 'btn cbi-button-' + (d.enable ? 'neutral' : 'action'), click: function() {
					act(callSetVpnDevice(d.mac, !d.enable), _('Applied'), refresh);
				}}, d.enable ? _('Disable') : _('Enable')))]);
		});
		if (drows.length) out.push(E('h3', {}, _('VPN client devices')), E('table', { 'class': 'table' }, [E('tr', { 'class': 'tr table-titles' },
			[_('Host'), 'MAC', ''].map(function(h) { return E('th', { 'class': 'th' }, h); }))].concat(drows)));
	}
	return E('div', {}, out);
}

/* ---------- Tabbed shell ---------- */
return view.extend({
	load: function() { return uci.load('tplinkap'); },
	render: function() {
		var iv = parseInt(uci.get('tplinkap', 'main', 'refresh')) || 30;
		var active = 'overview';
		var menuHolder = E('div', {}), content = E('div', {});
		var tabs = [
			{ id: 'overview', title: _('Overview'),
			  load: function() { return Promise.all([L.resolveDefault(callStatus(), {}), L.resolveDefault(callDetails(), {})]); },
			  render: renderOverview },
			{ id: 'wifi', title: _('Wireless'),
			  load: function() { return Promise.all([L.resolveDefault(callStatus(), {}), L.resolveDefault(callWifi(), {})]); },
			  render: renderWifi },
			{ id: 'clients', title: _('Clients'),
			  load: function() { return Promise.all([L.resolveDefault(callClients(), {}), L.resolveDefault(callIsolation(), {})]); },
			  render: renderClients },
			{ id: 'network', title: _('Network'),
			  load: function() { return Promise.all([L.resolveDefault(callReserv(), {}), L.resolveDefault(callForwards(), {}),
				L.resolveDefault(callLeases(), {}), L.resolveDefault(callDetails(), {})]); },
			  render: renderNetwork },
			{ id: 'vpn', title: 'VPN', load: function() { return L.resolveDefault(callVpn(), {}); }, render: renderVpn },
			{ id: 'settings', title: _('Settings'), poll: false,
			  load: function() { return uci.load('tplinkap'); },
			  render: function() {
				var m = new form.Map('tplinkap', _('Connection settings'), _('Parameters used to reach the access point. Stored in UCI.'));
				var s = m.section(form.NamedSection, 'main', 'tplinkap');
				var o;
				o = s.option(form.Value, 'host', _('AP IP address')); o.rmempty = false;
				o = s.option(form.Value, 'username', _('Username')); o.placeholder = 'admin';
				o = s.option(form.Value, 'password', _('Local password')); o.password = true; o.rmempty = false;
				o = s.option(form.Value, 'refresh', _('Refresh interval, s')); o.datatype = 'uinteger'; o.placeholder = '30';
				o = s.option(form.Value, 'timeout', _('Timeout, s')); o.datatype = 'uinteger'; o.placeholder = '15';
				o = s.option(form.Flag, 'merge_local', _('Merge clients from OpenWrt (DHCP leases + ARP)'));
				o = s.option(form.Value, 'lanif', _('LAN interface for ARP')); o.placeholder = 'br-lan';
				return m.render();
			  } }
		];
		function tabById(id) { return tabs.filter(function(t) { return t.id === id; })[0]; }
		function drawMenu() {
			dom.content(menuHolder, E('ul', { 'class': 'cbi-tabmenu' }, tabs.map(function(t) {
				return E('li', { 'class': t.id === active ? 'cbi-tab' : 'cbi-tab-disabled' },
					E('a', { href: '#', click: function(ev) { ev.preventDefault(); show(t.id); } }, t.title));
			})));
		}
		function fill(t) {
			return t.load().then(function(data) {
				if (active !== t.id) return;
				return Promise.resolve(t.render(data, function() { show(t.id); })).then(function(node) {
					if (active === t.id) dom.content(content, node);
				});
			}).catch(function(e) {
				if (active === t.id) dom.content(content, E('div', { 'class': 'alert-message error' }, String(e)));
			});
		}
		function show(id) {
			active = id; drawMenu();
			dom.content(content, E('p', { 'class': 'spinning' }, _('Loading…')));
			fill(tabById(id));
		}
		show('overview');
		poll.add(function() { var t = tabById(active); if (t.poll !== false) return fill(t); }, iv);
		return E('div', {}, [menuHolder, content]);
	}
});
