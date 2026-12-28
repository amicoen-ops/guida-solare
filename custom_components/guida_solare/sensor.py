"""Sole disponibile per ogni apparecchio, energia usata e risparmio."""
from __future__ import annotations

from datetime import datetime, timedelta

from homeassistant.components.sensor import (
    RestoreSensor, SensorDeviceClass, SensorEntity, SensorStateClass,
)
from homeassistant.config_entries import ConfigEntry, ConfigSubentry
from homeassistant.const import (
    ATTR_UNIT_OF_MEASUREMENT, STATE_OFF, STATE_UNAVAILABLE, STATE_UNKNOWN, UnitOfEnergy, UnitOfPower,
)
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.dispatcher import async_dispatcher_connect, async_dispatcher_send
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.event import async_track_state_change_event, async_track_time_interval
from homeassistant.util import dt as dt_util
from homeassistant.util.unit_conversion import PowerConverter

from .const import (
    BATTERIA, CARICO, DOMAIN, ENTITA, IMMISSIONE, INVERTI, POTENZA, PREZZO, PRIORITA, RETE,
    RITIRO, SENSORE, SOC, SOC_MIN,
)
from .energia import Carico, sole_per_carico, sole_totale, sole_usato

# Oltre questo intervallo senza letture l'energia non si stima: si salta.
BUCO = timedelta(minutes=5)


def id_unico(entry: ConfigEntry, parte: str) -> str:
    return f"{entry.entry_id}_{parte}"


def carichi_ordinati(entry: ConfigEntry) -> list[ConfigSubentry]:
    return sorted(
        (s for s in entry.subentries.values() if s.subentry_type == CARICO),
        key=lambda s: s.data.get(PRIORITA, 5),
    )


class Calcolo:
    """Legge i sensori della casa e tiene il conto per tutte le entita'."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        self.hass, self.dati, self.voci = hass, entry.data, carichi_ordinati(entry)
        self.segnale = f"{DOMAIN}_{entry.entry_id}"
        self.totale: float | None = None
        self.per_carico: dict[str, float] = {}
        self.usato = 0.0
        self.quando: datetime | None = None
        self.kwh = 0.0            # accumulati da quando gira; le entita' ripartono dal valore salvato
        self.euro = 0.0

    def _numero(self, entita: str | None, potenza: bool = True) -> float | None:
        stato = self.hass.states.get(entita) if entita else None
        if stato is None or stato.state in (STATE_UNKNOWN, STATE_UNAVAILABLE):
            return None
        try:
            v = float(stato.state)
        except ValueError:
            return None
        unita = stato.attributes.get(ATTR_UNIT_OF_MEASUREMENT)
        if potenza and unita in PowerConverter.VALID_UNITS:
            v = PowerConverter.convert(v, unita, UnitOfPower.WATT)
        return v

    def _carico(self, s: ConfigSubentry) -> Carico:
        stato = self.hass.states.get(s.data[ENTITA])
        acceso = stato is not None and stato.state not in (STATE_OFF, STATE_UNKNOWN, STATE_UNAVAILABLE)
        misura = self._numero(s.data.get(SENSORE))
        return Carico(s.subentry_id, acceso, (s.data[POTENZA] if misura is None else misura) if acceso else 0.0)

    @callback
    def aggiorna(self, *_) -> None:
        ora = dt_util.utcnow()
        # Prima si chiude il tratto passato, con i valori che valevano allora.
        if self.quando and self.totale is not None and timedelta(0) < ora - self.quando <= BUCO:
            kwh = self.usato * (ora - self.quando).total_seconds() / 3.6e6
            self.kwh += kwh
            self.euro += kwh * (self.dati[PREZZO] - self.dati[RITIRO])
        self.quando = ora
        rete = self._numero(self.dati[RETE])
        if rete is not None and self.dati.get(INVERTI):
            rete = -rete
        if self.dati.get(IMMISSIONE):
            v = self._numero(self.dati[IMMISSIONE])
            rete = None if rete is None or v is None else rete - v
        batteria = self._numero(self.dati.get(BATTERIA))
        if rete is None or (self.dati.get(BATTERIA) and batteria is None):
            # Un dato manca: meglio nessun valore che un valore sbagliato.
            self.totale, self.per_carico, self.usato = None, {}, 0.0
        else:
            carichi = [self._carico(s) for s in self.voci]
            self.totale = sole_totale(rete, carichi, batteria, self._numero(self.dati.get(SOC), False), self.dati.get(SOC_MIN, 0))
            self.per_carico = sole_per_carico(self.totale, carichi)
            self.usato = sole_usato(self.totale, carichi)
        async_dispatcher_send(self.hass, self.segnale)

    def sorgenti(self) -> list[str]:
        e = [self.dati.get(k) for k in (RETE, IMMISSIONE, BATTERIA, SOC)]
        for s in self.voci:
            e += [s.data[ENTITA], s.data.get(SENSORE)]
        return sorted({x for x in e if x})


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, aggiungi: AddConfigEntryEntitiesCallback) -> None:
    calcolo = Calcolo(hass, entry)
    aggiungi([Sole(entry, calcolo), Energia(entry, calcolo), Risparmio(entry, calcolo)])
    for s in calcolo.voci:
        aggiungi([SoleCarico(entry, calcolo, s)], config_subentry_id=s.subentry_id)
    entry.async_on_unload(async_track_state_change_event(hass, calcolo.sorgenti(), calcolo.aggiorna))
    entry.async_on_unload(async_track_time_interval(hass, calcolo.aggiorna, timedelta(minutes=1)))
    calcolo.aggiorna()


class _Base(SensorEntity):
    _attr_has_entity_name = True
    _attr_should_poll = False

    def __init__(self, entry: ConfigEntry, calcolo: Calcolo, chiave: str) -> None:
        self.calcolo = calcolo
        self._attr_unique_id = id_unico(entry, chiave)
        self._attr_translation_key = chiave
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, entry.entry_id)}, name="Guida solare", entry_type=DeviceEntryType.SERVICE)

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self.async_on_remove(async_dispatcher_connect(self.hass, self.calcolo.segnale, self.async_write_ha_state))


class Sole(_Base):
    """Sole disponibile per tutti gli apparecchi insieme."""
    _attr_device_class = SensorDeviceClass.POWER
    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_native_unit_of_measurement = UnitOfPower.WATT
    _attr_suggested_display_precision = 0

    def __init__(self, entry: ConfigEntry, calcolo: Calcolo, chiave: str = "sole") -> None:
        super().__init__(entry, calcolo, chiave)

    @property
    def available(self) -> bool:
        return self.calcolo.totale is not None

    @property
    def native_value(self) -> float | None:
        return self.calcolo.totale


class SoleCarico(Sole):
    """Sole disponibile per un apparecchio: e' questo che la regola di Chronos legge."""

    def __init__(self, entry: ConfigEntry, calcolo: Calcolo, voce: ConfigSubentry) -> None:
        super().__init__(entry, calcolo, voce.subentry_id)
        self.voce = voce
        self._attr_translation_key = "sole_carico"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, voce.subentry_id)}, name=voce.title,
            entry_type=DeviceEntryType.SERVICE)

    @property
    def native_value(self) -> float | None:
        return self.calcolo.per_carico.get(self.voce.subentry_id)


class _Somma(_Base, RestoreSensor):
    """Un totale che non riparte da zero quando Home Assistant si riavvia."""
    base = 0.0

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        vecchio = await self.async_get_last_sensor_data()
        if vecchio and vecchio.native_value is not None:
            self.base = float(vecchio.native_value)


class Energia(_Somma):
    """Energia del sole usata dagli apparecchi gestiti."""
    _attr_device_class = SensorDeviceClass.ENERGY
    _attr_state_class = SensorStateClass.TOTAL_INCREASING
    _attr_native_unit_of_measurement = UnitOfEnergy.KILO_WATT_HOUR
    _attr_suggested_display_precision = 2

    def __init__(self, entry: ConfigEntry, calcolo: Calcolo) -> None:
        super().__init__(entry, calcolo, "energia")

    @property
    def native_value(self) -> float:
        return self.base + self.calcolo.kwh


class Risparmio(_Somma):
    """Quanto vale quell'energia: prezzo che paghi meno prezzo a cui la venderesti."""
    _attr_device_class = SensorDeviceClass.MONETARY
    _attr_state_class = SensorStateClass.TOTAL
    _attr_suggested_display_precision = 2

    def __init__(self, entry: ConfigEntry, calcolo: Calcolo) -> None:
        super().__init__(entry, calcolo, "risparmio")

    async def async_added_to_hass(self) -> None:
        self._attr_native_unit_of_measurement = self.hass.config.currency
        await super().async_added_to_hass()

    @property
    def native_value(self) -> float:
        return self.base + self.calcolo.euro
