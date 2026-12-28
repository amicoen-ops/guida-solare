"""Guida solare in Home Assistant: pannello laterale, sensori del sole
disponibile e un comando WebSocket con cui il pannello trova i sensori."""
from __future__ import annotations

from pathlib import Path

import voluptuous as vol
from homeassistant.components import panel_custom, websocket_api
from homeassistant.components.frontend import async_remove_panel
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import entity_registry as er

from .const import DOMAIN, ENTITA, POTENZA, PREZZO, RITIRO, VERSIONE
from .sensor import carichi_ordinati, id_unico

URL = f"/{DOMAIN}_static/guida-solare.js"
PANNELLO = "guida-solare"


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    if not hass.data.get(DOMAIN):
        # Percorsi e comandi non si possono togliere: si registrano una volta sola.
        hass.data[DOMAIN] = True
        file = Path(__file__).parent / "www" / "guida-solare.js"
        await hass.http.async_register_static_paths([StaticPathConfig(URL, str(file), False)])
        websocket_api.async_register_command(hass, _ws_stato)
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANNELLO,
        webcomponent_name="guida-solare",
        sidebar_title="Guida solare",
        sidebar_icon="mdi:solar-power-variant",
        module_url=f"{URL}?v={VERSIONE}",
        require_admin=False,
    )
    entry.async_on_unload(lambda: async_remove_panel(hass, PANNELLO))
    entry.async_on_unload(entry.add_update_listener(_ricarica))
    await hass.config_entries.async_forward_entry_setups(entry, [Platform.SENSOR])
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    return await hass.config_entries.async_unload_platforms(entry, [Platform.SENSOR])


async def _ricarica(hass: HomeAssistant, entry: ConfigEntry) -> None:
    await hass.config_entries.async_reload(entry.entry_id)


@callback
@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/stato"})
def _ws_stato(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    """Gli apparecchi configurati, ciascuno con il suo sensore del sole."""
    voci = hass.config_entries.async_loaded_entries(DOMAIN)
    if not voci:
        connection.send_error(msg["id"], "not_found", "Guida solare non configurata")
        return
    entry, registro = voci[0], er.async_get(hass)
    connection.send_result(msg["id"], {
        "prezzo": entry.data.get(PREZZO),
        "ritiro": entry.data.get(RITIRO),
        "carichi": [{
            "nome": s.title,
            "entita": s.data[ENTITA],
            "potenza": s.data[POTENZA],
            "sensore": registro.async_get_entity_id("sensor", DOMAIN, id_unico(entry, s.subentry_id)),
        } for s in carichi_ordinati(entry)],
    })
