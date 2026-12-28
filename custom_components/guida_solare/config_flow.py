"""Configurazione dall'interfaccia: i sensori della casa, poi un apparecchio alla volta."""
from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.config_entries import (
    ConfigEntry, ConfigFlow, ConfigFlowResult, ConfigSubentryFlow, SubentryFlowResult,
)
from homeassistant.const import CONF_NAME
from homeassistant.core import callback
from homeassistant.helpers import selector as sel

from .const import (
    BATTERIA, CARICO, DOMAIN, ENTITA, IMMISSIONE, INVERTI, POTENZA, PREZZO, PRIORITA, RETE,
    RITIRO, SENSORE, SOC, SOC_MIN,
)

_WATT = sel.EntitySelector(sel.EntitySelectorConfig(domain="sensor", device_class="power"))


def _n(minimo: float, massimo: float, passo: float | str, unita: str | None = None) -> sel.NumberSelector:
    dati: dict[str, Any] = {"min": minimo, "max": massimo, "step": passo, "mode": sel.NumberSelectorMode.BOX}
    if unita:
        dati["unit_of_measurement"] = unita
    return sel.NumberSelector(sel.NumberSelectorConfig(**dati))


# Prezzi di partenza: gli stessi della guida (parte variabile, 4° trimestre 2026).
CASA = vol.Schema({
    vol.Required(RETE): _WATT,
    vol.Required(INVERTI, default=False): sel.BooleanSelector(),
    vol.Optional(IMMISSIONE): _WATT,
    vol.Optional(BATTERIA): _WATT,
    vol.Optional(SOC): sel.EntitySelector(sel.EntitySelectorConfig(domain="sensor", device_class="battery")),
    vol.Required(SOC_MIN, default=0): _n(0, 100, 5, "%"),
    vol.Required(PREZZO, default=0.382): _n(0, 2, 0.001, "€/kWh"),
    vol.Required(RITIRO, default=0.0475): _n(0, 2, "any", "€/kWh"),
})
APPARECCHIO = vol.Schema({
    vol.Required(CONF_NAME): sel.TextSelector(),
    vol.Required(ENTITA): sel.EntitySelector(sel.EntitySelectorConfig(domain=["switch", "input_boolean"])),
    vol.Required(POTENZA): _n(10, 22000, 10, "W"),
    vol.Optional(SENSORE): _WATT,
    vol.Required(PRIORITA, default=5): _n(1, 9, 1),
})


class Flusso(ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, dati: dict[str, Any] | None = None) -> ConfigFlowResult:
        if dati is not None:
            return self.async_create_entry(title="Guida solare", data=dati)
        return self.async_show_form(step_id="user", data_schema=CASA)

    async def async_step_reconfigure(self, dati: dict[str, Any] | None = None) -> ConfigFlowResult:
        entry = self._get_reconfigure_entry()
        if dati is not None:
            return self.async_update_and_abort(entry, data=dati)
        return self.async_show_form(
            step_id="reconfigure", data_schema=self.add_suggested_values_to_schema(CASA, entry.data))

    @classmethod
    @callback
    def async_get_supported_subentry_types(cls, entry: ConfigEntry) -> dict[str, type[ConfigSubentryFlow]]:
        return {CARICO: FlussoCarico}


class FlussoCarico(ConfigSubentryFlow):
    async def async_step_user(self, dati: dict[str, Any] | None = None) -> SubentryFlowResult:
        if dati is not None:
            if any(s.data.get(ENTITA) == dati[ENTITA] for s in self._get_entry().subentries.values()):
                return self.async_abort(reason="already_configured")
            return self.async_create_entry(title=dati.pop(CONF_NAME), data=dati, unique_id=dati[ENTITA])
        return self.async_show_form(step_id="user", data_schema=APPARECCHIO)

    async def async_step_reconfigure(self, dati: dict[str, Any] | None = None) -> SubentryFlowResult:
        voce = self._get_reconfigure_subentry()
        if dati is not None:
            return self.async_update_and_abort(self._get_entry(), voce, title=dati.pop(CONF_NAME), data=dati)
        return self.async_show_form(step_id="reconfigure", data_schema=self.add_suggested_values_to_schema(
            APPARECCHIO, {CONF_NAME: voce.title, **voce.data}))
