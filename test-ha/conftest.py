"""Prova la guida dentro un Home Assistant vero, insieme a Chronos vero.

CHRONOS indica una copia di https://github.com/Pricesswg/Chronos-Scheduler."""
import json
import os
import subprocess
from pathlib import Path

import pytest

QUI = Path(__file__).parent
CHRONOS = Path(os.environ["CHRONOS"]) / "custom_components" / "chronos"


@pytest.fixture
def hass_config_dir(tmp_path):
    """Una cartella di configurazione con le due integrazioni affiancate, come in una casa."""
    cc = tmp_path / "custom_components"
    cc.mkdir()
    (cc / "__init__.py").touch()
    (cc / "guida_solare").symlink_to(QUI.parent / "custom_components" / "guida_solare")
    (cc / "chronos").symlink_to(CHRONOS)
    return str(tmp_path)


@pytest.fixture(autouse=True)
def _integrazioni(enable_custom_integrations):
    yield


@pytest.fixture
def programma():
    def genera(**dati):
        return json.loads(subprocess.check_output(["node", str(QUI / "programma.js"), json.dumps(dati)]))
    return genera
